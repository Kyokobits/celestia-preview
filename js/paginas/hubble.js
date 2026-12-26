export const G = 66743e-15;
export const M_TERRA = 597217e19;
export const R_TERRA_KM = 6378.1366;
export function periodoMin(altKm) {
  const a = (R_TERRA_KM + altKm) * 1e3;
  return 2 * Math.PI * Math.sqrt(a ** 3 / (G * M_TERRA)) / 60;
}
export function voltasPorDia(altKm) {
  return 1440 / periodoMin(altKm);
}
export function focoRaio(h, f, e) {
  if (h === 0) return f;
  const sag = h * h / (4 * f) - e * h ** 4, incl = h / (2 * f) - 4 * e * h ** 3;
  const th = Math.atan(incl);
  return sag + h / Math.tan(2 * th);
}
export function alturaNoPlano(h, f, e, plano) {
  const sag = h * h / (4 * f) - e * h ** 4, z = focoRaio(h, f, e);
  return h * (z - plano) / (z - sag);
}
const $ = (id) => document.getElementById(id);
const nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n, minimumFractionDigits: n });
if ($("espelho")) {
  let espelho = function() {
    const def = $("hstDefeito").checked, cor = $("hstCorrecao").checked, e = def ? E : 0, eRaio = def && !cor ? E : 0;
    const g = [];
    let d = "";
    for (let i = 0; i <= 40; i++) {
      const h = -H * 1.08 + i * (H * 2.16 / 40), s = h * h / (4 * F) - e * h ** 4;
      d += `${i ? "L" : "M"}${(VX - s).toFixed(1)} ${(CY - h).toFixed(1)}`;
    }
    g.push(el("path", { class: "ms-espelho", d }));
    g.push(el("line", { class: "up-g", x1: 20, x2: VX, y1: CY, y2: CY }));
    g.push(el("line", { class: "ms-plano", x1: VX - F, x2: VX - F, y1: CY - 40, y2: CY + 40 }));
    for (const h of ALT) {
      const s = h * h / (4 * F) - e * h ** 4, z = eRaio ? focoRaio(h, F, eRaio) : F;
      const xm = VX - s, ym = CY - h;
      g.push(el("line", { class: "ms-raio", x1: 20, x2: xm.toFixed(1), y1: ym.toFixed(1), y2: ym.toFixed(1) }));
      const fim = 1.35, xf = xm + (VX - z - xm) * fim, yf = ym + (CY - ym) * fim;
      g.push(el("line", { class: `ms-raio ms-refl${Math.abs(h) > 0.7 * H ? " ms-borda" : ""}`, x1: xm.toFixed(1), y1: ym.toFixed(1), x2: xf.toFixed(1), y2: yf.toFixed(1) }));
    }
    const t = el("text", { class: "up-t", x: VX - F, y: CY + 58, "text-anchor": "middle" });
    t.textContent = "foco";
    g.push(t);
    $("hstDesenho").replaceChildren(...g);
    const zb = eRaio ? focoRaio(H, F, eRaio) : F, borrao = eRaio ? Math.max(...ALT.map((h) => Math.abs(alturaNoPlano(h, F, eRaio, F)))) : 0;
    $("espelho").dataset.focoBorda = (zb / F).toFixed(4);
    $("espelho").dataset.borrao = borrao.toFixed(2);
    $("hstRes").textContent = !def ? "Espelho com a curva certa: todos os raios se juntam num ponto só, e a estrela aparece como um ponto nítido." : cor ? "Com os óculos de 1993, os raios voltam a se juntar num ponto só: a imagem fica nítida de novo." : `Borda achatada: os raios da borda se juntam ${nf((zb / F - 1) * 100)}% mais longe que os do centro (no desenho exagerado). No foco, a estrela vira um borrão com ${nf(borrao * 2)} unidades de largura, em vez de um ponto.`;
    $("hstRaiosD").textContent = $("hstRes").textContent;
  };
  const ns = "http://www.w3.org/2000/svg", el = (n, at) => {
    const e = document.createElementNS(ns, n);
    for (const k in at) e.setAttribute(k, at[k]);
    return e;
  };
  const F = 360, H = 120, E = 4e-9, VX = 590, CY = 150;
  const ALT = [-1, -0.8, -0.6, -0.4, -0.2, 0.2, 0.4, 0.6, 0.8, 1].map((k) => k * H);
  for (const id of ["hstDefeito", "hstCorrecao"]) $(id).addEventListener("change", espelho);
  espelho();
}
if ($("orbita")) {
  let orbita = function() {
    const alt = +$("hstAlt").value, T = periodoMin(alt), v = voltasPorDia(alt);
    $("hstAltV").value = `${nf(alt)} km`;
    $("hstAlt").setAttribute("aria-valuetext", `${nf(alt)} km`);
    const r = 150 * (R_TERRA_KM + alt) / R_TERRA_KM;
    $("hstOrbC").setAttribute("r", r.toFixed(2));
    $("hstPonto").setAttribute("cx", (200 + r).toFixed(2));
    $("hstPer").textContent = `A ${nf(alt)} km de altura, uma volta leva ${nf(T, 1)} minutos: ${nf(v, 1)} voltas por dia.${alt === 600 ? " É mais ou menos a altura citada pela ESA para o Hubble." : ""}`;
    $("hstOrbD").textContent = `Órbita a ${nf(alt)} km de altura: ${nf((R_TERRA_KM + alt) / R_TERRA_KM, 3)} vezes o raio da Terra, quase encostada nela.`;
    $("orbita").dataset.periodo = T.toFixed(3);
  };
  $("hstAlt").addEventListener("input", orbita);
  orbita();
}
