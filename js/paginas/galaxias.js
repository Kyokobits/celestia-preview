export function sorteio(s) {
  return () => {
    s = s + 1831565813 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
export const TIPOS = {
  E0: { e: 0 },
  E3: { e: 3 },
  E5: { e: 5 },
  E7: { e: 7 },
  S0: { bojo: 0.5 },
  Sa: { bojo: 0.4, passo: 8 },
  Sb: { bojo: 0.25, passo: 14 },
  Sc: { bojo: 0.1, passo: 24 },
  SBa: { bojo: 0.35, passo: 8, barra: 0.35 },
  SBb: { bojo: 0.2, passo: 14, barra: 0.35 },
  SBc: { bojo: 0.08, passo: 24, barra: 0.3 },
  Irr: { irr: true }
};
export function pontos(nome, n, semente = 7) {
  const T = TIPOS[nome], r = sorteio(semente), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), p = [];
  const bola = (R, q) => {
    const d = R * r() ** 1.8, c = 2 * r() - 1, s = Math.sqrt(1 - c * c), a = 2 * Math.PI * r();
    return [d * s * Math.cos(a), d * s * Math.sin(a), d * c * q, 0];
  };
  for (let i = 0; i < n; i++) {
    if (T.e !== void 0) {
      p.push(bola(1, 1 - T.e / 10));
      continue;
    }
    if (T.irr) {
      const k = i % 5, a2 = k * 2.3, d2 = 0.18 + 0.12 * k;
      p.push([d2 * Math.cos(a2) + 0.2 * gauss(), 0.7 * d2 * Math.sin(a2) + 0.16 * gauss(), 0.08 * gauss(), r() < 0.6 ? 1 : 0]);
      continue;
    }
    if (r() < T.bojo) {
      p.push(bola(0.42 * Math.sqrt(T.bojo / 0.5), 0.75));
      continue;
    }
    const z = 0.02 * gauss();
    if (T.barra && r() < 0.28) {
      p.push([(2 * r() - 1) * T.barra, 0.045 * gauss(), z, 0]);
      continue;
    }
    const r0 = T.barra || 0.16, d = r0 + (1 - r0) * r() ** 1.25;
    if (!T.passo || r() < 0.3) {
      const a2 = 2 * Math.PI * r();
      p.push([d * Math.cos(a2), d * Math.sin(a2), z, 0]);
      continue;
    }
    const a = Math.log(d / r0) / Math.tan(T.passo * Math.PI / 180) + i % 2 * Math.PI, e = 0.035 + 0.03 * d;
    p.push([d * Math.cos(a) + e * gauss(), d * Math.sin(a) + e * gauss(), z, r() < 0.75 ? 1 : 0]);
  }
  return p;
}
export const girar = (q, graus) => {
  const t = graus * Math.PI / 180;
  return [q[0], q[1] * Math.cos(t) + q[2] * Math.sin(t)];
};
export function achatamento(ps, graus) {
  let a = 0, b = 0;
  for (const q of ps) {
    const [x, y] = girar(q, graus);
    a += x * x;
    b += y * y;
  }
  return Math.sqrt(b / a);
}
import { preparar } from "./estrelas.js?v=94bb1f4139";
const $ = (id) => document.getElementById(id), cv = $("gxCena");
if (cv) {
  let quadro = function() {
    const { g, w, h } = preparar(cv);
    if (!w) return;
    const t = +giro.value, k = Math.min(w * 0.44, h * 0.46), tam = Math.max(1.6, k / 120);
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "#05060a";
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "lighter";
    for (const cor of [0, 1]) {
      g.fillStyle = cor ? "rgba(130,180,255,.5)" : "rgba(255,205,140,.4)";
      for (const q of ps) if (q[3] === cor) {
        const [x, y] = girar(q, t);
        g.fillRect(w / 2 + x * k, h / 2 - y * k, tam, tam);
      }
    }
    g.globalCompositeOperation = "source-over";
    const nome = t < 8 ? "de frente" : t > 82 ? "de lado" : `inclinada ${t}°`;
    $("gxGiroV").textContent = nome;
    giro.setAttribute("aria-valuetext", nome);
    cv.dataset.giro = t;
  }, escolher = function(b) {
    tipo = b.dataset.tipo;
    ps = pontos(tipo, 5200);
    for (const o of bts) o.setAttribute("aria-pressed", String(o === b));
    $("gxRes").textContent = `${tipo}: ${b.dataset.texto}`;
    sec.dataset.tipo = tipo;
    if (b.dataset.vista) giro.value = b.dataset.vista;
    desenhar();
  };
  const giro = $("gxGiro"), bts = [...document.querySelectorAll("button[data-tipo]")], sec = $("garfo");
  let tipo = "Sb", ps = [], ped = 0;
  const desenhar = () => {
    if (!ped) ped = requestAnimationFrame(() => {
      ped = 0;
      quadro();
    });
  };
  for (const b of bts) b.addEventListener("click", () => escolher(b));
  giro.addEventListener("input", desenhar);
  let arr = null;
  cv.addEventListener("pointerdown", (e) => {
    arr = { x: e.clientX, v: +giro.value };
    cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener("pointermove", (e) => {
    if (arr) {
      giro.value = arr.v + (e.clientX - arr.x) / cv.clientWidth * 140;
      desenhar();
    }
  });
  for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, () => {
    arr = null;
  });
  cv.addEventListener("keydown", (e) => {
    const v = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key];
    if (v) giro.value = +giro.value + v;
    else if (e.key === "Home") giro.value = 0;
    else if (e.key === "End") giro.value = 90;
    else return;
    e.preventDefault();
    desenhar();
  });
  new ResizeObserver(desenhar).observe(cv);
  escolher(bts.find((b) => b.dataset.tipo === "Sb"));
}
