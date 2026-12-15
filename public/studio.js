/* Interações das cenas, carrossel e visualizador de implante */
(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => Array.from(root.querySelectorAll(s));
  const on = (node, type, action, opts) => node?.addEventListener(type, action, opts);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const bound = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const brands = $("#convenios .marquee.moving");
  if (brands) {
    const viewport = brands.parentElement;
    const control = document.createElement("button");
    control.type = "button";
    control.className = "round brand-playback";
    function pauseBrands(paused) {
      control.classList.toggle("paused", paused);
      control.setAttribute(
        "aria-label",
        paused ? "Retomar rolagem automática" : "Pausar rolagem automática",
      );
      brands.classList.toggle("paused", paused);
      // Ao navegar pelos links, site.js interrompe a animação para expor o foco.
      if (!paused && !brands.classList.contains("moving")) {
        viewport.scrollLeft = 0;
        brands.classList.add("moving");
      }
    }
    on(control, "click", () => pauseBrands(!control.classList.contains("paused")));
    on(brands, "focusin", () => pauseBrands(true));
    on(motion, "change", () => {
      control.hidden = motion.matches;
      if (motion.matches) pauseBrands(true);
    });
    pauseBrands(false);
    viewport.before(control);
  }
  const cover = $(".cover");
  if (cover) {
    const shots = all(".moment"),
      headings = all(".verse"),
      desc = all(".excerpt");
    const cadence = 11000,
      auto = $("[data-auto]"),
      ring = $(".timeline div");
    let slide = 0,
      playing = !motion.matches,
      visible = true,
      due = 0,
      left = cadence,
      count,
      timeout,
      cleanup;
    function suspend() {
      if (timeout) {
        left = bound(due - performance.now(), 100, cadence);
        clearTimeout(timeout);
        timeout = null;
        count?.pause();
      }
    }
    function run() {
      if (!playing || !visible || document.hidden || $("dialog[open]") || timeout) return;
      if (!count)
        count = ring.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
          duration: cadence,
          fill: "forwards",
        });
      else count.play();
      due = performance.now() + left;
      timeout = setTimeout(() => show(slide + 1), left);
    }
    function playback() {
      auto.classList.toggle("paused", !playing);
      cover.classList.toggle("stopped", !playing);
      auto.setAttribute("aria-label", playing ? "Pausar destaques" : "Reproduzir destaques");
      $(".covercopy", cover).setAttribute("aria-live", playing ? "off" : "polite");
      if (playing) run();
      else suspend();
    }
    function loadShot(i) {
      const img = $("img", shots[i]),
        source = $("source", shots[i]);
      if (!img.getAttribute("src")) {
        source.srcset = source.dataset.srcset;
        img.src = img.dataset.src;
      }
      return img;
    }
    let ticket = 0;
    const ahead = () => {
      if (!navigator.connection?.saveData) loadShot((slide + 1) % shots.length);
    };
    if (!motion.matches) on(window, "load", () => setTimeout(ahead, 1400));
    async function show(i, manual = false) {
      i = (i + shots.length) % shots.length;
      if (manual) {
        playing = false;
        playback();
      }
      const current = ++ticket;
      if (i === slide) return;
      const img = loadShot(i);
      if (!img.complete) {
        try {
          await img.decode();
        } catch {}
      }
      if (ticket !== current) return;
      if (!img.naturalWidth) {
        playing = false;
        playback();
        return;
      }
      suspend();
      count?.cancel();
      count = null;
      left = cadence;
      clearTimeout(cleanup);
      cover.classList.add("changing");
      cover.style.setProperty("--focus", i < slide ? "23%" : "78%");
      cover.dataset.scene = i;
      shots.forEach((s, j) => {
        s.classList.toggle("old", j === slide);
        for (const n of [s, headings[j], desc[j]]) n.classList.toggle("current", j === i);
        headings[j].setAttribute("aria-hidden", j !== i);
        desc[j].setAttribute("aria-hidden", j !== i);
      });
      slide = i;
      $(".scenecount b").textContent = "0" + (i + 1);
      if (playing) setTimeout(ahead, 1300);
      cleanup = setTimeout(() => {
        shots.forEach((s) => s.classList.remove("old"));
      }, 1150);
      run();
    }
    on($("[data-prior]"), "click", () => show(slide - 1, true));
    on($("[data-after]"), "click", () => show(slide + 1, true));
    on(auto, "click", () => {
      playing = !playing;
      playback();
    });
    on(cover, "keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      show(slide + (e.key === "ArrowRight" ? 1 : -1), true);
    });
    let touch;
    on(cover, "touchstart", (e) => (touch = e.touches.length === 1 ? e.touches[0] : null), {
      passive: true,
    });
    on(
      cover,
      "touchend",
      (e) => {
        if (!touch) return;
        const p = e.changedTouches[0],
          dx = p.clientX - touch.clientX,
          dy = p.clientY - touch.clientY;
        if (Math.abs(dx) > 52 && Math.abs(dx) > 1.6 * Math.abs(dy))
          show(slide + (dx < 0 ? 1 : -1), true);
        touch = null;
      },
      { passive: true },
    );
    on(document, "visibilitychange", () => (document.hidden ? suspend() : run()));
    on(motion, "change", () => {
      if (motion.matches) {
        playing = false;
        playback();
      }
    });
    all("dialog").forEach((el) => on(el, "close", run));
    all("[data-tour],.navcta").forEach((el) =>
      on(el, "click", () => {
        if ($("dialog[open]")) suspend();
      }),
    );
    new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        visible ? run() : suspend();
      },
      { threshold: 0.18 },
    ).observe(cover);
    playback();
  }
  const rail = $(".collection");
  if (rail) {
    const area = $(".studio"),
      prev = $("[data-prev]", area),
      next = $("[data-next]", area),
      bar = $(".rangebar div");
    const act = () => {
      const delta = rail.scrollWidth - rail.clientWidth;
      prev.disabled = rail.scrollLeft < 3;
      next.disabled = rail.scrollLeft >= delta - 3;
      bar.style.width = (100 * rail.clientWidth) / rail.scrollWidth + "%";
      bar.style.transform = "translate3d(" + (100 * rail.scrollLeft) / rail.clientWidth + "%,0,0)";
    };
    for (const [btn, k] of [
      [prev, -1],
      [next, 1],
    ])
      on(btn, "click", () => {
        const step = rail.children[1].offsetLeft - rail.children[0].offsetLeft;
        rail.scrollBy({
          left: step * k * (innerWidth > 1100 ? 2 : 1),
          behavior: motion.matches ? "instant" : "smooth",
        });
      });
    on(rail, "scroll", act, { passive: true });
    on(window, "resize", act);
    act();
  }
  const stage = $(".modelstage");
  if (stage) {
    const button = $("[data-assembly-toggle]"),
      parts = all(".part"),
      pins = all("[data-piece]"),
      canvas = $("#implant");
    let model = null,
      assemblyOpen = true,
      introduced = false;
    function choose(i) {
      pins.forEach((pin, j) => pin.setAttribute("aria-pressed", j === i));
    }
    function separate(open) {
      assemblyOpen = open;
      stage.dataset.assembly = open ? "open" : "closed";
      model?.setProgress(open ? 1 : 0);
      button.setAttribute("aria-pressed", !open);
      $("span", button).textContent = open ? "Juntar peças" : "Separar peças";
      stage.classList.toggle("ready", open);
    }
    function expose() {
      if (introduced) return;
      introduced = true;
      separate(true);
    }
    const opening = new IntersectionObserver(
      ([r]) => {
        if (!r.isIntersecting) return;
        opening.disconnect();
        if (motion.matches) expose();
        else setTimeout(expose, 380);
      },
      { threshold: 0.37 },
    );
    pins.forEach((pin, i) =>
      on(pin, "click", () => {
        parts[i].open = true;
        choose(i);
        if (innerWidth <= 740)
          requestAnimationFrame(() => {
            const box = parts[i].getBoundingClientRect();
            if (box.bottom > innerHeight - 88)
              window.scrollBy({
                top: box.bottom - innerHeight + 98,
                behavior: motion.matches ? "instant" : "smooth",
              });
          });
      }),
    );
    parts.forEach((p, i) =>
      on(p, "toggle", () => {
        if (p.open) {
          choose(i);
          if (!assemblyOpen) separate(true);
        } else if (!parts.some((d) => d.open)) choose(-1);
      }),
    );
    on(button, "click", () => {
      introduced = true;
      separate(!assemblyOpen);
    });
    // Criar o contexto WebGL e a geometria é caro. Espere o modelo entrar na tela.
    const montarAoExibir = new IntersectionObserver(
      async ([r]) => {
        if (!r.isIntersecting) return;
        montarAoExibir.disconnect();
        try {
          const { mount } = await import("/assets/implant.js");
          model = mount(canvas);
          const spin = $(".spin", stage);
          if (model.canRotate) {
            const check = () => (spin.hidden = motion.matches);
            check();
            on(motion, "change", check);
            on(spin, "click", () => {
              const paused = spin.classList.toggle("hold");
              model.play(!paused);
              spin.setAttribute("aria-label", paused ? "Reproduzir rotação" : "Pausar rotação");
            });
          }
          stage.classList.add("mounted");
          if (introduced) separate(assemblyOpen);
          else opening.observe(stage);
        } catch {
          canvas.replaceWith(
            Object.assign(new Image(), {
              src: "/assets/implantes-dentarios.webp",
              alt: "Ilustração de implante dentário",
            }),
          );
          stage.classList.add("mounted");
          $(".modelcontrols", stage).hidden = true;
        }
      },
      { rootMargin: "0px" },
    );
    montarAoExibir.observe(stage);
    on(window, "pagehide", (e) => {
      if (!e.persisted) model?.destroy();
    });
  }
  if (!motion.matches && "IntersectionObserver" in window) {
    const entry = new IntersectionObserver(
      (rows) => {
        rows.forEach(({ target: t, isIntersecting: visible }) => {
          if (!visible) return;
          entry.unobserve(t);
          if (t.matches(".iv-promo .iv-copy")) {
            Array.from(t.children).forEach((part, i) =>
              part.animate(
                [
                  { opacity: 0.15, transform: "translateY(27px)" },
                  { opacity: 1, transform: "none" },
                ],
                {
                  duration: 740,
                  delay: i * 78,
                  easing: "cubic-bezier(.21,.71,.14,1)",
                  fill: "backwards",
                },
              ),
            );
            return;
          }
          const picture = t.matches(".gallery,.tphoto,.featurepic");
          const delay = t.matches(".service,.rail figure,.guidelink")
            ? Math.min(4, [...t.parentElement.children].indexOf(t)) * 65
            : 0;
          const frames = picture
            ? [
                { clipPath: "inset(12% 3% 20% round 30px)", opacity: 0.25 },
                { clipPath: "inset(0% 0% 0% round 0px)", opacity: 1 },
              ]
            : [
                { transform: "translateY(35px)", opacity: 0 },
                { transform: "translateY(0)", opacity: 1 },
              ];
          t.animate(frames, {
            duration: picture ? 1150 : 755,
            delay,
            easing: "cubic-bezier(.21,.71,.14,1)",
            fill: "backwards",
          });
        });
      },
      { rootMargin: "0px 0px 28px 0px", threshold: 0 },
    );
    all(
      ".home h2:not(.sr,.iv-promo h2),.iv-promo .iv-copy,.collection .service,.rail figure,.gallery,.featurepic,.guidepromo .guidelink,.formbox,.ways a,.rooms .actions,.prose>h2,.insgrid article,.photostrip button,.routegrid>img",
    ).forEach((t) => entry.observe(t));
    const depths = new Map();
    const parallax = new IntersectionObserver(
      (rows) => {
        rows.forEach((r) => {
          if (r.isIntersecting) depths.set(r.target, $("img", r.target) || r.target);
          else depths.delete(r.target);
        });
        repaint();
      },
      { rootMargin: "60px" },
    );
    all(".widesmile,.room,.tphoto").forEach((t) => parallax.observe(t));
    let queued = false;
    function repaint() {
      if (queued || !depths.size) return;
      queued = true;
      requestAnimationFrame(() => {
        for (const [holder, image] of depths) {
          const b = holder.getBoundingClientRect(),
            p = bound((innerHeight - b.top) / (innerHeight + b.height));
          image.style.setProperty("--lift", p * 7 - 3.5 + "%");
        }
        queued = false;
      });
    }
    on(window, "scroll", repaint, { passive: true });
    on(window, "resize", repaint);
  }
})();

/* Passagem do cartão à página do tratamento e arraste com o mouse. */
(() => {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const plates = document.querySelectorAll(".service, .listing");
  function clearImage() {
    document.querySelector("[data-transfer]")?.removeAttribute("data-transfer");
  }
  if (plates.length) {
    addEventListener("pageshow", clearImage);
    for (const item of plates)
      item.addEventListener("click", (e) => {
        if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || motion.matches) return;
        clearImage();
        item.querySelector(".art, .listpic")?.setAttribute("data-transfer", "");
      });
  }
  for (const strip of document.querySelectorAll(".collection,.rail")) {
    let start = null,
      moved = false,
      release;
    strip.addEventListener("dragstart", (e) => e.preventDefault());
    strip.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      clearTimeout(release);
      moved = false;
      start = { origin: e.clientX, scroll: strip.scrollLeft, id: e.pointerId };
    });
    strip.addEventListener("pointermove", (e) => {
      if (start?.id !== e.pointerId || !(e.buttons & 1)) return;
      const delta = e.clientX - start.origin;
      if (!moved && Math.abs(delta) < 7) return;
      if (!moved) {
        moved = true;
        strip.setPointerCapture(e.pointerId);
        strip.classList.add("pulling");
      }
      strip.scrollLeft = start.scroll - delta;
    });
    function finish(e) {
      if (start?.id !== e.pointerId) return;
      const delta = e.clientX - start.origin;
      const origin = start.scroll;
      start = null;
      if (!moved) return;
      const step = strip.children[1].offsetLeft - strip.children[0].offsetLeft;
      const distance = Math.abs(delta) > 41 ? Math.max(1, Math.round(Math.abs(delta) / step)) : 0;
      strip.classList.remove("pulling");
      strip.scrollTo({
        left: origin - Math.sign(delta) * step * distance,
        behavior: motion.matches ? "instant" : "smooth",
      });
      release = setTimeout(() => (moved = false), 90);
    }
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
      strip.addEventListener(type, finish);
    strip.addEventListener(
      "click",
      (e) => {
        if (moved) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true,
    );
  }
})();

(() => {
  const root = document.querySelector(".journey");
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  if (root) {
    const cuts = [...root.querySelectorAll(".cuts a")],
      shots = [...root.querySelectorAll(".storyimage")],
      chapters = [...root.querySelectorAll(".chapter")];
    const panel = root.querySelector(".film");
    let visible = false,
      queued = false,
      selected = 0;
    function paint() {
      queued = false;
      const region = root.getBoundingClientRect();
      document.body.classList.toggle(
        "in-journey",
        region.top < innerHeight * 0.65 && region.bottom > innerHeight * 0.55,
      );
      const bounds = panel.getBoundingClientRect(),
        point =
          innerWidth > 760
            ? bounds.top + bounds.height / 2
            : Math.min(
                innerHeight - 110,
                bounds.bottom + Math.max(100, (innerHeight - bounds.bottom) * 0.4),
              );
      let current = 0;
      for (const [i, section] of chapters.entries())
        if (section.getBoundingClientRect().top <= point) current = i;
      if (current !== selected) {
        cuts.forEach((a, i) => {
          a.setAttribute("aria-current", i === current);
          shots[i].classList.toggle("now", i === current);
          chapters[i].classList.toggle("now", i === current);
        });
        selected = current;
      }
      if (!reduced.matches) {
        const pos = root.getBoundingClientRect(),
          v = Math.max(0, Math.min(1, (innerHeight - pos.top) / (innerHeight + pos.height)));
        panel.style.setProperty("--drift", v * 10 - 5 + "%");
      }
    }
    function request() {
      if (visible && !queued) {
        queued = true;
        requestAnimationFrame(paint);
      }
    }
    new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (!visible) document.body.classList.remove("in-journey");
        request();
      },
      { rootMargin: "90px" },
    ).observe(root);
    addEventListener("scroll", request, { passive: true });
    addEventListener("resize", request);
  }
  const profile = document.querySelector(".profile");
  if (profile) {
    const set = (sel, val) => (profile.querySelector(sel).textContent = val);
    for (const button of document.querySelectorAll("[data-bio]")) {
      button.addEventListener("click", () => {
        const fig = button.closest("figure"),
          img = fig.querySelector("img").cloneNode();
        img.loading = "eager";
        profile.querySelector(".profile-image").replaceChildren(img);
        set("h2", fig.querySelector("h3").textContent);
        set("b", fig.querySelector("p").textContent);
        set("small", fig.querySelector("small").textContent);
        set("p", button.dataset.bio);
        profile.querySelector(".btn").href =
          "https://wa.me/5511976165117?text=" +
          encodeURIComponent(
            "Olá, JP! Vi o perfil de " +
              img.alt +
              " no site e gostaria de consultar os horários disponíveis. (Site JP · " +
              document.body.dataset.origin +
              ")",
          );
        profile.showModal();
      });
    }
    profile.querySelector("[data-profile-close]").addEventListener("click", () => profile.close());
    profile.addEventListener("click", (e) => {
      if (e.target === profile) profile.close();
    });
  }
})();
