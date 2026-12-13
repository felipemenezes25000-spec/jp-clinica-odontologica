import { FormEvent, useEffect, useRef, useState } from "react";
import { ArrowUpRight, MessageCircle } from "lucide-react";

import { contatoWhatsApp } from "@/lib/contato";
import { rastrearEnvioDeFormulario } from "@/lib/analytics/formulario";
import "@/components/site/home/contato.css";

/** Mensagem de erro visível por campo; ausente = campo ok. */
type ErrosDoFormulario = { nome?: string | undefined; telefone?: string | undefined };

/**
 * Registra o lead no CRC antes de abrir o WhatsApp.
 *
 * POR QUE ANTES, E POR QUE SEM ESPERAR RESPOSTA
 * Antes, porque depois de `window.open` a aba perde o foco e uma requisição
 * pendente pode ser cancelada pelo navegador. Sem esperar, porque o lead é
 * nosso problema e a conversa é do visitante: se o servidor estiver fora, ele
 * ainda assim precisa conseguir falar com a clínica.
 *
 * `keepalive` é o que faz a requisição sobreviver à troca de contexto. Toda
 * falha é engolida de propósito: um erro nosso não pode virar mensagem de erro
 * para quem só queria marcar uma avaliação.
 *
 * UMA RETENTATIVA quando o servidor responde 5xx ou a rede falha (12/2026):
 * desde então o endpoint responde 503 honesto quando não consegue gravar, em
 * vez de um 200 "recebido" que ninguém recebeu — e um soluço do banco não
 * deve custar o lead. 4xx (dado inválido, limite de taxa) não se repete.
 */
function registrarLead(nome: string, telefone: string): void {
  try {
    const corpo = JSON.stringify({
      nome,
      telefone,
      mensagem: "Contato pelo formulário do site.",
      url: window.location.pathname,
      empresa: "",
    });
    const enviar = () =>
      fetch("/api/crc/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        keepalive: true,
        body: corpo,
      });
    // Exatamente UMA retentativa: a segunda falha, qualquer que seja, para aqui.
    void enviar()
      .then(
        (r) => r.status >= 500,
        () => true,
      )
      .then((repetir) => (repetir ? enviar() : undefined))
      .catch(() => undefined);
  } catch {
    // Falha interna nunca deve impedir o visitante de abrir o WhatsApp.
  }
}

export function ContactForm() {
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const nomeRef = useRef<HTMLInputElement>(null);
  const telefoneRef = useRef<HTMLInputElement>(null);
  const [erros, setErros] = useState<ErrosDoFormulario>({});

  /*
   * O BOTÃO SÓ LIGA DEPOIS DA HIDRATAÇÃO (12/2026).
   *
   * Antes do JavaScript, o <form> sem `method` é um GET para a própria página:
   * quem tocasse em enviar cedo demais (rede lenta, celular fraco) mandava
   * nome e telefone para a URL — histórico, logs de servidor e o
   * `page_location` da medição. Com o botão padrão desligado, nem o clique
   * nem o Enter num campo submetem nada (submissão implícita respeita o
   * botão desligado). `method="post"` fica como segunda trava. Sem JS, o
   * <noscript> oferece o WhatsApp direto.
   */
  const [hidratado, setHidratado] = useState(false);
  useEffect(() => setHidratado(true), []);

  /*
   * TRAVA DE ENVIO DUPLO: o segundo toque em menos de 4 s não abre outra aba,
   * não cria outro lead nem conta outra conversão. Depois disso, reenviar é
   * permitido (a pessoa pode ter fechado a aba do WhatsApp sem querer).
   */
  const ultimoEnvio = useRef(0);

  const linkDeContato = contatoWhatsApp("agendar");

  /**
   * O CRC NÃO É CONDIÇÃO PARA O PACIENTE FALAR COM A CLÍNICA.
   *
   * `registrarLead` é disparado sem `await` e com toda falha engolida. Com o
   * CRC desligado, sem banco ou com o endpoint fora, esta função continua
   * abrindo o WhatsApp: o `window.open` não está atrás de nenhum `await`, de
   * nenhum `then` e de nenhum `catch`.
   *
   * O E2E de tráfego pago roda contra um servidor SEM CRC nenhum configurado,
   * justamente para que isso pare de ser promessa e vire regressão vermelha.
   */
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    /*
     * Validação nossa, com mensagem visível ligada ao campo (aria-invalid +
     * aria-describedby), e não só o balão nativo, que some sozinho e o leitor
     * de tela nem sempre anuncia. Só espaços ou telefone sem DDD+número também
     * reprovam; o mínimo espelha o que o CRC exige. O foco vai ao primeiro
     * campo com problema.
     */
    const novos: ErrosDoFormulario = {};
    if (nome.trim().length < 2) novos.nome = "Informe seu nome.";
    if (telefone.replace(/\D/g, "").length < 10) novos.telefone = "Informe um telefone com DDD.";
    setErros(novos);
    if (novos.nome !== undefined) return void nomeRef.current?.focus();
    if (novos.telefone !== undefined) return void telefoneRef.current?.focus();

    const agora = Date.now();
    if (agora - ultimoEnvio.current < 4000) return;
    ultimoEnvio.current = agora;
    // A conversão só conta aqui, depois de validar (o form tem
    // `data-rastreio-proprio`, então o ouvinte global não conta a tentativa).
    rastrearEnvioDeFormulario(event.currentTarget);
    registrarLead(nome.trim(), telefone.trim());
    window.open(linkDeContato, "_blank", "noopener,noreferrer");
  };

  return (
    <form
      onSubmit={onSubmit}
      method="post"
      noValidate
      className="cartao form-contato"
      data-rastreio-proprio
    >
      <header className="form-cab">
        <p className="sobretitulo">Fale com a gente</p>
        <h2 id="fale-titulo" className="text-titulo form-titulo">
          Fale com a recepção
        </h2>
        <p className="text-corpo form-frase">
          Informe seu nome e telefone para a recepção retornar seu contato. Ao continuar, você
          também poderá conversar pelo WhatsApp.
        </p>
      </header>

      <div className="form-campos">
        <div className="form-dados">
          <label className="form-campo">
            <span className="text-corpo">Seu nome</span>
            <input
              ref={nomeRef}
              required
              minLength={2}
              name="name"
              autoComplete="name"
              maxLength={120}
              value={nome}
              onChange={(e) => {
                setNome(e.target.value);
                if (erros.nome !== undefined) setErros((x) => ({ ...x, nome: undefined }));
              }}
              aria-invalid={erros.nome !== undefined}
              aria-describedby={erros.nome !== undefined ? "erro-nome" : undefined}
              placeholder="Como podemos te chamar?"
              className="form-input"
            />
            {erros.nome !== undefined && (
              <span id="erro-nome" className="text-pequeno form-erro">
                {erros.nome}
              </span>
            )}
          </label>
          <label className="form-campo">
            <span className="text-corpo">Telefone com DDD</span>
            <input
              ref={telefoneRef}
              required
              minLength={10}
              name="tel"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={30}
              value={telefone}
              onChange={(e) => {
                setTelefone(e.target.value);
                if (erros.telefone !== undefined) setErros((x) => ({ ...x, telefone: undefined }));
              }}
              aria-invalid={erros.telefone !== undefined}
              aria-describedby={erros.telefone !== undefined ? "erro-telefone" : undefined}
              placeholder="(11) 90000-0000"
              className="form-input"
            />
            {erros.telefone !== undefined && (
              <span id="erro-telefone" className="text-pequeno form-erro">
                {erros.telefone}
              </span>
            )}
          </label>
        </div>
      </div>

      <div className="form-rodape">
        <button
          type="submit"
          className="button-primary botao-grande"
          data-ima
          disabled={!hidratado}
        >
          <MessageCircle aria-hidden="true" />
          Abrir conversa no WhatsApp
          <ArrowUpRight aria-hidden="true" />
        </button>
        <noscript>
          <a
            className="button-primary botao-grande"
            href={linkDeContato}
            rel="noopener noreferrer"
            target="_blank"
          >
            Abrir o WhatsApp da clínica
          </a>
        </noscript>
        <p className="text-pequeno form-aviso">
          A clínica usa seu nome e telefone para responder à solicitação. Consulte a{" "}
          <a href="/politica-de-privacidade" className="link">
            Política de Privacidade
          </a>
          .
        </p>
      </div>
    </form>
  );
}
