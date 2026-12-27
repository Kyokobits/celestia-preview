export const SEG_POR_UA = 499.004783836;
export const DESCIDA = 7;
export const HORAS_SOL = 24.6597;
export function kmNoSol(nos, sol) {
  if (sol > nos[nos.length - 1][0]) return null;
  let i = 1;
  while (i < nos.length - 1 && nos[i][0] < sol) i++;
  const [a, ka] = nos[i - 1], [b, kb] = nos[i];
  return ka + (kb - ka) * (sol - a) / (b - a);
}
export function anosDaTerra(sols) {
  return sols * HORAS_SOL / 24 / 365.25;
}
export function minutosDoSinal(E, d) {
  const m = E.heliocentrica("marte", d), t = E.heliocentrica("terra", d);
  return Math.hypot(m.x - t.x, m.y - t.y, m.z - t.z) * SEG_POR_UA / 60;
}
export function situacao(t, s) {
  return { marte: t < DESCIDA ? "descendo" : "chao", terra: t < s ? "esperando" : t < s + DESCIDA ? "vendo" : "confirmado" };
}
const $ = (id) => document.getElementById(id);
const nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n, minimumFractionDigits: n });
const minutos = (x) => `${nf(x, 1)} ${x < 1.95 ? "minuto" : "minutos"}`;
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
function mapa() {
  const linhas = [...document.querySelectorAll("#marTab tr[data-pouso]")].map((tr) => ({ tr, ...JSON.parse(tr.dataset.pouso) }));
  const botoes = [...document.querySelectorAll("#marLista button")], pontos = [...document.querySelectorAll("#marPontos g")];
  const mostrar = (id) => {
    const p = linhas.find((l) => l.id === id);
    for (const b of botoes) b.setAttribute("aria-pressed", String(b.dataset.id === id));
    for (const g of pontos) g.classList.toggle("ms-apo-sel", g.dataset.id === id);
    for (const l of linhas) l.tr.classList.toggle("ms-tr-sel", l.id === id);
    const quanto = p.sol === null ? "Continua trabalhando." : p.sol === 0 ? "Transmitiu por poucos segundos." : `Mandou sinais por ${nf(p.sol)} dias marcianos${p.sol > 700 ? `, uns ${nf(anosDaTerra(p.sol), 1)} anos da Terra` : ""}.`;
    $("marRes").textContent = `${p.nome} (${p.pais}): pouso em ${p.data}. Lugar: ${p.lugar}. ${quanto}${p.km === null ? "" : ` Andou ${p.km < 1 ? `uns ${nf(p.km * 1e3)} metros` : `${nf(p.km, p.km < 7 ? 1 : 2)} km`}.`}`;
  };
  for (const b of botoes) b.addEventListener("click", () => mostrar(b.dataset.id));
  for (const g of pontos) g.addEventListener("click", () => mostrar(g.dataset.id));
  mostrar("perseverance");
}
function jipes() {
  const { c, p } = JSON.parse($("jipes").dataset.nos), campo = $("marSol"), X = (s) => 46 + s / 5200 * 580, Y = (k) => 206 - k / 50 * 190;
  const fimP = p[p.length - 1][0];
  const ler = () => {
    const s = +campo.value, kc = kmNoSol(c, s), kp = kmNoSol(p, s);
    $("marSolV").value = nf(s);
    campo.setAttribute("aria-valuetext", `dia marciano ${nf(s)}`);
    $("marCursor").setAttribute("x1", X(s).toFixed(1));
    $("marCursor").setAttribute("x2", X(s).toFixed(1));
    $("marPc").setAttribute("cx", X(s).toFixed(1));
    $("marPc").setAttribute("cy", Y(kc).toFixed(1));
    $("marPp").toggleAttribute("hidden", kp === null);
    if (kp !== null) {
      $("marPp").setAttribute("cx", X(s).toFixed(1));
      $("marPp").setAttribute("cy", Y(kp).toFixed(1));
    }
    const anos = anosDaTerra(s);
    $("marJipesRes").textContent = `No dia marciano ${nf(s)}${anos >= 1 ? ` (${nf(anos, 1)} ${anos < 2 ? "ano" : "anos"} da Terra)` : ""}, o Curiosity tinha andado ${nf(kc, 1)} km. ${kp === null ? `O Perseverance ainda não chegou a esse dia: em ${nf(fimP)} dias, andou ${nf(p[p.length - 1][1], 1)} km.` : `O Perseverance, ${nf(kp, 1)} km.`}`;
  };
  campo.addEventListener("input", ler);
  ler();
}
function pouso(E) {
  const sec = $("pouso"), botoes = [...document.querySelectorAll("#marDias button")], X = (m) => 96 + m / 32 * 520;
  let s = 0, frase = "", quadro = 0;
  const NOMES = { descendo: "descendo", chao: "no chão", esperando: "sem notícias", vendo: "recebendo a descida", confirmado: "pouso confirmado!" };
  const por = (t) => {
    const e = situacao(t, s);
    for (const id of ["x1", "x2"]) $("marRelogio").setAttribute(id, X(t).toFixed(1));
    $("marEstM").textContent = `Em Marte: ${NOMES[e.marte]}`;
    $("marEstT").textContent = `Na Terra: ${NOMES[e.terra]}`;
  };
  const parar = () => {
    cancelAnimationFrame(quadro);
    quadro = 0;
    $("marTocar").textContent = "Começar a descida";
  };
  const escolher = (b) => {
    parar();
    for (const o of botoes) o.setAttribute("aria-pressed", String(o === b));
    const hoje = b.dataset.dia === "hoje", d = hoje ? /* @__PURE__ */ new Date() : new Date(b.dataset.dia);
    s = minutosDoSinal(E, d);
    sec.dataset.minutos = s.toFixed(3);
    $("marBarT").setAttribute("x", X(s).toFixed(1));
    $("marBarT").setAttribute("width", (X(DESCIDA) - X(0)).toFixed(1));
    $("marSinal").setAttribute("x2", X(s).toFixed(1));
    const quem = hoje ? "um jipe que pousasse agora" : `o ${b.textContent}`, folga = s - DESCIDA;
    frase = `${hoje ? "Hoje" : `Em ${b.dataset.nome}`}, o sinal ${hoje ? "leva" : "levava"} ${nf(s, 1)} minutos de Marte até aqui. Quando a Terra ${hoje ? "recebesse" : "recebeu"} o aviso do começo da descida, ${quem} ${folga > 0 ? `já ${hoje ? "estaria" : "estava"} no chão fazia ${minutos(folga)}` : `ainda ${hoje ? "estaria" : "estava"} descendo, a ${minutos(-folga)} do chão`}.`;
    $("marPousoRes").textContent = frase;
    $("marPousoD").textContent = `Descida em Marte: do minuto 0 ao ${DESCIDA}. A mesma descida, vista da Terra: do minuto ${nf(s, 1)} ao ${nf(s + DESCIDA, 1)}.`;
    por(0);
  };
  for (const b of botoes) b.addEventListener("click", () => escolher(b));
  $("marTocar").addEventListener("click", () => {
    if (quadro) {
      parar();
      por(0);
      return;
    }
    const fim = s + DESCIDA;
    if (RM) {
      por(fim);
      return;
    }
    $("marTocar").textContent = "Parar";
    const t0 = performance.now();
    const passo = (t) => {
      const m = Math.max(0, (t - t0) / 1e3 * 2);
      if (m >= fim) {
        por(fim);
        parar();
        return;
      }
      por(m);
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
  });
  escolher(botoes[1]);
}
mapa();
jipes();
if (window.CelestiaEfemerides) pouso(window.CelestiaEfemerides);
else $("marPousoRes").textContent = "O motor de cálculo não carregou; o mapa e os jipes continuam funcionando.";
