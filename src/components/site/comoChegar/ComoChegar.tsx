import { Bus, Clock, MapPin, MessageCircle, Navigation, Phone } from "lucide-react";
import { useState } from "react";

import fachada from "@/assets/fachada-2026.webp";
import { contatoWhatsApp } from "@/lib/contato";
import { CLINICA, COMO_CHEGAR, HISTORIA, TRATAMENTOS, URGENCIA } from "@/lib/jp";

import {
  BAIRROS_PROXIMOS,
  MEDICAO_DISTANCIAS,
  LINK_DA_ROTA,
  ROTA_DE_TRANSPORTE_PUBLICO,
  SITE_DA_SPTRANS,
  textoDasRegioes,
} from "./dados";

/**
 * O conteúdo de /como-chegar — uma página para UMA unidade real.
 *
 * Só fatos de jp.ts: endereço, referências (COMO_CHEGAR), horário, telefone,
 * WhatsApp e regiões, mais a foto da fachada e as distâncias medidas no mapa
 * (dados.ts). Não afirma estacionamento, linha de ônibus ou acessibilidade que
 * a clínica não tenha confirmado: para transporte público, aponta o trajeto no
 * Google Maps e a SPTrans. O mapa não carrega no início: o iframe do
 * Google pesa e rastreia, então só entra depois do clique (o link para abrir no
 * Maps e o de rota funcionam sem ele).
 */
export function ComoChegar() {
  const [mapaAberto, setMapaAberto] = useState(false);
  const whatsapp = contatoWhatsApp("orientacao");

  return (
    <>
      <h1 className="text-titulo max-w-[40rem]">
        Como chegar à JP Clínica, na {CLINICA.local.bairro}, região da {HISTORIA.regiaoAtual}
      </h1>
      <p className="text-corpo mt-[var(--ritmo-2)] max-w-[52ch] text-tinta-suave">
        {CLINICA.nome} tem um único endereço. {textoDasRegioes()}
      </p>
      <a
        href={whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        className="botao botao-chao mt-4 max-w-full !whitespace-normal text-center"
      >
        <MessageCircle aria-hidden="true" />
        Pedir orientação no WhatsApp
      </a>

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
              className="botao botao-chao"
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
          <p className="text-pequeno mt-2 text-tinta-suave">
            Urgência: {URGENCIA.horario.toLowerCase()}.{" "}
            <a href="/urgencia-odontologica" className="link">
              Como ser atendido na urgência
            </a>
          </p>
        </section>

        <section className="cartao p-5" aria-labelledby="cc-contato">
          <h2 id="cc-contato" className="text-frase flex items-center gap-2">
            <Phone aria-hidden="true" className="size-5" />
            Telefone e WhatsApp
          </h2>
          <ul className="text-corpo mt-2 grid gap-1">
            <li>
              WhatsApp e ligações (principal):{" "}
              <a href={CLINICA.telefoneHref} className="link">
                {CLINICA.telefone}
              </a>
            </li>
            <li>
              Telefone fixo:{" "}
              <a href={CLINICA.telefoneFixoHref} className="link">
                {CLINICA.telefoneFixo}
              </a>
            </li>
          </ul>
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="botao botao-acento mt-4 max-w-full !whitespace-normal text-center"
          >
            <MessageCircle aria-hidden="true" />
            Falar com a JP no WhatsApp
          </a>
        </section>
      </div>

      <div className="mt-[var(--ritmo-3)] grid gap-4 md:grid-cols-2">
        <figure className="cartao self-start overflow-hidden">
          <img
            src={fachada}
            alt={`Fachada verde da ${CLINICA.nome}, na Rua Rio Verde`}
            width={1086}
            height={814}
            loading="lazy"
            decoding="async"
            className="aspect-[4/3] w-full object-cover"
          />
          <figcaption className="text-pequeno p-4 text-tinta-suave">
            A fachada da clínica, na {CLINICA.local.logradouro}.
          </figcaption>
        </figure>

        <div className="grid content-start gap-4">
          <section className="cartao p-5" aria-labelledby="cc-bairros">
            <h2 id="cc-bairros" className="text-frase flex items-center gap-2">
              <Navigation aria-hidden="true" className="size-5" />
              Distância dos bairros próximos
            </h2>
            <ul className="text-corpo mt-2 grid gap-1">
              {BAIRROS_PROXIMOS.map(({ nome, km }) => (
                <li key={nome}>
                  {nome}: cerca de {km} km
                </li>
              ))}
            </ul>
            <p className="text-pequeno mt-2 text-tinta-suave">
              Distância aproximada de carro, medida no mapa (OpenStreetMap) em{" "}
              {MEDICAO_DISTANCIAS.medidoEmTexto}, sem contar o trânsito.
            </p>
          </section>

          <section className="cartao p-5" aria-labelledby="cc-transporte">
            <h2 id="cc-transporte" className="text-frase flex items-center gap-2">
              <Bus aria-hidden="true" className="size-5" />
              Transporte público
            </h2>
            <p className="text-corpo mt-2">
              Para vir de ônibus, trem ou metrô, veja o trajeto até a clínica no{" "}
              <a
                href={ROTA_DE_TRANSPORTE_PUBLICO}
                target="_blank"
                rel="noopener noreferrer"
                className="link"
              >
                Google Maps
              </a>{" "}
              ou consulte as linhas no{" "}
              <a href={SITE_DA_SPTRANS} target="_blank" rel="noopener noreferrer" className="link">
                site da SPTrans
              </a>
              .
            </p>
          </section>
        </div>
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
            className="botao botao-chao mt-3"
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
