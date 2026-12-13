"use strict";
const $ = (s, t = document) => t.querySelector(s),
  all = (s, t = document) => Array.from(t.querySelectorAll(s));
const on = (v, e, cb, opts) => v?.addEventListener(e, cb, opts);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const body = document.body,
  toggle = $("#toggle"),
  nav = $("#nav");
function closeSubs(except) {
  for (const b of all(".navbtn")) if (b !== except) b.setAttribute("aria-expanded", false);
}
function menu(state) {
  body.classList.toggle("menushow", state);
  toggle.setAttribute("aria-expanded", state);
  toggle.setAttribute("aria-label", state ? "Fechar menu" : "Abrir menu");
  closeSubs();
  if (state)
    requestAnimationFrame(() => {
      if (body.classList.contains("menushow")) $(".navbtn").focus();
    });
}
on(toggle, "click", () => menu(!body.classList.contains("menushow")));
all(".navbtn").forEach((b) =>
  on(b, "click", () => {
    closeSubs(b);
    b.setAttribute("aria-expanded", b.getAttribute("aria-expanded") !== "true");
  }),
);
on(document, "click", (e) => {
  if (!e.target.closest(".group")) closeSubs();
  if (e.target.closest("a") || !e.target.closest("#top")) menu(false);
});
on(document, "focusin", (e) => {
  if (!e.target.closest("#top")) menu(false);
  else if (!e.target.closest(".group")) closeSubs();
});
on(document, "keydown", (e) => {
  if (e.key === "Tab" && body.classList.contains("menushow")) {
    const focusable = all("#top a,#top button").filter(
      (el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden",
    );
    const start = focusable[0],
      end = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === start) {
      e.preventDefault();
      end.focus();
    } else if (!e.shiftKey && document.activeElement === end) {
      e.preventDefault();
      start.focus();
    }
  }
  if (e.key === "Escape") {
    const active = $(".navbtn[aria-expanded=true]");
    if (active) {
      active.focus();
      closeSubs();
    } else if (body.classList.contains("menushow")) {
      menu(false);
      toggle.focus();
    }
  }
});
on(matchMedia("(max-width: 1020px)"), "change", () => menu(false));
function legacy() {
  if (location.pathname !== "/") return;
  const p = {
    "#historia": "/sobre#historia",
    "#orientacoes-e-duvidas": "/duvidas",
    "#conteudo": "/conteudo",
    "#aviso-cookies": "/politica-de-privacidade",
  }[location.hash];
  if (p) location.replace(p);
}
legacy();
on(window, "hashchange", legacy);
const hero = $(".cover"),
  land = $(".panorama"),
  contact = $("#contato"),
  progress = $(".progress");
let frame = false;
function scroll() {
  const y = window.scrollY,
    height = window.innerHeight;
  body.classList.toggle("scrolled", y > 32);
  const r = contact?.getBoundingClientRect();
  body.classList.toggle(
    "showquick",
    y > (hero ? hero.clientHeight - 108 : 320) && !(r && r.top < height * 0.7 && r.bottom > 100),
  );
  if (land && !reduced.matches && y < height + 300 && window.innerWidth > 760)
    land.style.setProperty("--py", Math.max(0, y * 0.095) + "px");
  progress.style.setProperty(
    "--progress",
    Math.min(1, Math.max(0, y / (document.documentElement.scrollHeight - height) || 0)),
  );
  frame = false;
}
function requestScroll() {
  if (!frame) {
    frame = true;
    requestAnimationFrame(scroll);
  }
}
on(window, "scroll", requestScroll, { passive: true });
on(window, "resize", requestScroll);
on(window, "load", requestScroll);
scroll();
if (land && !reduced.matches && matchMedia("(pointer:fine)").matches) {
  let current = [0, 0],
    target = [0, 0],
    moving = false;
  function drift() {
    for (let i = 0; i < 2; i++) current[i] += (target[i] - current[i]) * 0.055;
    land.style.setProperty("--dx", current[0] + "px");
    land.style.setProperty("--dy", current[1] + "px");
    if (Math.abs(current[0] - target[0]) + Math.abs(current[1] - target[1]) > 0.05)
      requestAnimationFrame(drift);
    else moving = false;
  }
  function aim(x, y) {
    target = [x, y];
    if (!moving) {
      moving = true;
      requestAnimationFrame(drift);
    }
  }
  on(hero, "pointermove", (e) =>
    aim((0.5 - e.clientX / window.innerWidth) * 13, (0.5 - e.clientY / window.innerHeight) * 9),
  );
  on(hero, "pointerleave", () => aim(0, 0));
}
const marque = $(".marquee");
if (marque && !reduced.matches) {
  all("a", marque).forEach((a) => {
    const b = a.cloneNode(true);
    b.tabIndex = -1;
    b.setAttribute("aria-hidden", true);
    marque.append(b);
  });
  function gap() {
    marque.style.setProperty(
      "--half-gap",
      (parseFloat(getComputedStyle(marque).columnGap) -
        parseFloat(getComputedStyle(marque).paddingLeft)) /
        2 +
        "px",
    );
  }
  gap();
  on(window, "resize", gap);
  marque.classList.add("moving");
  on(marque, "focusin", () => {
    marque.classList.remove("moving");
    document.activeElement.scrollIntoView({ inline: "nearest", block: "nearest" });
  });
}
for (const box of all("[data-rail]")) {
  const rail = $(".rail", box),
    prev = $("[data-prev]", box),
    next = $("[data-next]", box);
  function state() {
    prev.disabled = rail.scrollLeft < 5;
    next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 5;
  }
  for (const [button, d] of [
    [prev, -1],
    [next, 1],
  ])
    on(button, "click", () =>
      rail.scrollBy({
        left: d * (rail.children[1].offsetLeft - rail.children[0].offsetLeft),
        behavior: reduced.matches ? "instant" : "smooth",
      }),
    );
  state();
  on(rail, "scroll", state, { passive: true });
  on(window, "resize", state);
}
const tour = $(".tour");
if (tour) {
  const stage = $(".tourstage", tour),
    zoom = $("[data-zoom]", tour);
  const counter = $("#tournum"),
    title = $("#tourcaption"),
    pause = $("[data-playing]"),
    bar = $(".tourtime");
  const slides = JSON.parse(tour.dataset.gallery).map(({ file, caption }) => {
    const img = new Image();
    img.setAttribute("aria-hidden", "true");
    img.alt = caption;
    img.dataset.src = file;
    img.decoding = "async";
    img.draggable = false;
    stage.append(img);
    return img;
  });
  const picker = document.createElement("div");
  picker.className = "tour-select";
  picker.setAttribute("role", "group");
  picker.setAttribute("aria-label", "Escolha um ambiente");
  const scenes = slides.map((im, j) => {
    const choice = document.createElement("button");
    choice.type = "button";
    choice.title = im.alt;
    choice.setAttribute(
      "aria-label",
      "Ver foto " + (j + 1) + " de " + slides.length + ", " + im.alt,
    );
    on(choice, "click", () => {
      playing = false;
      show(j);
    });
    picker.append(choice);
    return choice;
  });
  $(".tourbottom", tour).insertBefore(picker, $(".tourbottom .controls", tour));
  let i = 0,
    playing = false,
    timer,
    enlarged = false,
    x = 0,
    y = 0,
    drag = null,
    ticket = 0;
  function position(dx, dy) {
    const photo = slides[i],
      w = stage.clientWidth,
      h = stage.clientHeight;
    const k = Math.min(w / (photo.naturalWidth || w), h / (photo.naturalHeight || h));
    const edgeX = Math.max(0, photo.naturalWidth * k - w / 2),
      edgeY = Math.max(0, photo.naturalHeight * k - h / 2);
    x = Math.max(-edgeX, Math.min(edgeX, dx));
    y = Math.max(-edgeY, Math.min(edgeY, dy));
    stage.style.setProperty("--pan-x", x + "px");
    stage.style.setProperty("--pan-y", y + "px");
  }
  function setZoom(value) {
    enlarged = value;
    drag = null;
    if (value) playing = false;
    zoom.setAttribute("aria-pressed", String(value));
    zoom.setAttribute("aria-label", value ? "Reduzir foto" : "Ampliar foto");
    stage.classList.toggle("magnified", value);
    stage.classList.remove("dragging");
    position(0, 0);
    time();
  }
  function show(n) {
    i = (n + slides.length) % slides.length;
    const t = ++ticket,
      selected = slides[i];
    setZoom(false);
    clearTimeout(timer);
    if (!selected.getAttribute("src")) selected.src = selected.dataset.src;
    function reveal() {
      if (t !== ticket || !tour.open) return;
      slides.forEach((im, j) => {
        im.classList.toggle("show", i === j);
        im.setAttribute("aria-hidden", i !== j);
        scenes[j].setAttribute("aria-current", String(i === j));
      });
      tour.style.setProperty("--ambient", 'url("' + selected.getAttribute("src") + '")');
      counter.textContent = i + 1 + " de " + slides.length;
      title.textContent = selected.alt;
      for (const j of [(i + 1) % slides.length, (i + slides.length - 1) % slides.length]) {
        if (!slides[j].getAttribute("src") && !navigator.connection?.saveData)
          slides[j].src = slides[j].dataset.src;
      }
      time();
    }
    if (selected.complete && selected.naturalWidth) reveal();
    else
      selected.decode().then(reveal, () => {
        if (t === ticket) {
          playing = false;
          time();
          title.textContent = "Não foi possível carregar esta foto.";
        }
      });
  }
  function time() {
    clearTimeout(timer);
    bar.getAnimations().forEach((a) => a.cancel());
    bar.style.opacity = playing ? "1" : "0";
    pause.classList.toggle("paused", !playing);
    pause.setAttribute("aria-label", playing ? "Pausar apresentação" : "Reproduzir apresentação");
    if (playing && tour.open) {
      if (!reduced.matches)
        bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 6000 });
      timer = setTimeout(() => show(i + 1), 6000);
    }
  }
  all("[data-tour]").forEach((button) =>
    on(button, "click", () => {
      playing = !reduced.matches;
      tour.showModal();
      show(+button.dataset.tour);
    }),
  );
  on(pause, "click", () => {
    if (enlarged) setZoom(false);
    playing = !playing;
    time();
  });
  on(zoom, "click", () => setZoom(!enlarged));
  on($("[data-close]"), "click", () => tour.close());
  on(tour, "close", () => {
    ticket++;
    playing = false;
    setZoom(false);
  });
  on(tour, "click", (e) => {
    if (e.target === tour) tour.close();
  });
  on($("[data-tprev]"), "click", () => show(i - 1));
  on($("[data-tnext]"), "click", () => show(i + 1));
  on(tour, "keydown", (e) => {
    const moves = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    if (enlarged && moves[e.key]) {
      const [a, b] = moves[e.key];
      position(x + a * 64, y + b * 64);
      e.preventDefault();
    } else if (e.key === "ArrowLeft") show(i - 1);
    else if (e.key === "ArrowRight") show(i + 1);
  });
  on(stage, "pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = { start: e.clientX, top: e.clientY, x, y, id: e.pointerId };
    stage.setPointerCapture(e.pointerId);
    if (enlarged) stage.classList.add("dragging");
  });
  on(stage, "pointermove", (e) => {
    if (drag && drag.id === e.pointerId && enlarged)
      position(drag.x + e.clientX - drag.start, drag.y + e.clientY - drag.top);
  });
  on(stage, "pointerup", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = drag.start - e.clientX,
      dy = drag.top - e.clientY;
    stage.classList.remove("dragging");
    drag = null;
    if (!enlarged && Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy)) show(i + Math.sign(dx));
    else if (Math.hypot(dx, dy) < 6) {
      setZoom(!enlarged);
      if (enlarged) {
        const box = stage.getBoundingClientRect();
        position(box.width / 2 + box.left - e.clientX, box.height / 2 + box.top - e.clientY);
      }
    }
  });
  on(stage, "pointercancel", () => {
    drag = null;
    stage.classList.remove("dragging");
  });
  on(window, "resize", () => {
    if (enlarged) position(x, y);
  });
  on(document, "visibilitychange", () => {
    if (document.hidden && tour.open) {
      playing = false;
      time();
    }
  });
}
const book = $(".bookmodal"),
  launch = $(".navcta");
if (book && typeof book.showModal === "function") {
  launch.setAttribute("aria-haspopup", "dialog");
  on(launch, "click", (e) => {
    if (e.metaKey || e.shiftKey || e.ctrlKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    menu(false);
    book.showModal();
    book.scrollTop = 0;
  });
  on($("[data-bookclose]", book), "click", () => book.close());
  on(book, "click", (e) => {
    if (e.target === book) book.close();
  });
  on(book, "close", () => launch.focus({ preventScroll: true }));
}
for (const form of all("[data-schedule]")) {
  const box = form.closest(".formbox"),
    preview = $(".prepare", box),
    target = $("a.btn", preview);
  const visit = $("[data-visit]", form),
    mode = $("[data-plan]", form);
  on(form, "submit", (e) => {
    e.preventDefault();
    const reason = visit.value,
      plan = mode.value,
      period = form.elements.period.value;
    const text = [
      "Olá, JP!",
      reason === "Conversa com a recepção"
        ? "Gostaria de conversar com a recepção."
        : reason === "Retorno"
          ? "Gostaria de marcar um retorno."
          : "Gostaria de marcar uma " + reason.toLowerCase() + ".",
      plan === "Ainda não sei"
        ? "Quero conhecer as modalidades de atendimento."
        : plan === "Particular"
          ? "Atendimento particular."
          : "Quero confirmar a cobertura do plano " + plan + ".",
      period === "Indiferente"
        ? "Tenho flexibilidade de horário."
        : "Prefiro o período da " + period.toLowerCase() + ".",
      "Quais horários estão disponíveis?",
      "(Site JP · " + body.dataset.origin + ")",
    ].join(" ");
    $("p", preview).textContent = text;
    target.href = form.action + "?text=" + encodeURIComponent(text);
    form.hidden = true;
    preview.hidden = false;
    $("h4", preview).focus();
    if (book?.open) book.scrollTop = 0;
  });
  on($("[data-edit]", preview), "click", () => {
    form.hidden = false;
    preview.hidden = true;
    visit.focus();
    if (book?.open) book.scrollTop = 0;
  });
}

const norm = (t) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
for (const group of all("[data-find]")) {
  const rows = all("[data-cat],.qa", group),
    search = $("input[type=search]", group),
    choice = $("#theme", group),
    chips = all("[data-filter]", group),
    more = $("[data-more]", group);
  const bag = rows.map((r) => norm(r.textContent + " " + (r.dataset.cat || "")));
  let active = "",
    limit = more ? 12 : Infinity;
  function update(reset = true) {
    if (reset && more) limit = 12;
    const words = norm(search?.value || "")
      .split(" ")
      .filter(Boolean);
    const cat = choice ? choice.value : active;
    let n = 0;
    rows.forEach((r, j) => {
      const hit = (!cat || cat === r.dataset.cat) && words.every((w) => bag[j].includes(w));
      if (hit) n++;
      r.hidden = !hit || n > limit;
    });
    $(".match", group).textContent = n === 1 ? "1 resultado" : n + " resultados";
    $(".empty", group).hidden = !!n;
    if (more) {
      more.hidden = limit >= n;
      more.textContent = "Mostrar mais guias (" + Math.max(0, n - limit) + ")";
    }
    chips.forEach((c) => c.setAttribute("aria-pressed", c.dataset.filter === (active || "Todos")));
  }
  on(search, "input", update);
  on(choice, "change", update);
  chips.forEach((c) =>
    on(c, "click", () => {
      active = c.dataset.filter === "Todos" ? "" : c.dataset.filter;
      update();
    }),
  );
  on(more, "click", () => {
    const last = all("[data-cat]:not([hidden])", group).length;
    limit += 12;
    update(false);
    all("[data-cat]:not([hidden])", group)[last]?.focus({ preventScroll: true });
  });
  on($("[data-reset]", group), "click", () => {
    if (search) search.value = "";
    if (choice) choice.value = "";
    active = "";
    update();
    search?.focus();
  });
  update();
}
const copy = $("[data-copy]");
on(copy, "click", async () => {
  const t = "Rua Rio Verde, 1029, Vila Bruna, São Paulo, SP, CEP 02934-201",
    prev = copy.innerHTML;
  try {
    await navigator.clipboard.writeText(t);
    copy.textContent = "Endereço copiado";
    setTimeout(() => (copy.innerHTML = prev), 2600);
  } catch {
    const range = document.createRange();
    range.selectNodeContents($(".intro p"));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    copy.textContent = "Endereço selecionado";
  }
});

if (matchMedia("(hover:hover)").matches && !reduced.matches) {
  for (const art of all(".art")) {
    on(art, "pointermove", (evt) => {
      const bounds = art.getBoundingClientRect(),
        a = (evt.clientX - bounds.x) / bounds.width,
        b = (evt.clientY - bounds.y) / bounds.height;
      art.setAttribute("data-tilt", "");
      art.style.setProperty("--rx", (0.5 - b) * 11 + "deg");
      art.style.setProperty("--ry", (a - 0.5) * 11 + "deg");
      art.style.setProperty("--gx", a * 100 + "%");
      art.style.setProperty("--gy", b * 100 + "%");
    });
    on(art, "pointerleave", () => art.removeAttribute("data-tilt"));
  }
}
const showMap = $("[data-map]");
on(showMap, "click", () => {
  const frame = document.createElement("iframe");
  frame.title = "Localização da JP Clínica Integrada Odontológica no Google Maps";
  frame.referrerPolicy = "no-referrer-when-downgrade";
  frame.src =
    "https://www.google.com/maps?q=Rua+Rio+Verde+1029+Vila+Bruna+São+Paulo+SP+02934-201&z=16&output=embed";
  frame.allowFullscreen = true;
  showMap.replaceWith(frame);
});
