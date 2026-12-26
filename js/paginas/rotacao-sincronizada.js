const $ = (id) => document.getElementById(id);
const n = (v, c = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
const RAD = Math.PI / 180, DEG = 180 / Math.PI;
const norm = (a) => (a % 360 + 540) % 360 - 180;
export function kepler(M, e) {
  let E = M;
  for (let i = 0; i < 30; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}
export function estado(M, razao, e) {
  const E = kepler(M, e), nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  const face = razao * M * DEG + 180;
  return { nu, r: (1 - e * e) / (1 + e * Math.cos(nu)), longitude: norm(nu * DEG + 180 - face), face };
}
const sec = $("simulador");
if (sec && $("rtCena")) {
  let orbita = function() {
    const b = A * Math.sqrt(1 - e * e);
    $("rtOrb").setAttribute("d", `M${(-A * e + A).toFixed(2)} 0A${A} ${b.toFixed(2)} 0 1 0 ${(-A * e - A).toFixed(2)} 0A${A} ${b.toFixed(2)} 0 1 0 ${(-A * e + A).toFixed(2)} 0Z`);
  }, desenhar = function() {
    const s = estado(M, razao, e), x = A * s.r * Math.cos(s.nu), y = -A * s.r * Math.sin(s.nu);
    $("rtLua").setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(-(s.face - 180)).toFixed(2)})`);
    $("rtLinha").setAttribute("x2", x.toFixed(2));
    $("rtLinha").setAttribute("y2", y.toFixed(2));
    marcar(s.longitude);
    const pct = vistos.reduce((a, v) => a + v, 0) / 360 * 100;
    $("rtJanela").style.left = `${(50 + (s.longitude - 90) / 3.6).toFixed(2)}%`;
    $("rtCentro").textContent = `${n(Math.abs(s.longitude), 1)}° do centro da face que conhecemos`;
    $("rtVista").textContent = `${n(pct)}%`;
    $("rtOrbT").textContent = `${n(S, 1)} dias`;
    $("rtRotT").textContent = razao === 0 ? "não gira" : `${n(S / razao, 1)} dias`;
    $("rtStatus").textContent = razao === 1 ? e > 0 ? `A mesma face fica voltada para a Terra, mas balança até cerca de ${n(2 * e * DEG)}° para cada lado: é a libração em longitude (aqui exagerada).` : "A mesma face fica voltada para a Terra o tempo todo." : "A face voltada para a Terra muda: ao longo do mês, veríamos outros lados da Lua.";
    sec.dataset.longitude = s.longitude.toFixed(3);
    sec.dataset.vista = pct.toFixed(1);
  }, quadro = function(t) {
    if (parado) {
      ultimo = 0;
      return;
    }
    if (ultimo) M += 2 * Math.PI * Math.min(0.1, (t - ultimo) / 1e3) / VOLTA;
    ultimo = t;
    desenhar();
    requestAnimationFrame(quadro);
  };
  const S = +sec.dataset.sideral, E0 = +sec.dataset.excentricidade, A = 90, VOLTA = 12;
  let M = 0, parado = true, ultimo = 0, razao = 1, e = 0;
  const vistos = new Uint8Array(360);
  const marcar = (L) => {
    for (let k = -90; k < 90; k++) vistos[((Math.round(L) + k) % 360 + 360) % 360] = 1;
  };
  const tocar = (v) => {
    parado = !v;
    $("rtTocar").textContent = parado ? "Tocar" : "Pausar";
    if (!parado) {
      ultimo = 0;
      requestAnimationFrame(quadro);
    }
  };
  const zerar = () => {
    M = 0;
    vistos.fill(0);
    desenhar();
  };
  $("rtTocar").addEventListener("click", () => tocar(parado));
  $("rtZerar").addEventListener("click", zerar);
  $("rtModo").addEventListener("change", () => {
    razao = +$("rtModo").value;
    zerar();
  });
  $("rtElipse").addEventListener("change", () => {
    e = $("rtElipse").checked ? 5 * E0 : 0;
    orbita();
    zerar();
  });
  orbita();
  desenhar();
}
function libracao() {
  const Ef = window.CelestiaEfemerides, sec2 = $("libracao");
  if (!sec2 || !Ef || !$("lbGraf")) return;
  const agora = /* @__PURE__ */ new Date(), K = 10, NS = "http://www.w3.org/2000/svg", g = $("lbGrade");
  const el = (tag, at, txt) => {
    const e = document.createElementNS(NS, tag);
    for (const k in at) e.setAttribute(k, at[k]);
    if (txt) e.textContent = txt;
    g.append(e);
  };
  for (const v of [-10, -5, 0, 5, 10]) {
    el("path", { d: `M${v * K} -100V100`, class: v ? "lb-grade" : "lb-eixo-g" });
    el("path", { d: `M-100 ${-v * K}H100`, class: v ? "lb-grade" : "lb-eixo-g" });
    if (v) {
      el("text", { x: v * K, y: 112, "text-anchor": "middle" }, `${v}°`);
      el("text", { x: -104, y: -v * K + 3, "text-anchor": "end" }, `${v}°`);
    }
  }
  const pts = [];
  for (let h = 0; h <= 60 * 24; h += 3) {
    const l2 = Ef.libracao(new Date(agora.getTime() + h * 36e5));
    pts.push(`${(l2.longitude * K).toFixed(1)} ${(-l2.latitude * K).toFixed(1)}`);
  }
  $("lbLinha").setAttribute("d", "M" + pts.join("L"));
  const l = Ef.libracao(agora);
  $("lbHoje").setAttribute("cx", (l.longitude * K).toFixed(2));
  $("lbHoje").setAttribute("cy", (-l.latitude * K).toFixed(2));
  $("lbLon").textContent = `${l.longitude >= 0 ? "+" : "−"}${n(Math.abs(l.longitude), 1)}°`;
  $("lbLat").textContent = `${n(Math.abs(l.latitude), 1)}° ${l.latitude >= 0 ? "(vemos além do polo norte)" : "(vemos além do polo sul)"}`;
  $("lbDist").textContent = `${n(l.distancia_km)} km`;
  $("lbDiam").textContent = `${n(l.diametro_graus, 3)}° (${n(l.diametro_graus * 60, 1)}′)`;
  const fmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "America/Sao_Paulo" });
  $("lbResumo").textContent = `Agora (${fmt.format(agora)}, horário de Brasília), o centro da face voltada para a Terra está deslocado ${n(Math.abs(l.longitude), 1)}° em longitude e ${n(Math.abs(l.latitude), 1)}° em latitude.`;
  sec2.dataset.instante = agora.toISOString();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", libracao);
else libracao();
