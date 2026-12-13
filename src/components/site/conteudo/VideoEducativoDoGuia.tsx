import type { VideoEducativo } from "@/lib/biblioteca-descoberta";

export function VideoEducativoDoGuia({ video }: { video: VideoEducativo }) {
  return (
    <section className="cartao mt-7 p-5" aria-labelledby="video-do-guia">
      <h2 id="video-do-guia" className="text-frase">
        {video.titulo}
      </h2>
      <figure className="mt-4 grid items-start gap-4 sm:grid-cols-[minmax(0,16rem)_1fr]">
        <video
          src={video.arquivo}
          poster={video.poster}
          width={video.largura}
          height={video.altura}
          controls
          playsInline
          preload="none"
          aria-labelledby="video-do-guia"
          aria-describedby="video-do-guia-descricao"
          className="h-auto w-full rounded-xl"
        >
          {video.legenda && (
            <track kind="captions" label="Português (Brasil)" srcLang="pt-BR" src={video.legenda} />
          )}
        </video>
        <figcaption className="text-corpo">
          <p id="video-do-guia-descricao">{video.descricao}</p>
          <details className="mt-3">
            <summary className="link cursor-pointer">Ler a transcrição do vídeo</summary>
            <div className="mt-3 space-y-2">
              {video.transcricao.map((trecho, i) => (
                <p key={i}>{trecho}</p>
              ))}
            </div>
          </details>
          <a className="link mt-3 inline-block" href={video.arquivo}>
            Abrir vídeo em MP4
          </a>
        </figcaption>
      </figure>
    </section>
  );
}
