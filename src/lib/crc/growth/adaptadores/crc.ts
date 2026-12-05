/**
 * O adaptador do CRC: leitura AO VIVO do banco, só contagens e somas.
 *
 * O leitor é injetável (`lerDados`) para o teste exercitar os estados sem
 * banco. Em produção entra `lerDadosDoCrc`, carregado por `await import()`
 * para que o módulo do banco (e a chave de serviço) nunca chegue ao navegador.
 *
 * Sem escopo completo de clínicas, a leitura é PARCIAL e diz o que ficou de
 * fora. Sem nenhum contato e nenhuma consulta no período, é `sem_dados`: um
 * zero de verdade (a clínica operou e ninguém chegou) não é distinguível de
 * "nada integrado" sem a fonte dizer, então o painel não afirma nenhum dos dois
 * como número e explica a ausência.
 */
import type { DadosCrc, EscopoDoPainel } from "../../aplicacao/growth-funil";
import type { Adaptador } from "../contrato";

export type LeitorDoCrc = (
  escopo: EscopoDoPainel,
  contexto: Parameters<Adaptador<DadosCrc>["ler"]>[0],
) => Promise<DadosCrc>;

async function leitorPadrao(
  escopo: EscopoDoPainel,
  contexto: Parameters<Adaptador<DadosCrc>["ler"]>[0],
): Promise<DadosCrc> {
  const { lerDadosDoCrc } = await import("../../aplicacao/growth-funil");
  return lerDadosDoCrc(escopo, contexto.janela, contexto.janelaAnterior, contexto.agora);
}

export function adaptadorCrc(lerDados: LeitorDoCrc = leitorPadrao): Adaptador<DadosCrc> {
  return {
    fonte: "crc",
    versaoMetrica: "crc-eventos-no-periodo-v1",
    responsavel: "Recepção e gestão (registrar contatos e manter o sync com o Dental Office)",
    proximoPasso:
      "Registrar no CRC os contatos que chegam por WhatsApp e confirmar que o sync com o Dental Office está ativo; sem isso, agendamentos e consultas ficam incompletos.",
    frescorMaximoEmDias: null,
    async ler(contexto) {
      const escopo: EscopoDoPainel = {
        organizationId: contexto.organizationId,
        clinicIds: contexto.clinicIds,
        escopoCompleto: contexto.escopoCompleto,
        podeVerFinanceiro: contexto.podeVerFinanceiro,
      };

      const dados = await lerDados(escopo, contexto);

      if (dados.contatos === 0 && dados.agendamentos === 0 && dados.consultasRealizadas === 0) {
        return {
          tipo: "sem_dados",
          aviso:
            "Nenhum contato nem consulta registrados no período. Se a clínica recebeu pacientes, a recepção ainda não está registrando no CRC ou o sync com o Dental Office está parado.",
        };
      }

      if (!dados.escopoCompleto) {
        return {
          tipo: "ok",
          dados,
          parcial:
            "Escopo parcial: campanhas, funil de eventos, gasto e receita só existem para a organização inteira e não são mostrados quando o filtro é uma unidade ou o seu acesso é restrito.",
        };
      }

      return { tipo: "ok", dados };
    },
  };
}
