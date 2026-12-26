const RAD = Math.PI / 180;
export const MEIA = 12;
export const C_KMS = 299792.458;
export const M_SOL = 13271244004127942e4 / 66743e-15;
export const RAIO_KM = 10;
export const DENSIDADE = M_SOL / (4 / 3 * Math.PI * (RAIO_KM * 1e3) ** 3);
export function angulo(alfa, zeta, fase) {
  const c = Math.cos(alfa * RAD) * Math.cos(zeta * RAD) + Math.sin(alfa * RAD) * Math.sin(zeta * RAD) * Math.cos(fase * RAD);
  return Math.acos(Math.max(-1, Math.min(1, c))) / RAD;
}
export const brilho = (a) => a >= MEIA ? 0 : Math.cos(Math.PI / 2 * a / MEIA) ** 2;
export const visto = (alfa, zeta, fase) => {
  const a = angulo(alfa, zeta, fase);
  return Math.max(brilho(a), brilho(180 - a));
};
export function pulsos(alfa, zeta) {
  if (alfa + zeta < MEIA) return "sempre";
  return (Math.abs(zeta - alfa) < MEIA ? 1 : 0) + (Math.abs(180 - alfa - zeta) < MEIA ? 1 : 0);
}
export const equador = (P) => 2 * Math.PI * RAIO_KM / P;
export const espremido = (m) => 2 * Math.cbrt(3 * m / (4 * Math.PI * DENSIDADE));
export function estalos(P, taxa, s) {
  const d = new Float32Array(Math.round(taxa * s)), sig = 12e-5 * taxa, n = Math.ceil(4 * sig);
  for (let k = 0; ; k++) {
    const c = (k * P + 2e-3) * taxa;
    if (c >= d.length) return d;
    for (let i = Math.max(0, Math.floor(c) - n); i <= Math.min(d.length - 1, Math.floor(c) + n); i++) d[i] += 0.5 * Math.exp(-(((i - c) / sig) ** 2) / 2);
  }
}
const $ = (id) => document.getElementById(id), nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n });
if ($("farol")) farol();
if ($("ritmo")) ritmo();
if ($("denso")) denso();
function farol() {
  const sec = $("farol"), iA = $("puAlfa"), iZ = $("puZeta"), iF = $("puFase"), bt = $("puGirar");
  const X0 = 300, Y0 = 200, L = 185;
  const curva = [];
  function desenhar() {
    const a = +iA.value, z = +iZ.value, f = +iF.value;
    for (const [id2, s] of [["puF1", 1], ["puF2", -1]]) {
      const x = s * Math.sin(a * RAD) * Math.cos(f * RAD) * L, y = s * Math.cos(a * RAD) * L, p = s * Math.sin(a * RAD) * Math.sin(f * RAD);
      const c = Math.hypot(x, y) || 1, w = L * Math.tan(MEIA * RAD), nx = -y / c * w, ny = x / c * w;
      $(id2).setAttribute("d", `M${X0} ${Y0}L${(X0 + x + nx).toFixed(1)} ${(Y0 - y - ny).toFixed(1)}L${(X0 + x - nx).toFixed(1)} ${(Y0 - y + ny).toFixed(1)}Z`);
      $(id2).setAttribute("opacity", (0.62 - 0.3 * p).toFixed(2));
    }
    const tx = X0 + Math.sin(z * RAD) * L * 1.12, ty = Y0 - Math.cos(z * RAD) * L * 0.98, v = visto(a, z, f);
    for (const id2 of ["puTerra", "puHalo"]) {
      $(id2).setAttribute("cx", tx.toFixed(1));
      $(id2).setAttribute("cy", ty.toFixed(1));
    }
    $("puHalo").setAttribute("opacity", (v * 0.8).toFixed(2));
    $("puTerraT").setAttribute("x", (tx + 16).toFixed(1));
    $("puTerraT").setAttribute("y", (ty + 5).toFixed(1));
    const chave = a + ":" + z;
    if (curva.chave !== chave) {
      curva.chave = chave;
      let d = "";
      for (let g = 0; g <= 360; g += 2) d += (g ? "L" : "M") + (40 + g / 360 * 560).toFixed(1) + " " + (100 - visto(a, z, g) * 76).toFixed(1);
      $("puOnda").setAttribute("d", d);
      const n = pulsos(a, z);
      $("puRes").textContent = n === "sempre" ? "A Terra fica sempre dentro do feixe: a luz não pisca." : n === 0 ? "Nenhum feixe passa pela Terra: daqui, este pulsar é invisível." : n === 1 ? "Um feixe passa pela Terra: um pulso por volta." : "Os dois feixes passam pela Terra: dois pulsos por volta.";
      $("puDesc").textContent = `Feixe inclinado ${a}° e Terra a ${z}° do eixo de rotação. ${$("puRes").textContent}`;
      sec.dataset.pulsos = n;
    }
    $("puPino").setAttribute("cx", (40 + f / 360 * 560).toFixed(1));
    $("puPino").setAttribute("cy", (100 - v * 76).toFixed(1));
    $("puAlfaV").textContent = a + "°";
    $("puZetaV").textContent = z + "°";
    $("puFaseV").textContent = Math.round(f) + "°";
  }
  let id = 0, antes = 0;
  const parar = () => {
    cancelAnimationFrame(id);
    id = 0;
    bt.setAttribute("aria-pressed", "false");
    bt.textContent = "Girar";
  };
  const passo = (t) => {
    iF.value = (+iF.value + Math.min(100, t - antes) * 0.09) % 360;
    antes = t;
    desenhar();
    id = requestAnimationFrame(passo);
  };
  bt.addEventListener("click", () => {
    if (id) {
      parar();
      return;
    }
    bt.setAttribute("aria-pressed", "true");
    bt.textContent = "Parar";
    antes = performance.now();
    id = requestAnimationFrame(passo);
  });
  new IntersectionObserver((e) => {
    if (!e[0].isIntersecting && id) parar();
  }).observe(sec);
  for (const i of [iA, iZ, iF]) i.addEventListener("input", () => {
    if (i === iF && id) parar();
    desenhar();
  });
  for (const b of sec.querySelectorAll("button[data-alfa]")) b.addEventListener("click", () => {
    iA.value = b.dataset.alfa;
    iZ.value = b.dataset.zeta;
    desenhar();
  });
  desenhar();
}
function ritmo() {
  const sec = $("ritmo"), itens = [...sec.querySelectorAll("button[data-periodo]")];
  let ctx = null, fonte = null, sel = itens[0];
  const ouvir = $("puOuvir");
  const calar = () => {
    if (fonte) {
      const f = fonte;
      fonte = null;
      f.onended = null;
      f.stop();
    }
    ouvir.textContent = "Ouvir 4 segundos";
    ouvir.setAttribute("aria-pressed", "false");
  };
  function mostrar() {
    const P = +sel.dataset.periodo, n = 1 / P, v = equador(P);
    for (const b of itens) b.setAttribute("aria-pressed", String(b === sel));
    let d = "";
    for (let k = 0; k * P < 1; k++) d += `M${(20 + k * P * 600).toFixed(2)} 20V80`;
    $("puSeg").setAttribute("d", d);
    const vz = n < 1 ? `uma volta a cada ${nf(P, 2)} segundo` : `${nf(n, n < 100 ? 1 : 0)} voltas por segundo`;
    const txt = `${sel.dataset.nome} (${sel.dataset.catalogo}): ${vz}. O equador dele anda a cerca de ${nf(Number(v.toPrecision(2)))} km/s${v / C_KMS > 0.01 ? `, ${nf(v / C_KMS * 100)}% da velocidade da luz` : ""}.`;
    $("puRitmo").textContent = txt;
    $("puSegD").textContent = `Traços em um segundo: ${Math.ceil(n)}. ${txt}`;
    sec.dataset.voltas = n.toFixed(3);
  }
  for (const b of itens) b.addEventListener("click", () => {
    calar();
    sel = b;
    mostrar();
  });
  ouvir.addEventListener("click", () => {
    if (fonte) {
      calar();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      $("puSemSom").hidden = false;
      return;
    }
    ctx = ctx || new AC();
    ctx.resume();
    const d = estalos(+sel.dataset.periodo, ctx.sampleRate, 4), buf = ctx.createBuffer(1, d.length, ctx.sampleRate);
    buf.getChannelData(0).set(d);
    const vol = ctx.createGain();
    vol.gain.value = 0.5;
    vol.connect(ctx.destination);
    fonte = ctx.createBufferSource();
    fonte.buffer = buf;
    fonte.connect(vol);
    fonte.onended = calar;
    fonte.start();
    ouvir.textContent = "Parar";
    ouvir.setAttribute("aria-pressed", "true");
  });
  addEventListener("pagehide", calar);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) calar();
  });
  mostrar();
}
function denso() {
  const itens = [...document.querySelectorAll("#denso button[data-massa]")];
  const mostrar = (b) => {
    for (const o of itens) o.setAttribute("aria-pressed", String(o === b));
    const d = espremido(+b.dataset.massa), t = Number(d.toPrecision(2));
    $("puEspremido").textContent = `${b.dataset.nome}: ${nf(+b.dataset.diametro)} km de diâmetro hoje; com a densidade de uma estrela de nêutrons, seria uma bola de cerca de ${t >= 1e3 ? nf(t / 1e3, 1) + " km" : nf(t) + " m"}.`;
    $("denso").dataset.metros = d.toFixed(2);
  };
  for (const b of itens) b.addEventListener("click", () => mostrar(b));
  mostrar(itens[0]);
}
