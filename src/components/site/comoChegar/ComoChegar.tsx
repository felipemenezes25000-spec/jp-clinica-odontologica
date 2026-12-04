import { Clock, MapPin, MessageCircle, Navigation, Phone } from "lucide-react";
import { useState } from "react";

import { CLINICA, COMO_CHEGAR, HISTORIA, TRATAMENTOS } from "@/lib/jp";

import { LINK_DA_ROTA, textoDasRegioes } from "./dados";

/**
 * O conteúdo de /como-chegar — uma página para UMA unidade real.
 *
 * Só fatos de jp.ts: endereço, referências (COMO_CHEGAR), horário, telefone,
 * WhatsApp e regiões. Não afirma estacionamento, transporte ou acessibilidade
 * que a clínica não tenha confirmado. O mapa não carrega no início: o iframe do
 * Google pesa e rastreia, então só entra depois do clique (o link para abrir no
 * Maps e o de rota funcionam sem ele).
 */
export function ComoChegar() {
  const [mapaAberto, setMapaAberto] = useState(false);

  return (
    <>
      <h1 className="text-titulo max-w-[40rem]">
        Como chegar à JP Clínica, na {CLINICA.local.bairro}, região da {HISTORIA.regiaoAtual}
      </h1>
      <p className="text-corpo mt-[var(--ritmo-2)] max-w-[52ch] text-tinta-suave">
        {CLINICA.nome} tem um único endereço. {textoDasRegioes()}
      </p>

      <div className="mt-[var(--ritmo-3)] grid gap-4 md:grid-cols-2">
        <section className="cartao p-5" aria-labelledby="cc-endereco">
          <h2 id="cc-endereco" className="text-frase flex items-center gap-2">
            <MapPin aria-hidden="true" className="size-5" />
            Endereço
          </h2>
          <address className="text-corpo mt-2 not-italic">{CLINICA.endereco}</address>
          <div className="mt-4 flex flex-wrap gap-3">
            <a
              href={LINK_DA_ROTA}
              target="_blank"
              rel="noopener noreferrer"
              className="botao botao-acento"
            >
              <Navigation aria-hidden="true" />
              Traçar rota
            </a>
            <a
              href={CLINICA.mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="botao botao-claro"
            >
              Abrir no Google Maps
            </a>
          </div>
        </section>

        <section className="cartao p-5" aria-labelledby="cc-referencias">
          <h2 id="cc-referencias" className="text-frase flex items-center gap-2">
            <Navigation aria-hidden="true" className="size-5" />
            Pontos de referência
          </h2>
          <ul className="text-corpo mt-2 grid gap-1">
            {COMO_CHEGAR.map(({ prefixo, referencia }) => (
              <li key={referencia}>
                {prefixo} <strong className="font-semibold">{referencia}</strong>
              </li>
            ))}
          </ul>
        </section>

        <section className="cartao p-5" aria-labelledby="cc-horario">
          <h2 id="cc-horario" className="text-frase flex items-center gap-2">
            <Clock aria-hidden="true" className="size-5" />
            Horário de atendimento
          </h2>
          <p className="text-corpo mt-2">{CLINICA.horario}</p>
        </section>

        <section className="cartao p-5" aria-labelledby="cc-contato">
          <h2 id="cc-contato" className="text-frase flex items-center gap-2">
            <Phone aria-hidden="true" className="size-5" />
            Telefone e WhatsApp
          </h2>
          <ul className="text-corpo mt-2 grid gap-1">
            <li>
              <MessageCircle aria-hidden="true" className="mr-1 inline size-4" />
              WhatsApp e ligações (principal):{" "}
              <a
                href={CLINICA.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="link"
              >
                {CLINICA.whatsapp}
              </a>
            </li>
            <li>
              Telefone fixo:{" "}
              <a href={CLINICA.telefoneFixoHref} className="link">
                {CLINICA.telefoneFixo}
              </a>
            </li>
          </ul>
        </section>
      </div>

      <section className="mt-[var(--ritmo-3)]" aria-labelledby="cc-mapa">
        <h2 id="cc-mapa" className="text-frase">
          Mapa
        </h2>
        {mapaAberto ? (
          <iframe
            title={`Mapa: ${CLINICA.endereco}`}
            src={CLINICA.mapsEmbed}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="mt-3 h-[22rem] w-full rounded-lg border-0"
          />
        ) : (
          <button
            type="button"
            className="botao botao-claro mt-3"
            onClick={() => {
              setMapaAberto(true);
            }}
          >
            <MapPin aria-hidden="true" />
            Ver o mapa aqui na página
          </button>
        )}
      </section>

      <section className="mt-[var(--ritmo-3)]" aria-labelledby="cc-tratamentos">
        <h2 id="cc-tratamentos" className="text-frase">
          O que fazemos na clínica
        </h2>
        <ul className="text-corpo mt-2 grid gap-1 sm:grid-cols-2">
          {TRATAMENTOS.map((t) => (
            <li key={t.slug}>
              <a href={`/tratamentos/${t.slug}`} className="link">
                {t.titulo}
              </a>
            </li>
          ))}
        </ul>
        <p className="text-pequeno mt-3 text-tinta-suave">
          Dúvidas sobre saúde bucal?{" "}
          <a href="/conteudo" className="link">
            Veja as respostas revisadas pela responsável técnica
          </a>
          .
        </p>
      </section>
    </>
  );
}
