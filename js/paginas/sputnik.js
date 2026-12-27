export const GM = 398600.44;
export const RAIO = 6371;
export const T_SPUTNIK = 96;
export const ALT_MIN = 200, ALT_MAX = 4e4, PASSOS = 1e3;
export function alturaDoPeriodo(min) {
  const T = min * 60;
  return Math.cbrt(GM * T * T / (4 * Math.PI * Math.PI)) - RAIO;
}
export function periodo(h) {
  return 2 * Math.PI * Math.sqrt((RAIO + h) ** 3 / GM) / 60;
}
export function velocidade(h) {
  return Math.sqrt(GM / (RAIO + h));
}
export function alturaDoControle(v) {
  return ALT_MIN * (ALT_MAX / ALT_MIN) ** (v / PASSOS);
}
export function controleDaAltura(h) {
  return Math.round(PASSOS * Math.log(h / ALT_MIN) / Math.log(ALT_MAX / ALT_MIN));
}
export function duracao(min) {
  const m = Math.round(min), h = Math.floor(m / 60);
  return h ? `${h} h ${m % 60} min` : `${m} min`;
}
export function bips(taxa, seg) {
  const s = new Float32Array(Math.round(taxa * seg));
  for (let i = 0; i < s.length; i++) {
    const t = i / taxa, f = t % 0.6;
    if (f < 0.3) s[i] = Math.sin(2 * Math.PI * 1e3 * t) * Math.min(1, f / 0.01, (0.3 - f) / 0.01) * 0.5;
  }
  return s;
}
const $ = (id) => document.getElementById(id);
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n, minimumFractionDigits: n });
const MIN_POR_S = 10, CORRIDA = 240;
function corrida() {
  const campo = $("spkAlt"), bt = $("spkCorrer"), hS = alturaDoPeriodo(T_SPUTNIK);
  let quadro = 0, h = 0, k = 1;
  const por = (id, alt, min) => {
    const a = 2 * Math.PI * min / periodo(alt), r = (RAIO + alt) * k;
    $(id).setAttribute("cx", (180 + r * Math.sin(a)).toFixed(2));
    $(id).setAttribute("cy", (180 - r * Math.cos(a)).toFixed(2));
  };
  const parar = () => {
    cancelAnimationFrame(quadro);
    quadro = 0;
    bt.textContent = "Começar a corrida";
  };
  function mostrar() {
    parar();
    h = alturaDoControle(+campo.value);
    k = 165 / (RAIO + Math.max(h, hS));
    const T = periodo(h), txt = `${nf(h)} km`;
    $("spkAltV").textContent = txt;
    campo.setAttribute("aria-valuetext", txt);
    $("spkTerra").setAttribute("r", (RAIO * k).toFixed(2));
    $("spkO1").setAttribute("r", ((RAIO + hS) * k).toFixed(2));
    $("spkO2").setAttribute("r", ((RAIO + h) * k).toFixed(2));
    por("spkS1", hS, 0);
    por("spkS2", h, 0);
    $("spkDesD").textContent = `Terra e duas órbitas em escala: a do Sputnik, a ${nf(hS)} km de altura, e a escolhida, a ${txt}.`;
    $("spkRes").textContent = `A ${txt} de altura, uma volta leva ${duracao(T)}, a ${nf(velocidade(h), 1)} km por segundo: ${nf(1440 / T, 1)} ${1440 / T < 2 ? "volta" : "voltas"} por dia. O Sputnik dava ${nf(1440 / T_SPUTNIK)}.`;
  }
  function fim() {
    parar();
    por("spkS1", hS, CORRIDA);
    por("spkS2", h, CORRIDA);
    $("spkRes").textContent = `Em 4 horas, o Sputnik deu ${nf(CORRIDA / T_SPUTNIK, 1)} voltas, e o outro satélite, ${nf(CORRIDA / periodo(h), 1)}.`;
  }
  campo.addEventListener("input", mostrar);
  bt.addEventListener("click", () => {
    if (quadro) {
      mostrar();
      return;
    }
    if (RM) {
      fim();
      return;
    }
    bt.textContent = "Parar";
    const t0 = performance.now();
    const passo = (t) => {
      const m = Math.max(0, (t - t0) / 1e3 * MIN_POR_S);
      if (m >= CORRIDA) {
        fim();
        return;
      }
      por("spkS1", hS, m);
      por("spkS2", h, m);
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
  });
  mostrar();
}
function som() {
  const bt = $("spkOuvir");
  let ctx = null, fonte = null;
  const calar = () => {
    if (fonte) {
      const f = fonte;
      fonte = null;
      f.onended = null;
      f.stop();
    }
    bt.textContent = "Ouvir a imitação";
    bt.setAttribute("aria-pressed", "false");
  };
  bt.addEventListener("click", () => {
    if (fonte) {
      calar();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      $("spkSemSom").hidden = false;
      return;
    }
    ctx = ctx || new AC();
    ctx.resume();
    const d = bips(ctx.sampleRate, 6), buf = ctx.createBuffer(1, d.length, ctx.sampleRate);
    buf.getChannelData(0).set(d);
    fonte = ctx.createBufferSource();
    fonte.buffer = buf;
    fonte.connect(ctx.destination);
    fonte.onended = calar;
    fonte.start();
    bt.textContent = "Parar";
    bt.setAttribute("aria-pressed", "true");
  });
  addEventListener("pagehide", calar);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) calar();
  });
}
if (typeof document !== "undefined" && $("spkAlt")) {
  corrida();
  som();
}
