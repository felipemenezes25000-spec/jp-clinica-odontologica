/* Filmes oficiais. Apenas o vídeo visível é reproduzido, sempre sem áudio. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const saver = !!navigator.connection?.saveData;
  const mobile = matchMedia("(max-width: 760px), (pointer: coarse)");
  const players = new Map();
  const insideDialog = () =>
    !!document.querySelector("dialog[open]") || document.body.classList.contains("menushow");
  for (const box of document.querySelectorAll("[data-film]")) {
    const video = box.querySelector("video"),
      play = box.querySelector("[data-replay]");
    const seek = box.querySelector("[data-seek]"),
      full = box.querySelector("[data-screen]");
    const fallback = box.querySelector(".iv-file");
    const isDemo = box.classList.contains("iv-model");
    const baseName =
      box.dataset.film === "flower"
        ? "o vídeo do alinhador"
        : isDemo
          ? "a simulação"
          : "o escaneamento";
    let onscreen = false,
      manualPause = false,
      initiated = false,
      ended = false,
      queued = null,
      raf = 0;
    video.controls = false;
    video.muted = true;
    video.loop = !isDemo;
    video.playsInline = true;
    box.querySelector(".iv-controls").hidden = false;
    box.classList.add("iv-on");
    function update() {
      const stopped = video.paused || video.ended;
      play.setAttribute(
        "aria-label",
        (stopped ? (video.ended ? "Rever " : "Reproduzir ") : "Pausar ") + baseName,
      );
      play.classList.toggle("is-playing", !stopped);
    }
    function draw() {
      const pos = video.duration ? Math.min(100, (100 * video.currentTime) / video.duration) : 0;
      seek.value = pos;
      seek.style.setProperty("--elapsed", pos + "%");
      seek.setAttribute("aria-valuetext", Math.round(pos) + "%");
    }
    function step() {
      draw();
      if (!video.paused && !video.ended) raf = requestAnimationFrame(step);
    }
    function start(fromClick = false) {
      if (
        !fromClick &&
        (!onscreen ||
          // No celular, mantenha o pôster até a pessoa iniciar o filme de abertura.
          (!initiated && box.dataset.film === "flower" && mobile.matches) ||
          ended ||
          document.hidden ||
          insideDialog() ||
          manualPause ||
          saver ||
          reduce.matches)
      )
        return;
      if (video.ended) video.currentTime = 0;
      if (fromClick) {
        manualPause = false;
        ended = false;
      }
      initiated = true;
      video.play().catch(() => {
        update();
      });
    }
    function react() {
      if (document.hidden || insideDialog() || !onscreen) {
        if (!video.paused) video.pause();
      } else if (!initiated || (!ended && !manualPause)) start();
    }
    play.addEventListener("click", () => {
      if (video.paused || video.ended) start(true);
      else {
        manualPause = true;
        video.pause();
      }
    });
    function move() {
      const x = Number(seek.value) / 100;
      manualPause = true;
      ended = false;
      video.pause();
      if (Number.isFinite(video.duration) && video.duration > 0) {
        video.currentTime = x * video.duration;
        queued = null;
        draw();
      } else {
        queued = x;
        if (!video.readyState && video.networkState !== 2) {
          video.preload = "metadata";
          video.load();
        }
      }
    }
    seek.addEventListener("input", move);
    video.addEventListener("loadedmetadata", () => {
      if (queued != null) {
        video.currentTime = queued * video.duration;
        queued = null;
      }
      draw();
    });
    video.addEventListener("playing", () => {
      update();
      cancelAnimationFrame(raf);
      step();
    });
    video.addEventListener("pause", () => {
      update();
      cancelAnimationFrame(raf);
      draw();
    });
    video.addEventListener("seeked", () => {
      update();
      draw();
    });
    video.addEventListener("ended", () => {
      ended = true;
      update();
      draw();
    });
    video.addEventListener("error", () => {
      fallback.hidden = false;
      box.querySelector(".iv-controls").hidden = true;
    });
    full.addEventListener("click", async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (box.requestFullscreen) await box.requestFullscreen();
        else if (video.webkitEnterFullscreen) {
          start(true);
          video.webkitEnterFullscreen();
        } else box.classList.toggle("iv-large");
      } catch {
        box.classList.toggle("iv-large");
      }
      syncFull();
    });
    function syncFull() {
      full.setAttribute(
        "aria-label",
        box.classList.contains("iv-large") || document.fullscreenElement === box
          ? "Sair da tela cheia"
          : "Ver vídeo em tela cheia",
      );
    }
    document.addEventListener("fullscreenchange", syncFull);
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (document.fullscreenElement === box) document.exitFullscreen().catch(() => {});
      else if (box.classList.contains("iv-large")) {
        box.classList.remove("iv-large");
        syncFull();
      }
    });
    function select(file, title) {
      const url = "/assets/invisalign/" + file;
      manualPause = false;
      ended = false;
      queued = null;
      video.pause();
      video.src = url + ".mp4";
      fallback.href = video.src;
      fallback.hidden = true;
      box.querySelector(".iv-controls").hidden = false;
      box.dataset.film = file;
      video.setAttribute("aria-label", "Simulação Invisalign® de " + title);
      seek.value = 0;
      seek.style.setProperty("--elapsed", "0%");
      video.load();
      if (!reduce.matches && !saver) start(true);
      else {
        manualPause = true;
        update();
      }
    }
    players.set(box, { react, select });
    document.addEventListener("visibilitychange", react);
    reduce.addEventListener("change", () => {
      if (reduce.matches) video.pause();
      else react();
    });
    const threshold = isDemo ? 0.68 : 0.18;
    new IntersectionObserver(
      ([entry]) => {
        onscreen = entry.isIntersecting && entry.intersectionRatio >= threshold;
        react();
      },
      { threshold: [0, threshold] },
    ).observe(box);
    update();
  }
  const observer = new MutationObserver(() => {
    for (const p of players.values()) p.react();
  });
  observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  for (const el of document.querySelectorAll("dialog"))
    observer.observe(el, { attributes: true, attributeFilter: ["open"] });
  // A ação fixa não deve ocupar os controles nem cobrir a explicação da mordida.
  const activeSections = new Set();
  const visibility = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) activeSections.add(entry.target);
        else activeSections.delete(entry.target);
      }
      document.body.classList.toggle("using-simulator", activeSections.size > 0);
    },
    { rootMargin: "-10% 0px -6% 0px" },
  );
  document.querySelectorAll(".iv-cover,.iv-bites,.iv-scan").forEach((el) => visibility.observe(el));
  const preview = document.querySelector("#iv-preview");
  if (!preview) return;
  const model = players.get(preview.querySelector(".iv-model"));
  const tiles = [...document.querySelectorAll(".iv-pick")];
  tiles.forEach((btn, i) => {
    btn.addEventListener("click", () => {
      const title = btn.querySelector("span").textContent;
      for (const el of tiles) el.setAttribute("aria-pressed", String(el === btn));
      preview.querySelector("h3").textContent = title;
      preview.querySelector("p").textContent = btn.dataset.text;
      model.select(btn.dataset.clip, title);
      if (!reduce.matches)
        preview.querySelector(".iv-explain").animate(
          [
            { opacity: 0.3, transform: "translateY(8px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 350 },
        );
      if (btn.parentNode.scrollWidth > btn.parentNode.clientWidth)
        btn.parentNode.scrollTo({
          left: btn.offsetLeft - (btn.parentNode.clientWidth - btn.offsetWidth) / 2,
          behavior: reduce.matches ? "instant" : "smooth",
        });
    });
    btn.addEventListener("keydown", (e) => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      const next =
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? tiles.length - 1
            : (i + (e.key === "ArrowRight" ? 1 : -1) + tiles.length) % tiles.length;
      tiles[next].focus({ preventScroll: true });
      tiles[next].click();
    });
  });
})();
