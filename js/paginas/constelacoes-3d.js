const soma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vezes = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norma = (a) => vezes(a, 1 / Math.hypot(...a));
export function camera(direcoes, D, graus) {
  const m = norma(direcoes.reduce(soma, [0, 0, 0])), t = graus * Math.PI / 180;
  const leste = norma(cruz([0, 0, 1], m)), cima = cruz(m, leste);
  const pivo = vezes(m, D / 2), raio = D / 2 * (1 + 1.5 * Math.sin(t) ** 2);
  const f = soma(vezes(m, Math.cos(t)), vezes(leste, Math.sin(t)));
  return { olho: soma(pivo, vezes(f, -raio)), f, r: cruz(f, cima), u: cima };
}
export function ver(p, c) {
  const q = soma(p, vezes(c.olho, -1)), z = ponto(q, c.f);
  return z > 1e-9 ? { x: ponto(q, c.r) / z, y: ponto(q, c.u) / z, z } : null;
}
export const alcance = (ds) => Math.max(...ds.filter((d) => d.boa).map((d) => d.al), 0) || 1e3;
import { carregar, cor, distancia, preparar } from "./estrelas.js?v=94bb1f4139";
const $ = (id) => document.getElementById(id), sec = $("constelacoes"), cv = $("cnCena");
if (sec && cv) carregar().then(iniciar, () => {
  $("cnFalha").hidden = false;
  sec.dataset.pronto = "falha";
});
function iniciar(dados) {
  const sel = $("cnEscolha"), giro = $("cnGiro"), nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n });
  const st = { id: "", itens: [], D: 0, alvo: 0 };
  const al = (d) => nf(d, d < 100 ? 1 : 0);
  function montar() {
    st.id = sel.value;
    st.alvo = 0;
    const hips = [...new Set(dados.linhas[st.id].flat())];
    st.itens = hips.map((h) => {
      const s = dados.porHip.get(h), d = distancia(s.plx, s.e);
      return { s, d };
    });
    st.D = alcance(st.itens.map((i) => i.d));
    for (const i of st.itens) i.p = vezes(i.s.p, i.d.boa ? i.d.al : Math.min(i.d.al || st.D, st.D));
    const boas = st.itens.filter((i) => i.d.boa).sort((a2, b) => a2.d.al - b.d.al), nome = sel.selectedOptions[0].textContent;
    const quem = (i) => i.s.nome || `HIP ${i.s.hip}`;
    const a = boas[0], z = boas[boas.length - 1];
    $("cnRes").textContent = boas.length > 1 ? `${nome}: das ${st.itens.length} estrelas do desenho, a mais próxima com distância bem medida é ${quem(a)}, a ${al(a.d.al)} anos-luz; a mais distante é ${quem(z)}, a ${al(z.d.al)} anos-luz: ${nf(z.d.al / a.d.al, 1)} vezes mais longe.` : `${nome}: o Hipparcos não mediu bem a distância destas estrelas.`;
    const cel = (tag, t) => {
      const e = document.createElement(tag);
      e.textContent = t;
      if (tag === "th") e.scope = "row";
      return e;
    };
    $("cnTab").replaceChildren(...[...st.itens].sort((p, q) => p.s.v - q.s.v).map((i) => {
      const tr = document.createElement("tr");
      tr.append(cel("th", quem(i)), cel("td", nf(i.s.v, 1)), cel("td", i.d.boa ? al(i.d.al) : "incerta"), cel("td", i.d.boa ? `${al(i.d.min)} a ${al(i.d.max)}` : "—"));
      tr.dataset.hip = i.s.hip;
      return tr;
    }));
    sec.dataset.constelacao = st.id;
    desenhar();
  }
  let pedido = 0;
  const desenhar = () => {
    if (!pedido) pedido = requestAnimationFrame(() => {
      pedido = 0;
      quadro();
    });
  };
  function quadro() {
    const { g, w, h } = preparar(cv);
    if (!w || !st.itens.length) return;
    const t = +giro.value, dirs = st.itens.map((i) => i.s.p), c = camera(dirs, st.D, t);
    let mx = 1e-6, my = 1e-6;
    for (const i of st.itens) {
      const q = ver(i.p, c);
      if (q) {
        mx = Math.max(mx, Math.abs(q.x));
        my = Math.max(my, Math.abs(q.y));
      }
    }
    const terra = t > 8 ? ver([0, 0, 0], c) : null, peso = Math.min(1, Math.max(0, (t - 8) / 30));
    if (terra) {
      mx = Math.max(mx, Math.abs(terra.x) * peso);
      my = Math.max(my, Math.abs(terra.y) * peso);
    }
    const k = Math.min(w * 0.42 / mx, h * 0.4 / my), P = (p) => {
      const q = ver(p, c);
      return q && { x: w / 2 + q.x * k, y: h / 2 - q.y * k, z: q.z };
    };
    g.fillStyle = "#05060a";
    g.fillRect(0, 0, w, h);
    const o = terra && P([0, 0, 0]), px = new Map(st.itens.map((i) => [i.s.hip, P(i.p)]));
    if (o && peso > 0) {
      g.globalAlpha = peso;
      g.strokeStyle = "rgba(255,210,122,.28)";
      g.lineWidth = 1;
      g.setLineDash([3, 5]);
      g.beginPath();
      for (const q of px.values()) if (q) {
        g.moveTo(o.x, o.y);
        g.lineTo(q.x, q.y);
      }
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = "#ffd27a";
      g.beginPath();
      g.arc(o.x, o.y, 5, 0, 7);
      g.fill();
      g.font = "600 13px Inter, sans-serif";
      g.textAlign = o.x > w - 70 ? "right" : o.x < 70 ? "left" : "center";
      g.fillText("Sol e Terra", o.x, o.y + 22);
      g.globalAlpha = 1;
    }
    g.strokeStyle = "rgba(166,216,255,.55)";
    g.lineWidth = 1.4;
    g.beginPath();
    for (const l of dados.linhas[st.id]) for (let i = 1; i < l.length; i++) {
      const a = px.get(l[i - 1]), b = px.get(l[i]);
      if (a && b) {
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
      }
    }
    g.stroke();
    const usados = [];
    for (const i of [...st.itens].sort((a, b) => a.s.v - b.s.v)) {
      const q = px.get(i.s.hip);
      if (!q) continue;
      const r = Math.max(2, 6.5 - i.s.v * 0.95), corS = `rgb(${cor(i.s.bv)})`;
      if (i.d.boa) {
        g.fillStyle = corS;
        g.globalAlpha = 0.18;
        g.beginPath();
        g.arc(q.x, q.y, r * 2.4, 0, 7);
        g.fill();
        g.globalAlpha = 1;
        g.beginPath();
        g.arc(q.x, q.y, r, 0, 7);
        g.fill();
      } else {
        g.strokeStyle = corS;
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(q.x, q.y, r, 0, 7);
        g.stroke();
      }
      const eu = st.alvo === i.s.hip;
      if (eu) {
        g.strokeStyle = "#ff8f70";
        g.lineWidth = 2;
        g.beginPath();
        g.arc(q.x, q.y, r + 7, 0, 7);
        g.stroke();
      }
      if (i.s.nome || eu) {
        const txt = (i.s.nome || `HIP ${i.s.hip}`) + (i.d.boa ? ` · ${al(i.d.al)} anos-luz` : " · distância incerta");
        g.font = "12px Inter, sans-serif";
        g.textAlign = "center";
        const l = g.measureText(txt).width / 2 + 3, x = Math.min(w - l, Math.max(l, q.x));
        const livre = (y2) => y2 > 12 && y2 < h - 3 && !usados.some((u) => Math.abs(u[0] - x) < u[1] + l && Math.abs(u[2] - y2) < 15) && ![...px].some(([hip, o2]) => o2 && hip !== i.s.hip && Math.abs(o2.x - x) < l + 6 && Math.abs(o2.y - y2 + 4) < 12);
        const y = [q.y + r + 16, q.y - r - 9].find(livre);
        if (y) {
          usados.push([x, l, y]);
          g.lineWidth = 3;
          g.strokeStyle = "rgba(5,6,10,.8)";
          g.strokeText(txt, x, y);
          g.fillStyle = "#dfe6f2";
          g.fillText(txt, x, y);
        }
      }
    }
    st.tela = px;
    $("cnGiroV").textContent = t === 0 ? "da Terra" : `${nf(t)}° para o lado`;
    cv.dataset.giro = t;
  }
  giro.addEventListener("input", desenhar);
  sel.addEventListener("change", montar);
  for (const b of sec.querySelectorAll("button[data-cons]")) b.addEventListener("click", () => {
    sel.value = b.dataset.cons;
    montar();
  });
  $("cnTerra").addEventListener("click", () => ir(0));
  $("cnLado").addEventListener("click", () => ir(90));
  let anim = 0;
  function ir(alvo) {
    cancelAnimationFrame(anim);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      giro.value = alvo;
      desenhar();
      return;
    }
    const de = +giro.value, t0 = performance.now(), dur = 22 * Math.abs(alvo - de) + 1;
    const passo = (t) => {
      const x = Math.min(1, (t - t0) / dur), e = x * x * (3 - 2 * x);
      giro.value = de + (alvo - de) * e;
      desenhar();
      if (x < 1) anim = requestAnimationFrame(passo);
    };
    anim = requestAnimationFrame(passo);
  }
  let arr = null;
  cv.addEventListener("pointerdown", (e) => {
    cancelAnimationFrame(anim);
    cv.setPointerCapture(e.pointerId);
    arr = { x: e.clientX, v: +giro.value, mexeu: false };
  });
  cv.addEventListener("pointermove", (e) => {
    if (!arr) return;
    const dx = e.clientX - arr.x;
    if (Math.abs(dx) > 5) arr.mexeu = true;
    if (arr.mexeu) {
      giro.value = Math.min(90, Math.max(0, arr.v + dx / cv.clientWidth * 120));
      desenhar();
    }
  });
  cv.addEventListener("pointerup", (e) => {
    if (arr && !arr.mexeu && st.tela) {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const p = [...st.tela].filter(([, q]) => q).map(([hip, q]) => [hip, Math.hypot(q.x - x, q.y - y)]).filter((q) => q[1] < 26).sort((a, b) => a[1] - b[1])[0];
      st.alvo = p ? p[0] : 0;
      for (const tr of $("cnTab").children) tr.classList.toggle("es-eu", +tr.dataset.hip === st.alvo);
      desenhar();
    }
    arr = null;
  });
  cv.addEventListener("pointercancel", () => {
    arr = null;
  });
  cv.addEventListener("keydown", (e) => {
    const v = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key];
    if (v) giro.value = +giro.value + v;
    else if (e.key === "Home") giro.value = 0;
    else if (e.key === "End") giro.value = 90;
    else return;
    e.preventDefault();
    cancelAnimationFrame(anim);
    desenhar();
  });
  new ResizeObserver(desenhar).observe(cv);
  sec.dataset.pronto = "sim";
  montar();
}
