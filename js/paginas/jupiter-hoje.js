const E = window.CelestiaEfemerides;
const $ = (id) => document.getElementById(id);
const sec = $("jupiter-hoje");
const INI = Date.parse(E.FAIXA.inicio), FIM = Date.parse(E.FAIXA.fim);
const LUAS = [["io", "Io"], ["europa", "Europa"], ["ganimedes", "Ganimedes"], ["calisto", "Calisto"]];
const fmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short" });
const n = (v, c) => v.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
const avisar = (t2) => {
  const a = $("avisos");
  if (a) {
    a.textContent = "";
    setTimeout(() => {
      a.textContent = t2;
    }, 30);
  }
};
let t = Date.now(), agora = true;
function descrever(m) {
  const sep = Math.hypot(m.leste_rj, m.norte_rj);
  if (sep < 1) return m.atras ? "escondida atrás de Júpiter (ou na sombra dele)" : "passando na frente do disco de Júpiter";
  const lado = m.leste_rj > 0 ? "a leste" : "a oeste";
  return `${n(sep, 1)} raios de Júpiter ${lado}${m.atras ? ", do lado de trás da órbita" : ""}`;
}
function mostrar(anunciar) {
  t = Math.min(FIM, Math.max(INI, t));
  const d = new Date(t), c = E.luasGalileanasNoCeu(d);
  sec.dataset.instante = d.toISOString();
  $("jhData").textContent = fmt.format(d);
  const ordem = LUAS.map(([id]) => ({ id, x: -c[id].leste_rj, y: -c[id].norte_rj })).sort((a, b) => a.x - b.x);
  let ultimoX = -Infinity, embaixo = false;
  for (const o of ordem) {
    embaixo = o.x - ultimoX < 3.2 ? !embaixo : false;
    ultimoX = o.x;
    const m = c[o.id], g = $("jh-" + o.id), escondida = m.atras && Math.hypot(m.leste_rj, m.norte_rj) < 1;
    g.setAttribute("transform", `translate(${o.x.toFixed(3)} ${o.y.toFixed(3)})`);
    g.classList.toggle("jh-atras", m.atras);
    if (escondida) g.setAttribute("hidden", "");
    else g.removeAttribute("hidden");
    g.querySelector("text").setAttribute("y", embaixo ? "1.5" : "-0.9");
  }
  for (const [id, nome] of LUAS) sec.querySelector(`#jhLista li[data-lua="${id}"] span`).textContent = descrever(c[id]);
  if (anunciar) avisar("Luas de Júpiter em " + fmt.format(d));
}
for (const b of sec.querySelectorAll("[data-jh]")) b.addEventListener("click", () => {
  const p = b.dataset.jh, s = p[0] === "-" ? -1 : 1;
  t += s * (p.endsWith("d") ? 864e5 : 36e5);
  agora = false;
  mostrar(true);
});
$("jhAgora").addEventListener("click", () => {
  t = Date.now();
  agora = true;
  mostrar(true);
});
setInterval(() => {
  if (agora && !document.hidden) {
    t = Date.now();
    mostrar(false);
  }
}, 6e4);
mostrar(false);
