export const G = 66743e-15;
export const GM_SOL = 13271244004127942e4;
export const M_SOL = GM_SOL / G;
export const UA = 149597870700;
export const M_TERRA = 597217e19, M_JUPITER = 1898125e21;
export function bamboleio(m, aUA) {
  return m / (M_SOL + m) * Math.sqrt(G * (M_SOL + m) / (aUA * UA));
}
export function periodo(m, aUA) {
  return 2 * Math.PI * Math.sqrt((aUA * UA) ** 3 / (G * (M_SOL + m))) / (365.25 * 86400);
}
export function largura(n, max, escala) {
  if (escala === "log") return n <= 1 ? 2 : Math.max(2, Math.log10(n) / Math.log10(max) * 100);
  return Math.max(0.6, n / max * 100);
}
const $ = (id) => document.getElementById(id);
const nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n, minimumFractionDigits: 0 });
const lista = $("exoLista");
if (lista) {
  let escala = function() {
    const esc = document.querySelector('input[name="exoEscala"]:checked').value;
    for (const li of itens) li.querySelector(".exo-barra i").style.width = `${largura(+li.dataset.contagem, max, esc).toFixed(1)}%`;
    lista.dataset.escala = esc;
  };
  const itens = [...lista.querySelectorAll("li[data-metodo]")], total = +$("exoTotal").dataset.total;
  const max = Math.max(...itens.map((li) => +li.dataset.contagem));
  for (const li of itens) li.querySelector("button").addEventListener("click", () => {
    for (const o of itens) {
      const sel = o === li;
      o.querySelector("button").setAttribute("aria-pressed", String(sel));
      o.querySelector(".exo-desc").hidden = !sel;
    }
    const n = +li.dataset.contagem, pct = n / total * 100;
    $("exoRes").textContent = `${li.querySelector(".exo-nome").textContent}: ${nf(n)} planetas, ${pct >= 1 ? nf(pct, 1) : nf(pct, 2)}% do total. ${li.querySelector(".exo-desc").textContent}`;
  });
  for (const r of document.querySelectorAll('input[name="exoEscala"]')) r.addEventListener("change", escala);
  escala();
}
const sec = $("bamboleio");
if (sec) {
  let desenhar = function() {
    const m = massa(), a = dist(), K = bamboleio(m, a), P = periodo(m, a);
    $("exoMassaV").textContent = txM(m);
    inM.setAttribute("aria-valuetext", txM(m));
    $("exoDistV").textContent = txA(a);
    inA.setAttribute("aria-valuetext", txA(a));
    const p10 = 10 ** Math.floor(Math.log10(K)), topo = [1, 2, 5, 10].map((x) => x * p10).find((x) => x >= K);
    const Y = (v) => 120 - v / topo * 100;
    let d = "";
    for (let i = 0; i <= 160; i++) {
      const x = 50 + i / 160 * 570, v = K * Math.sin(i / 160 * 4 * Math.PI);
      d += (i ? "L" : "M") + x.toFixed(1) + " " + Y(v).toFixed(1);
    }
    $("exoOnda").setAttribute("d", d);
    const g = [];
    for (const v of [topo, 0, -topo]) {
      const t = document.createElementNS(ns, "text");
      t.setAttribute("class", "up-t");
      t.setAttribute("x", 58);
      t.setAttribute("y", v > 0 ? Y(v) + 16 : v < 0 ? Y(v) - 6 : Y(v) - 6);
      t.textContent = v === 0 ? "0" : (v > 0 ? "+" : "−") + txV(Math.abs(v)) + (v > 0 ? " (afastando)" : " (aproximando)");
      g.push(t);
    }
    for (const [i, rot] of [[0, "0"], [0.5, "1 volta"], [1, "2 voltas"]]) {
      const t = document.createElementNS(ns, "text");
      t.setAttribute("class", "up-t");
      t.setAttribute("x", 50 + i * 570);
      t.setAttribute("y", 250);
      t.setAttribute("text-anchor", i === 0 ? "start" : i === 1 ? "end" : "middle");
      t.textContent = rot;
      g.push(t);
    }
    $("exoGrade").replaceChildren(...g);
    const msg = `Planeta de ${txM(m)} a ${txA(a)}: a estrela balança a ${txV(K)}, ida e volta a cada ${txP(P)}.`;
    $("exoVr").textContent = msg;
    $("exoCurvaD").textContent = msg;
    sec.dataset.k = K.toPrecision(4);
    sec.dataset.periodo = P.toPrecision(4);
  };
  const ns = "http://www.w3.org/2000/svg", inM = $("exoMassa"), inA = $("exoDist");
  let fixo = { m: M_JUPITER, a: 5.2 };
  const massa = () => fixo ? fixo.m : 10 ** +inM.value * M_TERRA, dist = () => fixo ? fixo.a : 10 ** +inA.value;
  const txM = (m) => {
    const t = m / M_TERRA;
    return t >= 100 ? `${nf(m / M_JUPITER, 2)} Júpiter${m / M_JUPITER >= 2 ? "s" : ""}` : `${nf(t, t < 1 ? 2 : 1)} Terra${t >= 2 ? "s" : ""}`;
  };
  const txA = (a) => `${nf(a, a < 0.1 ? 3 : 2)} UA`;
  const txP = (p) => p < 1 / 12 ? `${nf(p * 365.25, 1)} dias` : p < 0.995 ? `${nf(p * 12, 1)} meses` : `${nf(p, 1)} ano${p >= 1.95 ? "s" : ""}`;
  const txV = (v) => v < 1 ? `${nf(v * 100, 1)} cm/s` : `${nf(v, v < 10 ? 2 : v < 100 ? 1 : 0)} m/s`;
  for (const b of sec.querySelectorAll("button[data-massa]")) b.addEventListener("click", () => {
    fixo = { m: b.dataset.massa === "jupiter" ? M_JUPITER : M_TERRA, a: +b.dataset.dist };
    inM.value = String(Math.log10(fixo.m / M_TERRA));
    inA.value = String(Math.log10(fixo.a));
    desenhar();
  });
  inM.addEventListener("input", () => {
    fixo = null;
    desenhar();
  });
  inA.addEventListener("input", () => {
    fixo = null;
    desenhar();
  });
  desenhar();
}
