export const RAIO_LUA = 1737.4;
export const G_LUA = 1.62, G_TERRA = 9.8, ALTURA = 1.6;
const RAD = Math.PI / 180;
export function pontoNaFace(lat, lon) {
  const c = Math.cos(lat * RAD);
  return { x: c * Math.sin(lon * RAD), y: Math.sin(lat * RAD), frente: c * Math.cos(lon * RAD) > 0 };
}
export function distancia(a, b) {
  const s = Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lon - a.lon) * RAD / 2) ** 2;
  return 2 * RAIO_LUA * Math.asin(Math.sqrt(s));
}
export function tempoDeQueda(h, g) {
  return Math.sqrt(2 * h / g);
}
export function alturaEm(t, h, g) {
  return Math.max(0, h - g * t * t / 2);
}
const $ = (id) => document.getElementById(id);
const nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n });
function mapa() {
  const linhas = [...document.querySelectorAll("#apoTab tr[data-pouso]")].map((tr) => ({ tr, ...JSON.parse(tr.dataset.pouso) }));
  const botoes = [...document.querySelectorAll("#apoLista button")], pontos = [...document.querySelectorAll("#apoPontos g")];
  const mostrar = (id) => {
    const p = linhas.find((l) => l.id === id), a11 = linhas[0];
    for (const b of botoes) b.setAttribute("aria-pressed", String(b.dataset.id === id));
    for (const g of pontos) g.classList.toggle("ms-apo-sel", g.dataset.id === id);
    for (const l of linhas) l.tr.classList.toggle("ms-tr-sel", l.id === id);
    $("apoRes").textContent = `${p.nome}, ${p.lugar}: ${p.lua[0]} e ${p.lua[1]} andaram na Lua; ${p.orbita} ficou em órbita. Pouso em ${p.data}.${id === a11.id ? "" : ` Fica a ${nf(Math.round(distancia(a11, p) / 10) * 10)} km do local da Apollo 11.`}`;
  };
  for (const b of botoes) b.addEventListener("click", () => mostrar(b.dataset.id));
  for (const g of pontos) g.addEventListener("click", () => mostrar(g.dataset.id));
  mostrar("apollo-11");
  const MED = { horas: ["horas fora do módulo", "h", 2], percurso: ["quilômetros percorridos", "km", 2], amostras: ["quilos de amostras", "kg", 2] };
  const bm = [...document.querySelectorAll("#apoMedidas button")];
  const barras = (m) => {
    for (const b of bm) b.setAttribute("aria-pressed", String(b.dataset.medida === m));
    const max = Math.max(...linhas.map((l) => l[m])), [nome, un, n] = MED[m];
    linhas.forEach((l, i) => {
      $(`apoB${i}`).setAttribute("width", (l[m] / max * 440).toFixed(1));
      const t = $(`apoV${i}`);
      t.setAttribute("x", (148 + l[m] / max * 440).toFixed(1));
      t.textContent = `${nf(l[m], n)} ${un}`;
    });
    $("apoBarT").textContent = `Comparação dos seis pousos: ${nome}`;
    $("apoBarD").textContent = linhas.map((l) => `${l.nome}: ${nf(l[m], n)} ${un}`).join("; ") + ".";
  };
  for (const b of bm) b.addEventListener("click", () => barras(b.dataset.medida));
  barras("amostras");
}
function queda() {
  let quadro = 0;
  const y = (h) => (200 - h / ALTURA * 160).toFixed(1);
  const por = (h) => {
    $("apoMartelo").setAttribute("transform", `translate(130 ${y(h)})`);
    $("apoPena").setAttribute("transform", `translate(230 ${y(h)})`);
  };
  const soltar = (g, onde) => {
    cancelAnimationFrame(quadro);
    const T = tempoDeQueda(ALTURA, g), t0 = performance.now();
    $("apoQuedaRes").textContent = `Caindo ${onde}…`;
    const passo = (t) => {
      const s = Math.max(0, (t - t0) / 1e3);
      por(alturaEm(s, ALTURA, g));
      if (s < T) {
        quadro = requestAnimationFrame(passo);
        return;
      }
      $("apoQuedaRes").textContent = `Os dois chegam juntos! ${onde[0].toUpperCase() + onde.slice(1)}, a queda de 1,6 metro leva ${nf(T, 2)} segundo.`;
    };
    quadro = requestAnimationFrame(passo);
  };
  $("apoSoltarLua").addEventListener("click", () => soltar(G_LUA, "na Lua"));
  $("apoSoltarTerra").addEventListener("click", () => soltar(G_TERRA, "na Terra, numa sala sem ar"));
  por(ALTURA);
}
if (typeof document !== "undefined" && $("apoTab")) {
  mapa();
  queda();
}
