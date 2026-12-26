export const SEG_POR_UA = 499.004783836;
export const INICIO = Date.UTC(2004, 5, 30);
export const FIM = Date.UTC(2017, 8, 15);
export const DIAS = Math.round((FIM - INICIO) / 864e5);
export function minutosLuz(ua) {
  return ua * SEG_POR_UA / 60;
}
export function distanciaUA(E2, d) {
  const s = E2.heliocentrica("saturno", d), t = E2.heliocentrica("terra", d);
  return Math.hypot(s.x - t.x, s.y - t.y, s.z - t.z);
}
const $ = (id) => document.getElementById(id);
const sec = $("sinal");
const E = window.CelestiaEfemerides;
if (sec && !E) $("casRes").textContent = "O motor de cálculo não carregou; a viagem, as luas e o Grande Final continuam abaixo.";
if (sec && E) {
  let calcular = function() {
    const n = +$("casDia").value, d = dia(n), ua = distanciaUA(E, d), m = minutosLuz(ua);
    const h = Math.floor(2 * m / 60), mm = Math.round(2 * m - h * 60);
    $("casDiaV").value = rot(d);
    $("casDia").setAttribute("aria-valuetext", rot(d));
    $("casPonto").setAttribute("cx", X(n).toFixed(1));
    $("casPonto").setAttribute("cy", Y(m).toFixed(1));
    $("casRes").textContent = `Em ${rot(d)}, Saturno estava a ${nf(ua, 2)} UA da Terra. O sinal levava ${nf(m, 1)} minutos para chegar; uma pergunta e a resposta, ${h} h ${String(mm).padStart(2, "0")} min.`;
    sec.dataset.minutos = m.toFixed(3);
    sec.dataset.data = d.toISOString().slice(0, 10);
  };
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n, minimumFractionDigits: n });
  const dia = (n) => new Date(INICIO + n * 864e5);
  const rot = (d) => `${d.getUTCDate()} ${MESES[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  const pts = [];
  const ns15 = [];
  for (let n = 0; n < DIAS; n += 15) ns15.push(n);
  ns15.push(DIAS);
  for (const n of ns15) pts.push([n, minutosLuz(distanciaUA(E, dia(n)))]);
  const MIN = 60, MAX = 95, X = (n) => 50 + n / DIAS * 570, Y = (m) => 200 - (m - MIN) / (MAX - MIN) * 190;
  $("casLinha").setAttribute("d", pts.map(([n, m], i) => `${i ? "L" : "M"}${X(n).toFixed(1)} ${Y(m).toFixed(1)}`).join(""));
  const ns = "http://www.w3.org/2000/svg", el = (n, at, tx) => {
    const e = document.createElementNS(ns, n);
    for (const k in at) e.setAttribute(k, at[k]);
    if (tx) e.textContent = tx;
    return e;
  };
  const grade = [];
  for (const m of [60, 70, 80, 90]) grade.push(el("line", { class: "up-g", x1: 50, x2: 620, y1: Y(m), y2: Y(m) }), el("text", { class: "up-t", x: 44, y: Y(m) + 4, "text-anchor": "end" }, String(m)));
  for (let a = 2005; a <= 2017; a += 2) {
    const n = (Date.UTC(a, 0, 1) - INICIO) / 864e5;
    grade.push(el("text", { class: "up-t", x: X(n), y: 226, "text-anchor": "middle" }, String(a)));
  }
  $("casGrade").replaceChildren(...grade);
  const ms = pts.map((p) => p[1]);
  $("casCurvaD").textContent = `O tempo de ida do sinal oscila uma vez por ano, entre ${nf(Math.min(...ms))} e ${nf(Math.max(...ms))} minutos, conforme a Terra fica do mesmo lado do Sol que Saturno ou do lado oposto.`;
  $("casDia").max = String(DIAS);
  $("casDia").addEventListener("input", calcular);
  calcular();
}
