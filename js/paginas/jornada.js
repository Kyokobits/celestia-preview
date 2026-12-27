import { comJornada } from "./jornada-comum.js?v=4fa9ac636a";
const $ = (id) => document.getElementById(id), todos = (s) => [...document.querySelectorAll(s)];
const el = (t, x) => {
  const e = document.createElement(t);
  if (x) e.textContent = x;
  return e;
};
comJornada((J) => {
  const D = J.dados, pre = document.getElementById("nvBuscador").dataset.raiz;
  const url = (p, s) => (p === "inicio" ? pre || "./" : pre + D.paginas[p].u) + (s ? "#" + s : "");
  J.aoMudar((e, ativa) => {
    $("joConvite").hidden = ativa;
    $("joLigar").hidden = ativa;
    $("joAcoes").hidden = !ativa;
    $("joTrazer").hidden = false;
    $("joAvisos").checked = e.avisos;
    const ganhas = J.conquistadas();
    const tit = $("t-convite");
    tit.textContent = ativa ? "Sua Jornada " : "Quer guardar ";
    tit.append(el("em", ativa ? "está ligada" : "as suas descobertas?"));
    $("joEstado").textContent = ativa ? `Neste aparelho: ${ganhas.length} de ${D.medalhas.length} medalhas, ${e.exploradas.length} ${e.exploradas.length === 1 ? "página explorada" : "páginas exploradas"} e ${e.certas.length} ${e.certas.length === 1 ? "pergunta certa" : "perguntas certas"}.` : "";
    const c = $("joParada");
    c.textContent = "";
    if (ativa && e.ultima) {
      const a = el("a", `Voltar para: ${e.ultima.p === "inicio" ? "Página inicial" : D.paginas[e.ultima.p].n}`);
      a.className = "btn pri";
      a.href = url(e.ultima.p, e.ultima.s);
      c.append(a);
    } else c.textContent = ativa ? "Visite uma página do Celestia, e ela aparece aqui quando você voltar." : "Com a Jornada ligada, o último lugar que você visitou aparece aqui.";
    for (const m of D.medalhas) {
      const li = document.querySelector(`[data-medalha="${m.id}"]`), [n, de] = J.progresso(m), tem = n >= de;
      li.classList.toggle("jo-tem", tem);
      li.querySelector(".jo-med-st").textContent = tem ? "Conquistada ✓" : `${n} de ${de}`;
    }
    for (const li of todos(".jo-area")) {
      const ps = [...li.querySelectorAll("[data-pagina]")];
      let n = 0;
      for (const p of ps) {
        const s = e.exploradas.includes(p.dataset.pagina);
        if (s) n++;
        p.querySelector(".jo-ok").hidden = !s;
      }
      li.querySelector(".jo-conta").textContent = `${n} de ${ps.length} páginas exploradas`;
    }
    const f = $("joFavs");
    f.textContent = "";
    $("joFavVazio").hidden = e.favoritos.length > 0;
    for (const id of e.favoritos) {
      const li = el("li"), a = el("a", D.paginas[id].n), b = el("button", "Tirar");
      a.href = url(id, "");
      b.type = "button";
      b.className = "btn";
      b.setAttribute("aria-label", `Tirar dos favoritos: ${D.paginas[id].n}`);
      b.addEventListener("click", () => {
        J.mudar((x) => {
          x.favoritos = x.favoritos.filter((y) => y !== id);
        });
        $("t-fav").tabIndex = -1;
        $("t-fav").focus();
      });
      li.append(a, b);
      f.append(li);
    }
    for (const x of todos("[data-ceu]")) {
      x.disabled = !ativa;
      x.checked = e.ceu.includes(x.dataset.ceu);
    }
  });
  $("joLigar").addEventListener("click", () => {
    if (!J.ligar()) $("joEstado").textContent = "O navegador não deixou guardar. Se a janela é anônima ou o armazenamento está bloqueado, a Jornada não funciona aqui.";
    else {
      $("t-convite").tabIndex = -1;
      $("t-convite").focus();
    }
  });
  for (const x of todos("[data-ceu]")) x.addEventListener("change", () => J.mudar((e) => {
    e.ceu = e.ceu.filter((i) => i !== x.dataset.ceu);
    if (x.checked) e.ceu.push(x.dataset.ceu);
  }));
  $("joAvisos").addEventListener("change", () => J.mudar((e) => {
    e.avisos = $("joAvisos").checked;
  }));
  const res = (t) => {
    $("joDadosRes").textContent = t;
  };
  $("joBaixar").addEventListener("click", () => {
    const u = URL.createObjectURL(new Blob([J.texto()], { type: "application/json" })), a = el("a");
    a.href = u;
    a.download = "minha-jornada-celestia.json";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 1e4);
    res("Arquivo baixado: minha-jornada-celestia.json.");
  });
  $("joApagar").addEventListener("click", () => {
    $("joCerteza").hidden = false;
    $("joNao").focus();
  });
  $("joNao").addEventListener("click", () => {
    $("joCerteza").hidden = true;
    $("joApagar").focus();
  });
  $("joSim").addEventListener("click", () => {
    J.apagar();
    $("joCerteza").hidden = true;
    res("Tudo apagado. A Jornada está desligada neste aparelho.");
    $("joDadosRes").tabIndex = -1;
    $("joDadosRes").focus();
  });
  $("joArquivo").addEventListener("change", async () => {
    const f = $("joArquivo").files[0];
    if (!f) return;
    const ok = f.size <= 6e4 && J.carregar(await f.text());
    $("joArquivo").value = "";
    res(ok ? "Progresso carregado neste aparelho." : "Este arquivo não é um progresso do Celestia. Nada foi mudado.");
  });
});
