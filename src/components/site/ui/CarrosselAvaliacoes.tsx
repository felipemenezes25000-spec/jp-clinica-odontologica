import { useCallback, useEffect, useRef, useState, type FocusEvent, type RefObject } from "react";
import type { EmblaCarouselType } from "embla-carousel";
import type { AutoplayType } from "embla-carousel-autoplay";
import { ChevronLeft, ChevronRight, Pause, Play, Quote } from "lucide-react";

import { EQUIPE, RESPONSAVEL_TECNICA, type Depoimento } from "@/lib/jp";
import { querMenosMovimento } from "@/components/site/sistema/ambiente";

import "./ui.css";

/**
 * Os depoimentos reais do Google num carrossel (Embla).
 *
 * Arrasta com o dedo no celular, anda sozinho a cada 6s (para no hover, com o
 * foco dentro e quando a pessoa interage), setas, pontos e um botão de pausa
 * (WCAG 2.2.2: movimento automático precisa de controle). Sem estrelas por
 * depoimento: o site não sabe quantas cada pessoa deu (ver Estrelas). Com
 * "reduzir movimento", não anda sozinho e o botão de pausa nem aparece.
 *
 * O HTML do servidor já traz todos os cartões em fileira: sem JavaScript, a
 * fileira rola na horizontal como uma lista comum. O Embla (e o autoplay) só
 * são baixados quando o carrossel chega perto da tela: ele fica abaixo da
 * dobra, então não entra no carregamento inicial da página.
 */
/** Acima disso o cartão mostra o começo e um botão para ler o resto. */
const LIMITE_DE_CARACTERES = 220;

/**
 * Um depoimento. O texto é publicado inteiro: o longo começa recolhido (para
 * os cartões vizinhos não ficarem com um vão enorme) e abre no botão. Nada de
 * reticências sem saída — é a palavra de um paciente real.
 */
/** O CRO de quem o depoimento cita, lido da equipe (fonte única do registro). */
function registroDe(nome: string | undefined): string | undefined {
  if (nome === undefined) return undefined;
  if (RESPONSAVEL_TECNICA.nome === nome) return RESPONSAVEL_TECNICA.registro;
  return EQUIPE.find((m) => m.nome === nome)?.registro;
}

function CartaoDepoimento({ depoimento: d }: { depoimento: Depoimento }) {
  const [aberto, setAberto] = useState(false);
  const longo = d.texto.length > LIMITE_DE_CARACTERES;
  const registro = registroDe(d.cita);

  return (
    <figure className="cartao flex flex-col gap-5 p-6 sm:p-7">
      <Quote aria-hidden="true" className="h-7 w-7 text-[var(--acento)]" />
      <div>
        <blockquote
          className={`text-[1.0625rem] leading-relaxed text-[var(--tinta)] ${
            longo && !aberto ? "line-clamp-6" : ""
          }`}
        >
          {d.texto}
        </blockquote>
        {longo && (
          <button
            type="button"
            className="link mt-2 inline-flex min-h-11 items-center text-pequeno font-semibold text-[var(--acento-texto)]"
            aria-expanded={aberto}
            onClick={() => setAberto((v) => !v)}
          >
            {aberto ? "Mostrar menos" : "Ler avaliação completa"}
          </button>
        )}
      </div>
      <figcaption className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--menta)] font-semibold text-[var(--acento-texto)]"
        >
          {d.autor.charAt(0)}
        </span>
        <span className="grid leading-tight">
          <span className="font-semibold">{d.autor}</span>
          <span className="text-pequeno text-[var(--tinta-suave)]">Avaliação no Google</span>
        </span>
      </figcaption>
      {d.cita && registro && (
        <p className="-mt-2 text-pequeno text-[var(--tinta-suave)]">
          Profissional do atendimento: {d.cita} · {registro}
        </p>
      )}
    </figure>
  );
}

/** Distância da tela a partir da qual o Embla começa a ser baixado. */
const MARGEM_DE_CARGA = "400px 0px";

/**
 * Carrega o Embla sob demanda, quando o carrossel se aproxima da viewport.
 *
 * POR QUE NÃO `useEmblaCarousel`: o wrapper React importa o Embla de forma
 * estática, e isso o põe no JS inicial de toda página com depoimentos para um
 * componente que só aparece depois de rolar. Aqui o markup do servidor não
 * muda em nada (sem CLS, sem divergência de hidratação) e, antes de o Embla
 * chegar, a fileira nativa rola na mão (`data-pronto` ausente).
 *
 * Se o `import()` falhar (rede ruim), a fileira nativa continua sendo o
 * carrossel: nada quebra, só não há setas nem autoplay.
 */
function useEmblaSobDemanda(
  raizRef: RefObject<HTMLDivElement | null>,
  janelaRef: RefObject<HTMLDivElement | null>,
) {
  const [motor, setMotor] = useState<{ api: EmblaCarouselType; autoplay: AutoplayType } | null>(
    null,
  );

  useEffect(() => {
    const raiz = raizRef.current;
    const janela = janelaRef.current;
    if (!raiz || !janela) return;

    let cancelado = false;
    let instancia: EmblaCarouselType | undefined;

    const carregar = async () => {
      try {
        const [{ default: Embla }, { default: Autoplay }] = await Promise.all([
          import("embla-carousel"),
          import("embla-carousel-autoplay"),
        ]);
        if (cancelado) return;
        // Quem arrastou a fileira nativa antes de o Embla chegar deixou um
        // scrollLeft: o Embla move por transform, então zera para não somar.
        janela.scrollLeft = 0;
        const autoplay = Autoplay({
          delay: 6000,
          // Arrastar encerra o autoplay até a pessoa pedir "Retomar"; hover e
          // foco são tratados no componente (o plugin sozinho religaria no
          // mouseleave mesmo depois de a pessoa ter pausado de propósito).
          stopOnInteraction: true,
          stopOnMouseEnter: false,
          stopOnFocusIn: false,
          playOnInit: false,
        });
        instancia = Embla(
          janela,
          { loop: true, align: "start", containScroll: false, duration: 32 },
          [autoplay],
        );
        setMotor({ api: instancia, autoplay });
      } catch {
        // A fileira nativa segue funcionando.
      }
    };

    let observador: IntersectionObserver | undefined;
    let ocioso: number | undefined;
    if (typeof IntersectionObserver === "undefined") {
      // Navegador sem IntersectionObserver: carrega depois de um respiro.
      ocioso = window.setTimeout(() => void carregar(), 2500);
    } else {
      observador = new IntersectionObserver(
        (entradas) => {
          if (!entradas.some((e) => e.isIntersecting)) return;
          observador?.disconnect();
          void carregar();
        },
        { rootMargin: MARGEM_DE_CARGA },
      );
      observador.observe(raiz);
    }

    return () => {
      cancelado = true;
      observador?.disconnect();
      if (ocioso !== undefined) window.clearTimeout(ocioso);
      instancia?.destroy();
      setMotor(null);
    };
  }, [raizRef, janelaRef]);

  return motor;
}

export function CarrosselAvaliacoes({
  itens,
  className = "",
}: {
  itens: readonly Depoimento[];
  className?: string;
}) {
  const raizRef = useRef<HTMLDivElement>(null);
  const janelaRef = useRef<HTMLDivElement>(null);
  const motor = useEmblaSobDemanda(raizRef, janelaRef);
  const api = motor?.api ?? null;
  const autoplay = motor?.autoplay ?? null;

  const [selecionado, setSelecionado] = useState(0);
  const [pontos, setPontos] = useState<number[]>([]);
  const [tocando, setTocando] = useState(false);
  /** Slides à vista. `null` = todos (estado do servidor e da hidratação). */
  const [visiveis, setVisiveis] = useState<ReadonlySet<number> | null>(null);
  /** A pessoa pediu para parar (botão ou arrasto): hover e foco não religam. */
  const pausaManual = useRef(false);
  const [pausado, setPausado] = useState(false);
  /** Mouse sobre o carrossel: perder o foco aí dentro não religa a rotação. */
  const mouseDentro = useRef(false);
  /** Onde o dedo/mouse apertou a fileira; `null` fora de um toque. */
  const inicioDoToque = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!api || !autoplay) return;
    const aoSelecionar = () => setSelecionado(api.selectedScrollSnap());
    const aoMudarVisiveis = () => setVisiveis(new Set(api.slidesInView()));
    const aoReiniciar = () => {
      setPontos(api.scrollSnapList());
      aoSelecionar();
      aoMudarVisiveis();
    };
    const aoTocar = () => setTocando(true);
    const aoParar = () => setTocando(false);
    aoReiniciar();
    api.on("select", aoSelecionar);
    api.on("reInit", aoReiniciar);
    api.on("slidesInView", aoMudarVisiveis);
    api.on("autoplay:play", aoTocar);
    api.on("autoplay:stop", aoParar);
    // Quem já arrastou a fileira nativa antes de o Embla chegar pediu parada.
    if (!querMenosMovimento() && !pausaManual.current) autoplay.play();
    return () => {
      api.off("select", aoSelecionar);
      api.off("reInit", aoReiniciar);
      api.off("slidesInView", aoMudarVisiveis);
      api.off("autoplay:play", aoTocar);
      api.off("autoplay:stop", aoParar);
    };
  }, [api, autoplay]);

  const anterior = useCallback(() => api?.scrollPrev(), [api]);
  const proximo = useCallback(() => api?.scrollNext(), [api]);

  const definirPausaManual = useCallback((valor: boolean) => {
    pausaManual.current = valor;
    setPausado(valor);
  }, []);

  /* A decisão sai da intenção da pessoa (`pausaManual`), não de
     `isPlaying()`: ao apertar o botão com o mouse, o foco/hover já parou o
     autoplay um instante antes do clique. */
  const alternarRotacao = useCallback(() => {
    if (!autoplay) return;
    if (pausaManual.current) {
      definirPausaManual(false);
      autoplay.play();
    } else {
      definirPausaManual(true);
      autoplay.stop();
    }
  }, [autoplay, definirPausaManual]);

  /* Hover e foco dentro do carrossel seguram a rotação enquanto durarem, e só
     religam se a pessoa não tiver pausado de propósito. */
  const segurar = useCallback(() => autoplay?.stop(), [autoplay]);
  const soltar = useCallback(() => {
    if (!autoplay || pausaManual.current || querMenosMovimento()) return;
    if (raizRef.current?.contains(document.activeElement)) return;
    autoplay.play();
  }, [autoplay]);
  const aoEntrarMouse = useCallback(() => {
    mouseDentro.current = true;
    segurar();
  }, [segurar]);
  const aoSairMouse = useCallback(() => {
    mouseDentro.current = false;
    soltar();
  }, [soltar]);
  /* No blur, `document.activeElement` ainda é o body: quem diz para onde o
     foco vai é `relatedTarget`. Tab entre botões do próprio carrossel e foco
     perdido com o mouse em cima não religam a rotação. */
  const aoPerderFoco = useCallback(
    (e: FocusEvent<HTMLDivElement>) => {
      const destino = e.relatedTarget;
      if (destino instanceof Node && raizRef.current?.contains(destino)) return;
      if (mouseDentro.current) return;
      soltar();
    },
    [soltar],
  );

  return (
    <div
      ref={raizRef}
      className={`carrossel ${className}`}
      data-pronto={api ? "" : undefined}
      role="region"
      aria-roledescription="carrossel"
      aria-label="Avaliações de pacientes no Google"
      onMouseEnter={aoEntrarMouse}
      onMouseLeave={aoSairMouse}
      onFocus={segurar}
      onBlur={aoPerderFoco}
    >
      <div
        ref={janelaRef}
        className="carrossel-janela"
        /* ARRASTAR a fileira encerra a rotação; TOCAR não. Um toque em "Ler
           mais" ou o começo de uma rolagem vertical da página sobre o
           carrossel não são pedido de parada: só um movimento horizontal de
           mais de 10 px, maior que o vertical, conta como arrasto. */
        onPointerDown={(e) => {
          inicioDoToque.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          const inicio = inicioDoToque.current;
          if (!inicio) return;
          const dx = Math.abs(e.clientX - inicio.x);
          if (dx > 10 && dx > Math.abs(e.clientY - inicio.y)) {
            inicioDoToque.current = null;
            definirPausaManual(true);
          }
        }}
        onPointerUp={() => {
          inicioDoToque.current = null;
        }}
        onPointerCancel={() => {
          inicioDoToque.current = null;
        }}
      >
        {/* Passando sozinho, o leitor de tela não deve narrar cada troca;
            parado, as trocas feitas pela pessoa são anunciadas. */}
        <div className="carrossel-trilho" aria-live={tocando ? "off" : "polite"}>
          {itens.map((d, i) => {
            const foraDaVista = visiveis !== null && !visiveis.has(i);
            return (
              <div
                key={d.autor}
                className="carrossel-slide"
                role="group"
                aria-roledescription="slide"
                aria-label={`${String(i + 1)} de ${String(itens.length)}`}
                // Cartão fora da janela não recebe Tab nem é lido: sem isso o
                // foco "viajava" para avaliações que ninguém estava vendo.
                aria-hidden={foraDaVista ? true : undefined}
                inert={foraDaVista}
              >
                <CartaoDepoimento depoimento={d} />
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1.5" aria-hidden="true">
          {pontos.map((p, i) => (
            <span
              key={p}
              className="carrossel-ponto"
              data-ativo={i === selecionado ? "" : undefined}
            />
          ))}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={anterior}
            className="carrossel-seta"
            aria-label="Avaliação anterior"
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          {/* Sempre no HTML (servidor igual ao cliente); o CSS o esconde até o
              Embla estar pronto e com "reduzir movimento". */}
          <button
            type="button"
            onClick={alternarRotacao}
            className="carrossel-seta carrossel-pausa"
            aria-label={pausado ? "Retomar rotação automática" : "Pausar rotação automática"}
          >
            {pausado ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={proximo}
            className="carrossel-seta"
            aria-label="Próxima avaliação"
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
