for (const caixa of document.querySelectorAll("[data-palpites]")) {
  const itens = [...caixa.querySelectorAll("[data-certa]")], placar = document.getElementById(caixa.dataset.palpites);
  const feitos = /* @__PURE__ */ new Map();
  for (const li of itens) {
    const resp = li.querySelector(".up-resp");
    resp.hidden = true;
    li.querySelector(".up-opcoes").hidden = false;
    for (const b of li.querySelectorAll("button[data-r]")) b.addEventListener("click", () => {
      if (feitos.has(li)) return;
      const certo = b.dataset.r === li.dataset.certa;
      feitos.set(li, certo);
      for (const o of li.querySelectorAll("button[data-r]")) {
        o.disabled = true;
        if (o.dataset.r === li.dataset.certa) o.classList.add("up-certa");
      }
      b.setAttribute("aria-pressed", "true");
      li.dataset.acertou = certo;
      li.querySelector(".up-veredito").textContent = certo ? "Isso mesmo! " : "Quase! ";
      resp.hidden = false;
      resp.tabIndex = -1;
      resp.focus();
      const n = [...feitos.values()].filter(Boolean).length;
      placar.textContent = feitos.size === itens.length ? `Você acertou ${n} de ${itens.length}.` : `${n} de ${feitos.size} até agora; faltam ${itens.length - feitos.size}.`;
    });
  }
}
