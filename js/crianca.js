(function() {
  "use strict";
  var D = window.CELESTIA_CRIANCA;
  var ok = function(t) {
    return typeof t === "string" && t.length > 0 && t.length <= 1500 && !/[<>"`]/.test(t);
  };
  if (!D || D.versao !== 1 || !Array.isArray(D.textos)) return;
  var mapa = /* @__PURE__ */ Object.create(null);
  D.textos.forEach(function(p) {
    if (Array.isArray(p) && ok(p[0]) && ok(p[1])) mapa[p[0]] = p[1];
  });
  var IGNORAR = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, INPUT: 1, TITLE: 1 };
  var trocados = [], ligado = false, obs = null;
  function trocarNo(n) {
    var pai = n.parentNode;
    if (!pai || IGNORAR[pai.nodeName]) return;
    var t = n.nodeValue, k = t.trim();
    if (!k || !(k in mapa)) return;
    var novo = t.replace(k, mapa[k]);
    n.nodeValue = novo;
    trocados.push([n, t, novo]);
    if (pai.classList && mapa[k].length > 60) pai.classList.add("mc-txt");
  }
  function trocar(raiz) {
    if (raiz.nodeType === 3) {
      trocarNo(raiz);
      return;
    }
    if (raiz.nodeType !== 1 || IGNORAR[raiz.nodeName]) return;
    var w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, null), n, lista = [];
    while (n = w.nextNode()) lista.push(n);
    lista.forEach(trocarNo);
  }
  function pilula(mostrar) {
    var lv = document.querySelector("nav.top .lv"), b = document.getElementById("lvC");
    if (mostrar && lv && !b) {
      b = document.createElement("button");
      b.id = "lvC";
      b.type = "button";
      b.textContent = "Criança";
      b.setAttribute("aria-pressed", "true");
      lv.insertBefore(b, lv.firstChild);
      ["lvB", "lvA"].forEach(function(id) {
        var x = document.getElementById(id);
        if (x) x.setAttribute("aria-pressed", "false");
      });
    } else if (!mostrar && b) b.parentNode.removeChild(b);
  }
  var aviso = null, destino = null, voltar = null;
  function montarAviso() {
    aviso = document.createElement("div");
    aviso.className = "mc-saida";
    aviso.hidden = true;
    var caixa = document.createElement("div");
    caixa.className = "mc-caixa";
    caixa.setAttribute("role", "dialog");
    caixa.setAttribute("aria-modal", "true");
    caixa.setAttribute("aria-labelledby", "mcSaidaT");
    caixa.setAttribute("aria-describedby", "mcSaidaD");
    var h = document.createElement("h2");
    h.id = "mcSaidaT";
    h.textContent = "Você vai sair do Celestia";
    var p = document.createElement("p");
    p.id = "mcSaidaD";
    var acoes = document.createElement("div");
    acoes.className = "mc-acoes";
    var ficar = document.createElement("button");
    ficar.type = "button";
    ficar.className = "btn";
    ficar.id = "mcFicar";
    ficar.textContent = "Ficar aqui";
    var ir = document.createElement("button");
    ir.type = "button";
    ir.className = "btn pri";
    ir.id = "mcIr";
    ir.textContent = "Continuar";
    acoes.appendChild(ficar);
    acoes.appendChild(ir);
    caixa.appendChild(h);
    caixa.appendChild(p);
    caixa.appendChild(acoes);
    aviso.appendChild(caixa);
    document.body.appendChild(aviso);
    ficar.addEventListener("click", fecharAviso);
    ir.addEventListener("click", function() {
      var d = destino;
      fecharAviso(true);
      if (!d) return;
      if (d.novaAba) window.open(d.href, "_blank", "noopener");
      else location.href = d.href;
    });
    aviso.addEventListener("click", function(e) {
      if (e.target === aviso) fecharAviso();
    });
    aviso.addEventListener("keydown", function(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        fecharAviso();
      } else if (e.key === "Tab") {
        e.preventDefault();
        (document.activeElement === ficar ? ir : ficar).focus();
      }
    });
  }
  function abrirAviso(a) {
    if (!aviso) montarAviso();
    destino = { href: a.href, novaAba: a.target === "_blank" };
    voltar = a;
    document.getElementById("mcSaidaD").textContent = "Este link leva para outro site (" + a.hostname + "), que não é do Celestia. Se quiser, chame um adulto para ir junto.";
    aviso.hidden = false;
    document.getElementById("mcFicar").focus();
  }
  function fecharAviso(seguindo) {
    if (!aviso || aviso.hidden) return;
    aviso.hidden = true;
    destino = null;
    if (!seguindo && voltar && voltar.focus) voltar.focus();
  }
  function aoClicar(e) {
    if (!ligado || e.defaultPrevented) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || !/^https?:$/.test(a.protocol) || a.origin === location.origin) return;
    e.preventDefault();
    abrirAviso(a);
  }
  document.addEventListener("click", aoClicar, true);
  document.addEventListener("auxclick", function(e) {
    if (e.button === 1) aoClicar(e);
  }, true);
  function ligar() {
    if (ligado) return;
    ligado = true;
    document.documentElement.classList.add("modo-crianca");
    pilula(true);
    trocar(document.body);
    obs = new MutationObserver(function(ms) {
      ms.forEach(function(m) {
        if (m.type === "characterData") trocarNo(m.target);
        else [].forEach.call(m.addedNodes, trocar);
      });
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  function desligar() {
    if (!ligado) return;
    ligado = false;
    if (obs) obs.disconnect();
    trocados.forEach(function(x) {
      if (x[0].nodeValue === x[2]) x[0].nodeValue = x[1];
    });
    trocados = [];
    [].forEach.call(document.querySelectorAll(".mc-txt"), function(e) {
      e.classList.remove("mc-txt");
    });
    document.documentElement.classList.remove("modo-crianca");
    pilula(false);
    fecharAviso();
  }
  new MutationObserver(function() {
    if (document.body.getAttribute("data-lv") === "c") ligar();
    else desligar();
  }).observe(document.body, { attributes: true, attributeFilter: ["data-lv"] });
  window.CelestiaCrianca = { ligar, desligar };
  if (document.body.getAttribute("data-lv") === "c") ligar();
})();
