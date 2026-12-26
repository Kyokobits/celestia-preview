export const BV = [-0.4, 2], MV = [-9, 12];
export const noGrafico = (bv, mv) => ({ x: (bv - BV[0]) / (BV[1] - BV[0]), y: (mv - MV[0]) / (MV[1] - MV[0]) });
export const SOL_MV = 4.83;
export const vezesSol = (mv) => 10 ** ((SOL_MV - mv) / 2.5);
import { absoluta, carregar, cor, distancia, preparar, temperatura } from "./estrelas.js?v=94bb1f4139";
const $ = (id) => document.getElementById(id), sec = $("diagrama"), cv = $("hrCena");
if (sec && cv) carregar().then(iniciar, () => {
  $("hrFalha").hidden = false;
  sec.dataset.pronto = "falha";
});
function iniciar(dados) {
  const nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n });
  const E = dados.estrelas.map((s) => ({ s, d: distancia(s.plx, s.e) })).filter((o) => o.d.boa && o.s.bv !== null).map((o) => ({ ...o, mv: absoluta(o.s.v, o.s.plx) }));
  const st = { alvo: null };
  const mostra = () => {
    const m = +document.querySelector('input[name="hrPerto"]:checked').value;
    return m ? E.filter((o) => o.d.al <= m) : E;
  };
  const M = { l: 52, r: 14, t: 34, b: 44 };
  let pedido = 0, tela = [];
  const desenhar = () => {
    if (!pedido) pedido = requestAnimationFrame(() => {
      pedido = 0;
      quadro();
    });
  };
  function quadro() {
    const { g, w, h } = preparar(cv);
    if (!w) return;
    const W = w - M.l - M.r, H = h - M.t - M.b, P = (bv, mv) => {
      const q = noGrafico(bv, mv);
      return { x: M.l + q.x * W, y: M.t + q.y * H };
    };
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#05060a";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(166,216,255,.13)";
    g.lineWidth = 1;
    g.fillStyle = "#9aa3b5";
    g.font = "12px Inter, sans-serif";
    for (let mv = -5; mv <= 10; mv += 5) {
      const y = P(0, mv).y;
      g.beginPath();
      g.moveTo(M.l, y);
      g.lineTo(w - M.r, y);
      g.stroke();
      g.textAlign = "right";
      g.fillText(nf(mv).replace("-", "−"), M.l - 8, y + 4);
    }
    for (const bv of [0, 0.5, 1, 1.5]) {
      const x = P(bv, 0).x;
      g.beginPath();
      g.moveTo(x, M.t);
      g.lineTo(x, h - M.b);
      g.stroke();
      g.textAlign = "center";
      g.fillText(`${nf(Math.round(temperatura(bv) / 100) * 100)} K`, x, h - M.b + 18);
    }
    g.textAlign = "left";
    g.fillText("↑ mais brilhante de verdade", M.l, 18);
    g.textAlign = "center";
    g.fillText("← mais quente (azulada) · mais fria (alaranjada) →", M.l + W / 2, h - 8);
    const L = mostra();
    tela = [];
    for (const o of L) {
      const q = P(o.s.bv, o.mv);
      if (q.x < M.l || q.x > w - M.r || q.y < M.t || q.y > h - M.b) continue;
      g.globalAlpha = L.length > 1e3 ? 0.55 : 0.9;
      g.fillStyle = `rgb(${cor(o.s.bv)})`;
      g.beginPath();
      g.arc(q.x, q.y, L.length > 1e3 ? 1.3 : 2.6, 0, 7);
      g.fill();
      tela.push({ o, x: q.x, y: q.y });
    }
    g.globalAlpha = 1;
    if ($("hrRegioes").checked) {
      g.font = `italic ${w < 520 ? 16 : 20}px "Instrument Serif", serif`;
      g.fillStyle = "#a6d8ff";
      g.strokeStyle = "rgba(5,6,10,.85)";
      g.lineWidth = 4;
      for (const [t, bv, mv, al] of [["supergigantes", 0.75, -7.3, "center"], ["gigantes", 1.62, -1.6, "center"], ["sequência principal", 0.42, 6.2, "center"], ["anãs brancas (nenhuma a olho nu)", -0.3, 10.9, "left"]]) {
        const q = P(bv, mv);
        g.textAlign = al;
        g.strokeText(t, q.x, q.y);
        g.fillText(t, q.x, q.y);
      }
    }
    const marcar = (q, t, c, r = 6) => {
      g.strokeStyle = c;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(q.x, q.y, r, 0, 7);
      g.stroke();
      g.font = "600 13px Inter, sans-serif";
      const dir = q.x > w - 110;
      g.textAlign = dir ? "right" : "left";
      g.lineWidth = 3;
      g.strokeStyle = "rgba(5,6,10,.85)";
      g.strokeText(t, q.x + (dir ? -12 : 12), q.y + 4);
      g.fillStyle = c;
      g.fillText(t, q.x + (dir ? -12 : 12), q.y + 4);
    };
    marcar(P(+cv.dataset.solBv, SOL_MV), "Sol", "#ffd27a");
    if (st.alvo) marcar(P(st.alvo.s.bv, st.alvo.mv), st.alvo.s.nome || `HIP ${st.alvo.s.hip}`, "#ff8f70", 8);
    sec.dataset.total = L.length;
    $("hrConta").textContent = `${nf(L.length)} estrelas no gráfico. ${nf(L.filter((o) => o.mv < SOL_MV).length / L.length * 100)}% delas brilham mais que o Sol.`;
  }
  function escolher(o) {
    st.alvo = o;
    const b = vezesSol(o.mv), x = $("hrInfo");
    x.querySelector("strong").textContent = o.s.nome || `Estrela HIP ${o.s.hip}`;
    x.querySelector("span").textContent = `A ${nf(o.d.al, o.d.al < 100 ? 1 : 0)} anos-luz. Superfície a cerca de ${nf(Math.round(temperatura(o.s.bv) / 100) * 100)} K. Na luz visível, brilha ${b >= 1 ? `como ${nf(b, b < 10 ? 1 : 0)} ${b < 1.95 ? "Sol" : "sóis"}` : `${nf(1 / b, 1)} vezes menos que o Sol`}.`;
    x.dataset.hip = o.s.hip;
    desenhar();
  }
  for (const b of sec.querySelectorAll("button[data-hip]")) {
    const o = E.find((e) => e.s.hip === +b.dataset.hip);
    if (!o) {
      b.hidden = true;
      continue;
    }
    b.addEventListener("click", () => {
      if (!mostra().includes(o)) document.querySelector('input[name="hrPerto"][value="0"]').checked = true;
      escolher(o);
    });
  }
  cv.addEventListener("click", (e) => {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const p = tela.map((t) => ({ t, d: Math.hypot(t.x - x, t.y - y) })).filter((q) => q.d < 18).sort((a, b) => a.d - b.d)[0];
    if (p) escolher(p.t.o);
  });
  for (const r of document.querySelectorAll('input[name="hrPerto"]')) r.addEventListener("change", desenhar);
  $("hrRegioes").addEventListener("change", desenhar);
  new ResizeObserver(desenhar).observe(cv);
  sec.dataset.pronto = "sim";
  desenhar();
}
