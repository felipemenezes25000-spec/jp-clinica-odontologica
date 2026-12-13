import { useRef, useState, type MouseEvent } from "react";

const base = "/midias/invisalign";
const credito = "Material ilustrativo da campanha Invisalign®, da Align Technology.";
const capituloDoKit = "/conteudo/confeccao-e-acessorios";

const imagens: Record<
  string,
  { arquivo: string; largura: number; altura: number; titulo: string; alt: string; legenda: string }
> = {
  "/tratamentos/alinhadores-transparentes": {
    arquivo: "alinhadores-no-estojo.webp",
    largura: 720,
    altura: 1280,
    titulo: "Alinhadores e estojo",
    alt: "Dois alinhadores transparentes junto a um estojo aberto, em uma arte da Invisalign.",
    legenda:
      "O estojo guarda as placas quando elas são retiradas, seguindo a orientação da equipe.",
  },
  "/conteudo/avaliacao-e-planejamento-digital": {
    arquivo: "primeira-avaliacao.webp",
    largura: 864,
    altura: 864,
    titulo: "Como começa a avaliação",
    alt: "Modelo da campanha Invisalign segura um alinhador transparente. O texto da arte apresenta o início do tratamento em três passos.",
    legenda:
      "A primeira consulta é o momento de entender o que pode ser avaliado e quais etapas fazem sentido para você.",
  },
  "/conteudo/alimentacao-e-bebidas-com-alinhadores": {
    arquivo: "pausa-para-o-cafe.webp",
    largura: 864,
    altura: 1080,
    titulo: "A pausa para o café",
    alt: "Pessoa da campanha Invisalign segura uma xícara. A peça pergunta se é possível tomar café durante o tratamento.",
    legenda:
      "Veja nas perguntas deste guia o que fazer com as placas antes de beber café, inclusive sem açúcar.",
  },
};

export function MidiaDeAlinhadores({ caminho }: { caminho: string }) {
  const imagem = imagens[caminho];
  if (imagem) {
    return (
      <section className="cartao mt-7 p-5" aria-labelledby="midia-alinhadores">
        <h2 id="midia-alinhadores" className="text-frase">
          {imagem.titulo}
        </h2>
        <figure className="mt-4 grid items-start gap-4 sm:grid-cols-[minmax(0,15rem)_1fr]">
          <img
            src={`${base}/${imagem.arquivo}`}
            alt={imagem.alt}
            width={imagem.largura}
            height={imagem.altura}
            className="h-auto w-full max-w-60 rounded-xl"
            loading="lazy"
            decoding="async"
          />
          <figcaption className="text-corpo">
            <p>{imagem.legenda}</p>
            <p className="text-pequeno mt-2 text-tinta-suave">{credito}</p>
          </figcaption>
        </figure>
      </section>
    );
  }

  return caminho === capituloDoKit ? <VideoDoKit /> : null;
}

function VideoDoKit() {
  const player = useRef<HTMLVideoElement>(null);
  const [iniciado, setIniciado] = useState(false);
  const arquivo = `${base}/kit-inicial.mp4`;

  function reproduzir(evento: MouseEvent<HTMLAnchorElement>) {
    const video = player.current;
    if (!video || evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
    evento.preventDefault();
    // Definir a origem no clique mantém a ativação do navegador, inclusive no WebKit.
    video.src = arquivo;
    video.controls = true;
    setIniciado(true);
    video.focus();
    void video.play().catch(() => {
      // Os controles e o link para o arquivo ficam disponíveis se a execução automática falhar.
    });
  }

  return (
    <section className="cartao mt-7 p-5" aria-labelledby="midia-alinhadores">
      <h2 id="midia-alinhadores" className="text-frase">
        O que aparece no kit inicial de alinhadores?
      </h2>
      <figure className="mt-4 grid items-start gap-4 sm:grid-cols-[minmax(0,14rem)_1fr]">
        <div>
          <video
            ref={player}
            poster={`${base}/kit-inicial-poster.webp`}
            width={720}
            height={1280}
            controls={iniciado}
            playsInline
            preload="none"
            tabIndex={-1}
            className="h-auto w-full max-w-56 rounded-xl"
            aria-label="Animação de cinco segundos sobre o kit inicial Invisalign"
            aria-describedby="kit-inicial-legenda"
          />
          <a
            className="link mt-3 inline-block"
            href={arquivo}
            onClick={iniciado ? undefined : reproduzir}
          >
            {iniciado ? "Abrir o arquivo do vídeo" : "Reproduzir vídeo"}
          </a>
        </div>
        <figcaption id="kit-inicial-legenda" className="text-corpo">
          <p>
            A animação, sem áudio, lista quatro itens de um exemplo de kit Invisalign. Aparecem
            bolsa, manual, estojo e alinhadores. Confirme com a equipe quais itens acompanham seu
            tratamento.
          </p>
          <p className="text-pequeno mt-2 text-tinta-suave">{credito}</p>
        </figcaption>
      </figure>
    </section>
  );
}
