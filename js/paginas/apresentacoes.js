export function acao(tecla, noBotao) {
  if (["ArrowRight", "ArrowDown", "PageDown"].includes(tecla) || tecla === " " && !noBotao) return 1;
  if (["ArrowLeft", "ArrowUp", "PageUp"].includes(tecla)) return -1;
  return { Home: "inicio", End: "fim", f: "cheia", F: "cheia" }[tecla] || null;
}
export function anda(pos, a, n) {
  return a === "inicio" ? 0 : a === "fim" ? n - 1 : Math.min(n - 1, Math.max(0, pos + a));
}
if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id), palco = $("apPalco"), raiz = document.documentElement;
  if (palco && palco.showModal) {
    let quadros = [], pos = 0, origem = null;
    const fundo = document.createElement("img");
    fundo.id = "apFundo";
    fundo.className = "ap-fundo";
    fundo.alt = "";
    const mostrar = (p) => {
      pos = p;
      const q = quadros[pos], c = q.querySelector(".ap-qt").cloneNode(true), t = c.querySelector("h4"), h = document.createElement("h2");
      h.textContent = t.textContent;
      h.tabIndex = -1;
      t.replaceWith(h);
      $("apMeio").replaceChildren(c);
      $("apMeio").scrollTop = 0;
      if (fundo.getAttribute("src") !== q.dataset.foto) fundo.src = q.dataset.foto;
      if (!fundo.isConnected) palco.prepend(fundo);
      palco.classList.toggle("ap-pergunta", q.matches(".ap-qp"));
      $("apPos").textContent = `${pos + 1} de ${quadros.length}`;
      $("apAntes").setAttribute("aria-disabled", String(pos === 0));
      $("apDepois").setAttribute("aria-disabled", String(pos === quadros.length - 1));
      const prox = quadros[pos + 1];
      if (prox) new Image().src = prox.dataset.foto;
      h.focus({ preventScroll: true });
    };
    const ir = (a) => {
      const p = anda(pos, a, quadros.length);
      if (p !== pos) mostrar(p);
    };
    const cheia = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else raiz.requestFullscreen().catch(() => {
      });
    };
    for (const b of document.querySelectorAll("[data-apresentar]")) {
      b.hidden = false;
      b.addEventListener("click", () => {
        origem = b;
        quadros = [...b.closest(".ap-deck").querySelectorAll(".ap-q")];
        palco.showModal();
        mostrar(0);
      });
    }
    $("apAntes").addEventListener("click", () => ir(-1));
    $("apDepois").addEventListener("click", () => ir(1));
    $("apSair").addEventListener("click", () => palco.close());
    if (raiz.requestFullscreen) {
      $("apCheia").hidden = false;
      $("apCheia").addEventListener("click", cheia);
      document.addEventListener("fullscreenchange", () => {
        $("apCheia").textContent = document.fullscreenElement ? "Sair da tela cheia" : "Tela cheia";
      });
    }
    palco.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const a = acao(e.key, !!e.target.closest("button,summary"));
      if (a === null) return;
      e.preventDefault();
      if (a === "cheia") {
        if (raiz.requestFullscreen) cheia();
      } else ir(a);
    });
    palco.addEventListener("close", () => {
      if (document.fullscreenElement) document.exitFullscreen();
      $("apMeio").replaceChildren();
      fundo.remove();
      if (origem) origem.focus();
    });
  }
}
