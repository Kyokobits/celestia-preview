export function semAcento(s) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}
export function combina(item, busca) {
  const palavras = semAcento(item).split(/[^a-z0-9*]+/).filter(Boolean);
  return semAcento(busca).split(/\s+/).filter(Boolean).every((b) => palavras.some((p) => p.startsWith(b)));
}
if (typeof document !== "undefined") {
  const caixa = document.querySelector("[data-procura]");
  if (caixa) {
    const campo = document.getElementById("apQ"), conta = document.getElementById("apConta");
    const itens = [...document.querySelectorAll("[data-item]")], grupos = [...document.querySelectorAll("[data-grupo]")];
    const filtrar = () => {
      const q = campo.value.trim();
      let n = 0;
      for (const i of itens) {
        const ok = combina(i.dataset.item, q);
        i.hidden = !ok;
        if (ok) n++;
      }
      for (const g of grupos) g.hidden = !g.querySelector("[data-item]:not([hidden])");
      conta.textContent = !q ? "" : n ? `${n} de ${itens.length} ${caixa.dataset.nome}` : "Nada encontrado. Tente só o começo da palavra.";
    };
    campo.addEventListener("input", filtrar);
    campo.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && campo.value) {
        e.preventDefault();
        campo.value = "";
        filtrar();
      }
    });
    addEventListener("hashchange", () => {
      const a = document.getElementById(location.hash.slice(1));
      if (a && a.closest("[hidden]")) {
        campo.value = "";
        filtrar();
        a.scrollIntoView();
      }
    });
    caixa.hidden = false;
    if (campo.value) filtrar();
  }
  const abrir = () => {
    const a = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (a && a.matches(".ap-roteiro")) {
      a.querySelector("details").open = true;
      a.scrollIntoView();
    }
  };
  for (const b of document.querySelectorAll(".ap-imprimir")) {
    b.hidden = false;
    b.addEventListener("click", () => {
      const a = b.closest(".ap-roteiro");
      a.setAttribute("data-imprimir", "");
      document.body.classList.add("ap-um");
      print();
    });
  }
  addEventListener("afterprint", () => {
    document.body.classList.remove("ap-um");
    for (const a of document.querySelectorAll("[data-imprimir]")) a.removeAttribute("data-imprimir");
  });
  addEventListener("hashchange", abrir);
  abrir();
}
