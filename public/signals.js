/* In-page signals only. No storage, tracking ID, message, service name, URL or search term. */
(() => {
  "use strict";
  const path = location.pathname;
  const kind =
    path === "/"
      ? "home"
      : path.startsWith("/tratamentos/")
        ? "service"
        : path.startsWith("/conteudo/")
          ? "guide"
          : "info";
  const medium = new URLSearchParams(location.search).get("utm_medium");
  const channel = ["organic", "cpc", "social", "email", "referral"].includes(medium)
    ? medium
    : "unclassified";
  const send = (event, extra = {}) =>
    document.dispatchEvent(
      new CustomEvent("jp:metric", { detail: Object.freeze({ event, kind, channel, ...extra }) }),
    );
  const place = (el) =>
    el.closest(".bookmodal")
      ? "dialog"
      : el.closest("header")
        ? "header"
        : el.closest(".cover")
          ? "hero"
          : el.closest(".quick")
            ? "bar"
            : el.closest("footer")
              ? "footer"
              : el.closest("#contato")
                ? "contact"
                : "content";
  const touched = new WeakSet();
  function start(form) {
    if (!form || touched.has(form)) return;
    touched.add(form);
    send("form_start", { placement: place(form) });
  }
  document.addEventListener("change", (e) => start(e.target.closest("[data-schedule]")));
  document.addEventListener(
    "submit",
    (e) => {
      if (!e.target.matches("[data-schedule]")) return;
      start(e.target);
      send("form_submit", { placement: place(e.target), stage: "preview" });
    },
    true,
  );
  document.addEventListener(
    "click",
    (e) => {
      const el = e.target.closest("a,button");
      if (!el) return;
      const extra = { placement: place(el) };
      if (el.matches(".navcta")) send("click_schedule", extra);
      else if (el.matches('a[href^="https://wa.me/"]')) send("click_whatsapp", extra);
      // O link do SAMU na página de urgência não representa um contato com a clínica.
      else if (el.matches('a[href="tel:+5511976165117"],a[href="tel:+551139759902"]'))
        send("click_phone", extra);
      else if (el.matches("[data-tour]")) send("open_tour", extra);
      else if (el.matches("[data-bio]")) send("open_profile", extra);
    },
    true,
  );
  const mark = [25, 50, 75, 90];
  let pending = false;
  function measure() {
    const depth =
      (100 * (window.innerHeight + window.scrollY)) / document.documentElement.scrollHeight;
    while (mark.length && depth >= mark[0]) send("scroll_depth", { percent: mark.shift() });
    pending = false;
  }
  window.addEventListener(
    "scroll",
    () => {
      if (mark.length && !pending) {
        pending = true;
        requestAnimationFrame(measure);
      }
    },
    { passive: true },
  );
  const team = document.querySelector("#equipe");
  if (team && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          send("view_team");
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -20% 0px" },
    );
    observer.observe(team);
  }
  send("page_view");
  if (kind === "service") send("view_service");
})();
