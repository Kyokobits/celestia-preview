export const A = 6378.137, B = 6356.752, DIA = 23.9345 * 3600;
export function raioDoGiro(lat) {
  const f = lat * Math.PI / 180, e2 = 1 - B * B / (A * A);
  return A / Math.sqrt(1 - e2 * Math.sin(f) ** 2) * Math.cos(f);
}
export function giro(lat) {
  return 2 * Math.PI * raioDoGiro(lat) / DIA * 1e3;
}
export function pontosDoCampo(res) {
  return 105 * 68 / (res * res);
}
export const LARG = 660, ALT = 330;
const ruido = (x, y) => {
  let h = x * 374761393 + y * 668265263 | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967295;
};
export function cena(x, y) {
  const n = ruido(Math.floor(x / 4), Math.floor(y / 4)) - 0.5, rio = 70 + 28 * Math.sin(y / 60) + 10 * Math.sin(y / 23);
  if (Math.abs(x - rio) < 24) return [122 + 8 * n, 98 + 6 * n, 66 + 4 * n];
  if (Math.abs(y - 262 - x * 0.04) < 5) return [176, 160, 140];
  const cx = x - 400, cy = y - 90;
  if (cx >= 0 && cx < 105 && cy >= 0 && cy < 68) {
    const d = Math.hypot(cx - 52.5, cy - 34), linha = cx < 2 || cx >= 103 || cy < 2 || cy >= 66 || Math.abs(cx - 52.5) < 1 || Math.abs(d - 9.15) < 1;
    return linha ? [240, 240, 235] : Math.floor(cx / 13) % 2 ? [92, 168, 70] : [78, 150, 60];
  }
  const kx = x - 330, ky = y - 185;
  if (kx >= 0 && kx < 240 && ky >= 0 && ky < 60) return kx % 40 < 14 && ky % 30 < 10 ? Math.floor(kx / 40) % 2 ? [196, 104, 72] : [214, 214, 210] : [150 + 14 * n, 140 + 12 * n, 104 + 10 * n];
  if (x > 175 && x < 300 && y > 40 && y < 190 && x + y > 250) return [190 + 20 * n, 158 + 18 * n, 108 + 14 * n];
  return [34 + 34 * n, 84 + 50 * n, 38 + 30 * n];
}
export function imagem(res, cinza) {
  const cols = Math.floor(LARG / res), lins = Math.floor(ALT / res), n = Math.max(1, Math.round(res / 2)), px = new Uint8ClampedArray(cols * lins * 4);
  for (let l = 0; l < lins; l++) for (let c = 0; c < cols; c++) {
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const k = cena((c + (i + 0.5) / n) * res, (l + (j + 0.5) / n) * res);
      r += k[0];
      g += k[1];
      b += k[2];
    }
    r /= n * n;
    g /= n * n;
    b /= n * n;
    if (cinza) r = g = b = 0.3 * r + 0.59 * g + 0.11 * b;
    px.set([r, g, b, 255], (l * cols + c) * 4);
  }
  return { cols, lins, px };
}
const $ = (id) => document.getElementById(id);
const nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n });
function terra() {
  const campo = $("braLugar");
  const ler = () => {
    const o = campo.selectedOptions[0], lat = +o.dataset.lat, v = giro(lat), alc = giro(-2.3), y = 160 - 130 * Math.sin(lat * Math.PI / 180), r = 130 * Math.cos(lat * Math.PI / 180);
    $("braPar").setAttribute("cy", y.toFixed(1));
    $("braPar").setAttribute("rx", r.toFixed(1));
    $("braPar").setAttribute("ry", (r * 0.16).toFixed(1));
    $("braPto").setAttribute("cx", "180");
    $("braPto").setAttribute("cy", (y + r * 0.16).toFixed(1));
    const dif = Math.round(alc) - Math.round(v), nome = o.textContent;
    $("braRes").textContent = `${nome}: o chão gira para o leste a ${nf(v)} metros por segundo, ou ${nf(v * 3.6)} km/h. ${o.value === "alcantara" ? "É quase o máximo possível na Terra." : dif > 0 ? `São ${nf(dif)} metros por segundo a menos que em Alcântara.` : dif < 0 ? "É ainda um pouquinho mais que em Alcântara." : "É praticamente o mesmo que em Alcântara."}`;
  };
  campo.addEventListener("change", ler);
  ler();
}
function olho() {
  const tela = $("braTela"), botoes = [...document.querySelectorAll("#braCameras button")];
  const ver = (b) => {
    for (const o of botoes) o.setAttribute("aria-pressed", String(o === b));
    const res = +b.dataset.res, im = imagem(res, b.dataset.cinza === "1"), n = pontosDoCampo(res);
    tela.width = im.cols;
    tela.height = im.lins;
    tela.getContext("2d").putImageData(new ImageData(im.px, im.cols, im.lins), 0, 0);
    tela.dataset.res = String(res);
    $("braOlhoRes").textContent = `Câmera ${b.dataset.nome}: cada ponto cobre ${nf(res, 1)} metros do chão, e a foto tem ${nf(+b.dataset.faixa)} km de largura. O campo de futebol cabe em ${n < 10 ? `uns ${nf(Math.round(n))} pontos` : `cerca de ${nf(Number(n.toPrecision(2)))} pontos`}.`;
  };
  for (const b of botoes) b.addEventListener("click", () => ver(b));
  ver(botoes[0]);
}
terra();
olho();
