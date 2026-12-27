export const GM_SOL = 132712440041279e-3;
export const GM_TERRA = 66743e-24 * 597217e19;
export const UA_KM = 1495978707e-1, LUA_KM = 384400;
export const LADO = 1.32, AREA_WEBB = 25, D_HUBBLE = 2.4;
export function anoDias(dKm, comTerra = true) {
  const r = UA_KM + dKm, g = GM_SOL / (r * r) + (comTerra ? GM_TERRA / (dKm * dKm) : 0);
  return 2 * Math.PI * Math.sqrt(r / g) / 86400;
}
export function l2Km() {
  const ano = 2 * Math.PI * Math.sqrt(UA_KM ** 3 / GM_SOL) / 86400;
  let a = 5e5, b = 3e6;
  for (let i = 0; i < 60; i++) {
    const m = (a + b) / 2;
    if (anoDias(m) < ano) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
export function segmentos() {
  const R = LADO / Math.sqrt(3), l = [];
  for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (Math.abs(q + r) <= 2 && (q || r)) l.push({ q, x: 1.5 * R * q, y: LADO * (r + q / 2), asa: Math.abs(q) === 2 });
  return l;
}
export function largura(dobrado) {
  const R = LADO / Math.sqrt(3);
  return 2 * (1.5 * R * (dobrado ? 1 : 2) + R);
}
export function passoEm(t, dura) {
  const tot = dura.reduce((a, b) => a + b, 0);
  let s = 0, i = 0;
  for (; i < dura.length - 1; i++) {
    s += dura[i];
    if (t * tot < s - 1e-9) break;
  }
  return i;
}
export function fimDoPasso(i, dura) {
  const tot = dura.reduce((a, b) => a + b, 0);
  return dura.slice(0, i + 1).reduce((a, b) => a + b, 0) / tot;
}
import { prepararNave } from "./nave-3d.js?v=1913e50eac";
const $ = (id) => document.getElementById(id);
const nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n, minimumFractionDigits: n });
if ($("webT")) {
  const barra = $("webT"), tocar = $("webTocar"), leg = $("webPasso"), bts = [...document.querySelectorAll(".ms-passo")];
  const DURA = bts.map((b) => +b.dataset.dura), TOTAL = DURA.reduce((a, b) => a + b, 0);
  let rig = null, t = 1, quadro = 0, ultimo = -1;
  const cena = prepararNave({ comAbertura: true, aoAbrir: (r) => {
    rig = r;
    rig.set(t);
  } });
  const ir = (novo) => {
    t = Math.min(1, Math.max(0, novo));
    barra.value = Math.round(t * 1e3);
    const i = passoEm(t, DURA);
    if (i !== ultimo) {
      ultimo = i;
      leg.textContent = bts[i].textContent;
      bts.forEach((b, j) => {
        if (j === i) b.setAttribute("aria-current", "step");
        else b.removeAttribute("aria-current");
      });
    }
    barra.setAttribute("aria-valuetext", `passo ${i + 1} de ${bts.length}: ${bts[i].textContent}`);
    if (rig) {
      rig.set(t);
      cena.desenhar();
    }
  };
  const parar = () => {
    cancelAnimationFrame(quadro);
    quadro = 0;
    tocar.textContent = t < 1 && t > 0 ? "Continuar" : "Ver o Webb abrir";
  };
  const andar = (ate) => {
    let antes = performance.now();
    tocar.textContent = "Pausar";
    const passo = (agora) => {
      const dt = Math.min(0.1, Math.max(0, (agora - antes) / 1e3));
      antes = agora;
      ir(Math.min(ate, t + dt / TOTAL));
      if (t >= ate) {
        parar();
        return;
      }
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
  };
  tocar.addEventListener("click", () => {
    if (quadro) {
      parar();
      return;
    }
    if (t >= 1) ir(0);
    andar(1);
  });
  barra.addEventListener("input", () => {
    parar();
    ir(barra.value / 1e3);
    parar();
  });
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  bts.forEach((b, i) => b.addEventListener("click", () => {
    parar();
    const fim = fimDoPasso(i, DURA) - (i < bts.length - 1 ? 1e-4 : 0);
    if (RM) {
      ir(fim);
      parar();
      return;
    }
    ir(i ? fimDoPasso(i - 1, DURA) : 0);
    andar(fim);
  }));
  ir(1);
  const PX = 45, dobra = $("webDobra"), hub = $("webHubble");
  const espelho = () => {
    const R = LADO / Math.sqrt(3), cx = hub.checked ? 200 : 320, cy = 180, l = segmentos().filter((s2) => !(dobra.checked && s2.asa));
    const hex = (s2) => Array.from({ length: 6 }, (_, k) => `${(cx + (s2.x + R * 0.97 * Math.cos(k * Math.PI / 3)) * PX).toFixed(1)},${(cy + (s2.y + R * 0.97 * Math.sin(k * Math.PI / 3)) * PX).toFixed(1)}`).join(" ");
    $("webHex").innerHTML = l.map((s2) => `<polygon class="ms-hex" points="${hex(s2)}"/>`).join("") + (hub.checked ? `<circle class="ms-hub" cx="490" cy="${cy}" r="${D_HUBBLE / 2 * PX}"/><text class="up-t" x="490" y="340" text-anchor="middle">Hubble</text><text class="up-t" x="${cx}" y="346" text-anchor="middle">Webb</text>` : "");
    const areaH = Math.PI * (D_HUBBLE / 2) ** 2;
    const s = `${dobra.checked ? `Com as asas dobradas aparecem ${l.length} segmentos, e o espelho fica com ${nf(largura(true), 1)} m de largura.` : `Os ${l.length} segmentos formam um espelho de ${nf(largura(false), 1)} m de largura e 6,5 m na maior medida.`}${hub.checked ? ` Aberto, o do Webb junta cerca de ${nf(AREA_WEBB / areaH, 1)} vezes mais luz que um disco do tamanho do espelho do Hubble (${nf(AREA_WEBB)} m² contra ${nf(areaH, 1)} m²).` : ""}`;
    $("webEspR").textContent = s;
    $("webEspD").textContent = s;
  };
  dobra.addEventListener("change", espelho);
  hub.addEventListener("change", espelho);
  espelho();
  const dist = $("webD"), terra = $("webTerra"), X = (km) => 90 + km / 32e5 * 600, ANO = 2 * Math.PI * Math.sqrt(UA_KM ** 3 / GM_SOL) / 86400;
  const lugar = () => {
    const d = dist.value * 1e3, ano = anoDias(d, terra.checked), dif = ano - ANO, rot = `${nf(d / 1e6, 2)} ${d < 2e6 ? "milhão" : "milhões"} de km`;
    $("webDV").textContent = rot;
    dist.setAttribute("aria-valuetext", rot);
    $("webL2G").innerHTML = `<line class="up-eixo" x1="10" x2="700" y1="90" y2="90"/><circle class="ms-terra" cx="90" cy="90" r="9"/><ellipse class="ms-orb-c" cx="90" cy="90" rx="${(X(LUA_KM) - 90).toFixed(1)}" ry="${(X(LUA_KM) - 90).toFixed(1)}"/><line class="ms-front" x1="${X(l2Km()).toFixed(1)}" x2="${X(l2Km()).toFixed(1)}" y1="52" y2="128"/><path class="ms-hex" d="M${X(d).toFixed(1)} 80l9 5v10l-9 5l-9 -5v-10z"/><text class="up-t" x="100" y="188" text-anchor="middle">Terra e Lua</text><text class="up-t" x="${X(l2Km()).toFixed(1)}" y="42" text-anchor="middle">L2</text><text class="up-t" x="${X(d).toFixed(1)}" y="154" text-anchor="middle">Webb</text>`;
    const s = Math.abs(dif) < 0.15 ? `A ${rot} da Terra, a volta no Sol dura ${nf(ano, 1)} dias, igual à da Terra: o Webb acompanha.` : `A ${rot} da Terra, a volta no Sol dura ${nf(ano, 1)} dias, ${nf(Math.abs(dif), 1)} a ${dif > 0 ? "mais" : "menos"} que a da Terra: o Webb ${dif > 0 ? "ficaria para trás" : "passaria à frente"}.`;
    $("webAno").textContent = s;
    $("webL2D").textContent = s;
  };
  dist.addEventListener("input", lugar);
  terra.addEventListener("change", lugar);
  lugar();
}
