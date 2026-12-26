export const A_KPC = 3, V_MAX = 200, V_INF = 220, RC_KPC = 5, R_MAX = 30;
export function vVisivel(r) {
  return r > 0 ? Math.sqrt(4 * A_KPC * V_MAX * V_MAX * r / (r + A_KPC) ** 2) : 0;
}
export function vHalo(r, f = 1) {
  return r > 0 ? Math.sqrt(f * V_INF * V_INF * (1 - RC_KPC / r * Math.atan(r / RC_KPC))) : 0;
}
export function vTotal(r, f = 1) {
  return Math.hypot(vVisivel(r), vHalo(r, f));
}
const $ = (id) => document.getElementById(id);
const sec = $("rotacao");
if (sec) {
  let desenhar = function() {
    const f = +inH.value / 100;
    $("upCVis").setAttribute("d", curva(vVisivel));
    $("upCHalo").setAttribute("d", curva((r) => vHalo(r, f)));
    $("upCTot").setAttribute("d", curva((r) => vTotal(r, f)));
    $("upHaloV").textContent = `${inH.value}%`;
    inH.setAttribute("aria-valuetext", `${inH.value}%`);
    const v10 = vTotal(10, f), v30 = vTotal(R_MAX, f);
    const msg = `Halo de ${inH.value}%: a 10 mil parsecs do centro, ${Math.round(v10)} km/s; a 30 mil, ${Math.round(v30)} km/s (${v30 < v10 * 0.85 ? "a velocidade cai com a distância" : "a curva fica quase plana"}).`;
    $("upRes").textContent = msg;
    $("upCurvaD").textContent = msg;
    sec.dataset.v30 = String(Math.round(v30));
  };
  const ns = "http://www.w3.org/2000/svg";
  const X = (r) => 50 + r / R_MAX * 570, Y = (v) => 270 - v / 300 * 260;
  const curva = (fn) => {
    let d = "";
    for (let i = 0; i <= 120; i++) {
      const r = i / 120 * R_MAX;
      d += (i ? "L" : "M") + X(r).toFixed(1) + " " + Y(fn(r)).toFixed(1);
    }
    return d;
  };
  const g = [];
  for (const v of [0, 100, 200, 300]) {
    const l = document.createElementNS(ns, "line"), t = document.createElementNS(ns, "text");
    l.setAttribute("class", "up-g");
    l.setAttribute("x1", 50);
    l.setAttribute("x2", 620);
    l.setAttribute("y1", Y(v));
    l.setAttribute("y2", Y(v));
    t.setAttribute("class", "up-t");
    t.setAttribute("x", 44);
    t.setAttribute("y", Y(v) + 4);
    t.setAttribute("text-anchor", "end");
    t.textContent = v;
    g.push(l, t);
  }
  for (const r of [0, 5, 10, 15, 20, 25, 30]) {
    const t = document.createElementNS(ns, "text");
    t.setAttribute("class", "up-t");
    t.setAttribute("x", X(r));
    t.setAttribute("y", 290);
    t.setAttribute("text-anchor", "middle");
    t.textContent = r;
    g.push(t);
  }
  const tx = (x, y, s, a) => {
    const t = document.createElementNS(ns, "text");
    t.setAttribute("class", "up-t");
    t.setAttribute("x", x);
    t.setAttribute("y", y);
    if (a) t.setAttribute("text-anchor", a);
    t.textContent = s;
    return t;
  };
  g.push(tx(335, 314, "distância ao centro (mil parsecs)", "middle"), tx(56, 26, "km/s"));
  $("upGrade").replaceChildren(...g);
  const inH = $("upHalo");
  inH.addEventListener("input", desenhar);
  desenhar();
}
