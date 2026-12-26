const RAD = Math.PI / 180;
export const AL_POR_PC = 648e3 / Math.PI * 1495978707e-1 / 94607304725808e-1;
export function vetor(ra, dec) {
  const c = Math.cos(dec * RAD);
  return [c * Math.cos(ra * RAD), c * Math.sin(ra * RAD), Math.sin(dec * RAD)];
}
export function decodificar(d) {
  return d.hip.map((hip, i) => ({ hip, ra: d.ra[i] / 1e4, dec: d.dec[i] / 1e4, v: d.v[i] / 100, bv: d.bv[i] === null ? null : d.bv[i] / 1e3, plx: d.plx[i] === null ? null : d.plx[i] / 100, e: d.e_plx[i] === null ? null : d.e_plx[i] / 100 }));
}
export function distancia(plx, e) {
  if (!(plx > 0)) return { al: null, min: null, max: null, boa: false };
  const f = 1e3 * AL_POR_PC;
  return { al: f / plx, min: f / (plx + e), max: plx > e ? f / (plx - e) : null, boa: e / plx <= 0.2 };
}
export function absoluta(v, plx) {
  return v + 5 + 5 * Math.log10(plx / 1e3);
}
export function temperatura(bv) {
  return 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));
}
const CORES = [[-0.35, 155, 180, 255], [0, 202, 216, 255], [0.4, 248, 247, 255], [0.65, 255, 244, 232], [1, 255, 221, 180], [1.5, 255, 196, 128], [2.2, 255, 160, 90]];
export function cor(bv) {
  if (bv === null) return [230, 235, 245];
  const x = Math.min(2.2, Math.max(-0.35, bv));
  let i = 1;
  while (x > CORES[i][0]) i++;
  const a = CORES[i - 1], b = CORES[i], t = (x - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((k) => Math.round(a[k] + (b[k] - a[k]) * t));
}
let pedido = null;
export function carregar() {
  const base = new URL("../../data/terceiros/", import.meta.url);
  const ler = (f) => fetch(new URL(f, base)).then((r) => {
    if (!r.ok) throw new Error(f + " " + r.status);
    return r.json();
  });
  pedido = pedido || Promise.all([ler("estrelas-hipparcos.json"), ler("constelacoes-stellarium.json"), ler("nomes-estrelas-iau.json")]).then(([h, c, n]) => {
    const estrelas = decodificar(h.dados);
    for (const s of estrelas) {
      s.p = vetor(s.ra, s.dec);
      s.nome = n.nomes[s.hip] || "";
    }
    return { estrelas, porHip: new Map(estrelas.map((s) => [s.hip, s])), linhas: c.linhas };
  }).catch((e) => {
    pedido = null;
    throw e;
  });
  return pedido;
}
export function preparar(cv) {
  const r = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) {
    cv.width = Math.round(w * r);
    cv.height = Math.round(h * r);
  }
  const g = cv.getContext("2d");
  g.setTransform(r, 0, 0, r, 0, 0);
  return { g, w, h };
}
