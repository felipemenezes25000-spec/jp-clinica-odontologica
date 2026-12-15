(() => {
  "use strict";

  const painel = document.getElementById("ligacao");
  const modal = document.querySelector(".bookmodal");
  const atalho = modal?.querySelector("a.callback");
  if (atalho) {
    atalho.href = "/#ligacao";
    atalho.removeAttribute("target");
  }
  if (!painel) return;

  const form = document.getElementById("form-retorno");
  const nome = document.getElementById("retorno-nome");
  const telefone = document.getElementById("retorno-telefone");
  const botao = form.querySelector('button[type="submit"]');
  const aviso = document.getElementById("retorno-status");
  const alternativas = document.getElementById("retorno-alternativas");

  function abrir(direto = false) {
    painel.open = true;
    (form.hidden ? aviso : nome).focus({ preventScroll: true });
    painel.scrollIntoView({ block: "start", behavior: direto === true ? "instant" : "auto" });
  }

  atalho?.addEventListener("click", (evento) => {
    if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    evento.preventDefault();
    // O agendador restaura o foco no cabeçalho ao fechar o diálogo.
    modal.addEventListener("close", abrir, { once: true });
    modal.close();
  });

  function erro(campo, texto) {
    campo.setAttribute("aria-invalid", String(Boolean(texto)));
    document.getElementById(campo.getAttribute("aria-describedby")).textContent = texto;
  }

  for (const campo of [nome, telefone]) {
    campo.addEventListener("input", () => {
      erro(campo, "");
      aviso.textContent = "";
    });
  }

  // O CRC deduplica por telefone e dia. Só rede e 5xx admitem uma nova tentativa.
  async function enviar(corpo) {
    for (let tentativa = 0; tentativa < 2; tentativa++) {
      const controle = new AbortController();
      const prazo = setTimeout(() => controle.abort(), 10000);
      try {
        const resposta = await fetch("/api/crc/lead", {
          method: "POST",
          mode: "same-origin",
          redirect: "error",
          referrerPolicy: "no-referrer",
          headers: { "Content-Type": "application/json" },
          keepalive: true,
          signal: controle.signal,
          body: corpo,
        });
        if (resposta.status >= 500) continue;
        if (!resposta.ok) return resposta.status;
        const dados = await resposta.json().catch(() => null);
        return dados?.ok === true && dados.recebido === true ? 200 : 0;
      } catch {
        // A resposta pode ter se perdido. Nunca confirme um pedido sem recibo.
      } finally {
        clearTimeout(prazo);
      }
    }
    return 0;
  }

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (botao.disabled || form.hidden) return;
    const pessoa = nome.value.trim();
    const numero = telefone.value.trim();
    const digitos = numero.replace(/\D/g, "").replace(/^00/, "");
    const valido = /^(?:55)?[1-9]\d(?:9\d{8}|[2-5]\d{7})$/.test(digitos);
    erro(nome, pessoa.length < 2 ? "Informe seu nome." : "");
    erro(telefone, valido ? "" : "Informe um telefone com DDD.");
    if (pessoa.length < 2 || !valido) {
      (pessoa.length < 2 ? nome : telefone).focus();
      return;
    }

    botao.disabled = nome.readOnly = telefone.readOnly = true;
    alternativas.hidden = true;
    aviso.textContent = "Enviando seu pedido…";
    // As preferências do WhatsApp e os parâmetros da URL ficam fora do pedido.
    const status = await enviar(
      JSON.stringify({
        nome: pessoa,
        telefone: numero,
        canalPreferido: "ligacao",
        mensagem: "Solicito uma ligação da recepção pelo formulário do site.",
        url: location.pathname,
        empresa: form.elements.empresa.value,
      }),
    );

    if (status === 200) {
      const manterFoco = form.contains(document.activeElement);
      form.reset();
      form.hidden = true;
      aviso.textContent = "Pedido recebido. A recepção vai ligar para você.";
      if (manterFoco) aviso.focus();
      document.dispatchEvent(new Event("jp:retorno-enviado"));
      return;
    }

    botao.disabled = nome.readOnly = telefone.readOnly = false;
    alternativas.hidden = false;
    if (status === 400) {
      aviso.textContent = "";
      erro(telefone, "Confira se o DDD e o número estão corretos.");
      if (painel.open) telefone.focus();
    } else {
      aviso.textContent =
        status === 429
          ? "Houve muitos pedidos seguidos. Aguarde alguns minutos ou fale com a recepção."
          : "Não conseguimos confirmar o pedido. Tente novamente ou fale com a recepção.";
    }
  });

  // Só exponha os campos após instalar o preventDefault. Sem JS, ficam os links.
  alternativas.hidden = true;
  form.hidden = false;
  botao.disabled = false;
  if (location.hash === "#ligacao") {
    // O navegador ainda pode reposicionar o foco ao resolver o fragmento no carregamento.
    painel.open = true;
    const focarDestino = () =>
      requestAnimationFrame(() => {
        if (location.hash !== "#ligacao" || !painel.open || form.hidden) return;
        if ([document.body, painel, document.documentElement].includes(document.activeElement)) {
          abrir(true);
        }
      });
    if (document.readyState === "complete") focarDestino();
    else window.addEventListener("load", focarDestino, { once: true });
  }
  window.addEventListener("hashchange", () => {
    if (location.hash === "#ligacao") abrir();
  });
})();
