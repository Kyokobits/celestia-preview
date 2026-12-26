const sec = document.getElementById("luz");
if (sec) {
  let tempo2 = function(s) {
    if (s < 3599.5) {
      const r = Math.round(s), m = Math.floor(r / 60);
      return `${m} min ${r - 60 * m} s`;
    }
    if (s < 86370) {
      const r = Math.round(s / 60), h = Math.floor(r / 60);
      return `${h} h ${r - 60 * h} min`;
    }
    const d = s / 86400;
    return d < 365.25 ? `${n(d, d < 100 ? 1 : 0)} dias` : `${n(d / 365.25, 2)} anos`;
  }, km2 = function(v) {
    if (v >= 1e12) return `${n(v / 1e12, 1)} trilhões de km`;
    if (v >= 1e9) return `${n(v / 1e9, 1)} bilhões de km`;
    return `${n(v / 1e6, 0)} milhões de km`;
  }, mostrar2 = function() {
    const s = seg(+faixa.value), d = s / S_UA;
    frente.setAttribute("width", Math.max(0, x(d) - X0).toFixed(1));
    faixa.setAttribute("aria-valuetext", tempo2(s));
    agora.textContent = `Depois de ${tempo2(s)}, a luz do Sol está a ${n(d, d < 10 ? 2 : d < 100 ? 1 : 0)} UA (${km2(d * KM_UA)}).`;
    for (const li of marcos) {
      li.classList.toggle("oz-ok", d >= +li.dataset.min);
      li.classList.toggle("oz-todo", d >= +li.dataset.max);
    }
  }, quadro2 = function(t) {
    if (ultimo) faixa.value = Math.min(1e3, +faixa.value + (t - ultimo) / 20);
    ultimo = t;
    mostrar2();
    if (+faixa.value >= 1e3) {
      parar();
      return;
    }
    anim = requestAnimationFrame(quadro2);
  };
  var tempo = tempo2, km = km2, mostrar = mostrar2, quadro = quadro2;
  const $ = (id) => document.getElementById(id);
  const S_UA = +sec.dataset.sUa, KM_UA = 1495978707e-1, NS = "http://www.w3.org/2000/svg";
  const D0 = 0.5, D1 = 2e5, X0 = 20, LARG = 600, T0 = 60, T1 = 2 * 365.25 * 86400;
  const x = (d) => X0 + (Math.log10(Math.max(d, D0)) - Math.log10(D0)) / (Math.log10(D1) - Math.log10(D0)) * LARG;
  const n = (v, c = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
  const svgEl = (tag, at, txt) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(at)) e.setAttribute(k, v);
    if (txt) e.textContent = txt;
    return e;
  };
  const g = $("ozMarcas"), marcos = [...document.querySelectorAll("#ozMarcos li[data-id]")];
  g.append(svgEl("line", { class: "oz-eixo", x1: X0, y1: 45, x2: X0 + LARG, y2: 45 }), svgEl("circle", { class: "ob-sol", cx: X0, cy: 45, r: 5 }));
  for (let p = 0; p <= 5; p++) {
    const X = x(Math.pow(10, p));
    g.append(svgEl("line", { class: "oz-tic", x1: X, y1: 62, x2: X, y2: 68 }), svgEl("text", { class: "oz-num", x: X, y: 80 }, `${n(Math.pow(10, p))} UA`));
  }
  marcos.forEach((li, i) => {
    const mi = +li.dataset.min, ma = +li.dataset.max, cima = i % 2 === 0;
    g.append(mi === ma ? svgEl("circle", { class: "oz-ponto", cx: x(mi), cy: 45, r: 3.5 }) : svgEl("rect", { class: "oz-faixa", x: x(mi), y: 38, width: x(ma) - x(mi), height: 14, rx: 3 }));
    g.append(svgEl("text", { class: "oz-rot", x: (x(mi) + x(ma)) / 2, y: cima ? 22 : 104 }, li.dataset.curto));
    li.querySelector("[data-luz]").textContent = mi === ma ? `A luz leva ${tempo2(mi * S_UA)}.` : `A luz leva de ${tempo2(mi * S_UA)} a ${tempo2(ma * S_UA)}.`;
  });
  const faixa = $("ozTempo"), frente = $("ozFrente"), agora = $("ozAgora"), bt = $("ozSoltar");
  const seg = (v) => Math.pow(10, Math.log10(T0) + v / 1e3 * (Math.log10(T1) - Math.log10(T0)));
  let anim = 0, ultimo = 0;
  const parar = () => {
    cancelAnimationFrame(anim);
    anim = 0;
    bt.textContent = "Soltar a luz";
  };
  bt.addEventListener("click", () => {
    if (anim) {
      parar();
      return;
    }
    if (+faixa.value >= 1e3) faixa.value = 0;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      faixa.value = 1e3;
      mostrar2();
      return;
    }
    ultimo = 0;
    bt.textContent = "Pausar";
    anim = requestAnimationFrame(quadro2);
  });
  faixa.addEventListener("input", () => {
    if (anim) parar();
    mostrar2();
  });
  mostrar2();
}
