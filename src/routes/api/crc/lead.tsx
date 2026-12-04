/**
 * Captura de lead — `/api/crc/lead`.
 *
 * É o endpoint que o formulário do site chama. Diferente de todas as outras
 * rotas do CRC, esta é PÚBLICA: quem preenche o formulário não tem sessão.
 *
 * ISSO MUDA O QUE PRECISA SER PROTEGIDO. Sem autenticação, a rota é um alvo
 * para envio automatizado — e cada envio vira uma oportunidade na fila de
 * alguém. As três defesas, em ordem de importância:
 *
 *   DEDUPLICAÇÃO POR TELEFONE + DIA (em `registrarLead`). Mil envios do mesmo
 *   número no mesmo dia viram um lead. É a proteção que funciona mesmo contra
 *   quem varia o resto do formulário.
 *
 *   CAMPO-ARMADILHA. Um campo que humano nenhum preenche porque não o vê. Bot
 *   que preenche formulário inteiro cai nele. Custa uma linha e pega a maior
 *   parte do lixo automatizado.
 *
 *   TETO DE TAMANHO. O corpo é lido com limite; `src/server.ts` já corta o que
 *   é grande demais antes de chegar aqui.
 *
 * DUPLICATA E CAMPO-ARMADILHA RESPONDEM 200. Dizer "já registramos você hoje"
 * para quem clicou duas vezes é pior do que confirmar — a pessoa acha que
 * falhou e tenta de novo por outro canal.
 *
 * FALHA AO GRAVAR RESPONDE 503, NUNCA 200 (12/2026). O formulário abre o
 * WhatsApp de qualquer jeito e repete o envio uma vez; um "recebido" falso
 * só esconderia do monitoramento o lead perdido.
 */
import { createFileRoute } from "@tanstack/react-router";

import { criarLimiteCompartilhado, ipDoPedido } from "@/lib/limite-de-taxa";

function json(corpo: unknown, status: number): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

/** 10 envios por IP a cada 10 minutos, contados no banco (supabase/47); sem banco, por instância. */
const permitirEnvio = criarLimiteCompartilhado({
  nome: "lead",
  maximo: 10,
  janelaMs: 10 * 60 * 1000,
});

export const Route = createFileRoute("/api/crc/lead")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { registrar, descreverErro } = await import("@/lib/crc/servidor/registro");

        // O formulário abre o WhatsApp de qualquer jeito: um 429 aqui não
        // impede ninguém de falar com a clínica, só de encher o CRC.
        if (!(await permitirEnvio(ipDoPedido(request)))) {
          registrar("aviso", "Envio de lead recusado pelo limite de taxa.");
          return json({ ok: false, erro: "Muitos envios seguidos. Fale pelo WhatsApp." }, 429);
        }

        let corpo: unknown;
        try {
          corpo = await request.json();
        } catch {
          return json({ ok: false, erro: "Corpo inválido." }, 400);
        }

        const o = (typeof corpo === "object" && corpo !== null ? corpo : {}) as Record<
          string,
          unknown
        >;

        const texto = (chave: string, limite: number): string =>
          typeof o[chave] === "string" ? o[chave].trim().slice(0, limite) : "";

        // O campo-armadilha. Se veio preenchido, quem preencheu não estava
        // olhando a tela. Responde 200 para não ensinar o bot que foi pego.
        if (texto("empresa", 100).length > 0) {
          registrar("aviso", "Envio de lead recusado pelo campo-armadilha.");
          return json({ ok: true, recebido: true }, 200);
        }

        const nome = texto("nome", 200);
        if (nome.length < 2) {
          return json({ ok: false, erro: "Informe seu nome." }, 400);
        }

        try {
          const { bancoConfigurado, selecionarUm } = await import("@/lib/crc/servidor/banco");
          if (!bancoConfigurado().ok) {
            /*
             * ========================================================================
             *  ANTES ISTO RESPONDIA 200 COM "recebido: true". E não tinha recebido.
             *
             *  A intenção era boa: não punir o visitante por um problema nosso. Mas
             *  "obrigado, recebemos" quando não se recebeu é pior para o negócio do
             *  que um erro honesto — a pessoa vai embora achando que a clínica vai
             *  ligar, e ninguém vai. O lead some, e o log que diz "PERDIDO" é lido
             *  por nós, não por ela.
             *
             *  Com 503, o formulário mostra "tente de novo" e a pessoa tenta — ou
             *  liga. Perder um lead em silêncio é caro demais para ser a escolha
             *  confortável.
             * ========================================================================
             */
            registrar("erro", "Lead recebido com banco não configurado.");
            return json(
              {
                ok: false,
                erro: "Não conseguimos registrar seu contato agora. Tente de novo em instantes, ou ligue para a clínica.",
              },
              503,
            );
          }

          const clinica = await selecionarUm("crc_clinics", {
            colunas: "id,organization_id",
            filtros: [{ coluna: "ativa", op: "eq", valor: true }],
            ordenar: [{ coluna: "criado_em", ascendente: true }],
          });

          if (clinica === null) {
            // Mesma razão: dizer "recebemos" sem ter para onde mandar é o pior
            // dos dois erros possíveis.
            registrar("erro", "Lead recebido sem clínica cadastrada.");
            return json(
              {
                ok: false,
                erro: "Não conseguimos registrar seu contato agora. Tente de novo em instantes, ou ligue para a clínica.",
              },
              503,
            );
          }

          const { lerAtribuicao, registrarLead } = await import("@/lib/crc/aplicacao/leads");

          const resultado = await registrarLead({
            organizationId: String(clinica["organization_id"] ?? ""),
            clinicId: String(clinica["id"] ?? ""),
            nome,
            telefone: texto("telefone", 40),
            email: texto("email", 200),
            mensagem: texto("mensagem", 1000),
            // A URL de origem vem da página, porque é ela que conhece os
            // parâmetros de campanha. O `referer` não serve: ele diz de onde a
            // pessoa veio, não com quais parâmetros ela chegou.
            atribuicao: lerAtribuicao(texto("url", 1000)),
          });

          if (!resultado.criado && resultado.motivo === "sem_contato") {
            return json({ ok: false, erro: "Informe um telefone ou e-mail." }, 400);
          }

          // Duplicata também responde sucesso. Ver o cabeçalho.
          return json({ ok: true, recebido: true }, 200);
        } catch (erro) {
          // Mesmo princípio dos 503 acima: o detalhe do erro fica no nosso log
          // (mascarado), e o navegador recebe só a verdade — não gravou.
          registrar("erro", "Falha ao registrar lead.", { detalhe: descreverErro(erro) });
          return json(
            {
              ok: false,
              erro: "Não conseguimos registrar seu contato agora. Tente de novo em instantes, ou ligue para a clínica.",
            },
            503,
          );
        }
      },
    },
  },
});
