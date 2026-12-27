const $ = (id) => document.getElementById(id);
const n = (v, c = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
const RAD = Math.PI / 180;
export const vCirc = (GM, r) => Math.sqrt(GM / r);
export const vEsc = (GM, r) => Math.sqrt(2 * GM / r);
export function elementos(GM, r, v, ang) {
  const energia = v * v / 2 - GM / r, h = r * v * Math.cos(ang * RAD);
  const e = Math.sqrt(Math.max(0, 1 + 2 * energia * h * h / (GM * GM)));
  const p = h * h / GM, perigeu = p / (1 + e);
  if (energia >= 0) return { energia, e, perigeu, apogeu: Infinity, a: Infinity, periodo: Infinity, escapa: true };
  const a = -GM / (2 * energia);
  return { energia, e, perigeu, apogeu: a * (1 + e), a, periodo: 2 * Math.PI * Math.sqrt(a * a * a / GM), escapa: false };
}
export function integrar(GM, R, r0, v, ang, { passo, maxT, limite }) {
  let x = 0, y = r0, vx = v * Math.cos(ang * RAD), vy = v * Math.sin(ang * RAD), t = 0, volta = 0, ant = Math.atan2(x, y);
  const acel = (px, py) => {
    const d = Math.hypot(px, py), k = -GM / (d * d * d);
    return [k * px, k * py];
  };
  const pts = [[x, y, 0]];
  let fim = "tempo";
  while (t < maxT) {
    const [a1x, a1y] = acel(x, y);
    const [a2x, a2y] = acel(x + vx * passo / 2, y + vy * passo / 2);
    const [a3x, a3y] = acel(x + (vx + a1x * passo / 2) * passo / 2, y + (vy + a1y * passo / 2) * passo / 2);
    const [a4x, a4y] = acel(x + (vx + a2x * passo / 2) * passo, y + (vy + a2y * passo / 2) * passo);
    const nx = x + passo * (vx + passo * (a1x + a2x + a3x) / 6), ny = y + passo * (vy + passo * (a1y + a2y + a3y) / 6);
    vx += passo * (a1x + 2 * a2x + 2 * a3x + a4x) / 6;
    vy += passo * (a1y + 2 * a2y + 2 * a3y + a4y) / 6;
    x = nx;
    y = ny;
    t += passo;
    const ang2 = Math.atan2(x, y);
    let d = ang2 - ant;
    if (d < -Math.PI) d += 2 * Math.PI;
    if (d > Math.PI) d -= 2 * Math.PI;
    volta += d;
    ant = ang2;
    const r = Math.hypot(x, y);
    if (r <= R) {
      const k = (Math.hypot(pts[pts.length - 1][0], pts[pts.length - 1][1]) - R) / (Math.hypot(pts[pts.length - 1][0], pts[pts.length - 1][1]) - r);
      const px = pts[pts.length - 1][0] + (x - pts[pts.length - 1][0]) * k, py = pts[pts.length - 1][1] + (y - pts[pts.length - 1][1]) * k;
      pts.push([px, py, t]);
      fim = "chao";
      break;
    }
    pts.push([x, y, t]);
    if (Math.abs(volta) >= 2 * Math.PI) {
      fim = "volta";
      break;
    }
    if (r > limite) {
      fim = "saiu";
      break;
    }
  }
  const ult = pts[pts.length - 1];
  return { pontos: pts, fim, tempo: ult[2], alcance_km: R * Math.abs(volta), energiaFinal: (vx * vx + vy * vy) / 2 - GM / Math.hypot(x, y) };
}
const tempo = (s) => s < 3600 ? `${n(s / 60)} min` : s < 86400 * 2 ? `${n(Math.floor(s / 3600))} h ${String(Math.round(s % 3600 / 60)).padStart(2, "0")} min` : `${n(s / 86400, 1)} dias`;
const sec = $("lancamento");
if (sec && $("lgCena")) {
  let lerCorpo = function() {
    const o = $("lgCorpo").selectedOptions[0];
    corpo = o.value;
    GM = +o.dataset.gm;
    R = +o.dataset.raio;
    const ve = vEsc(GM, R);
    $("lgVel").max = (Math.ceil(ve * 1.3 * 10) / 10).toFixed(1);
    $("lgVel").step = ve < 5 ? "0.005" : "0.01";
  }, calcular = function() {
    const h = +$("lgAlt").value, v = +$("lgVel").value, ang = +$("lgAng").value, r0 = R + h;
    const el = elementos(GM, r0, v, ang);
    span = el.escapa ? R * 3.2 : Math.min(R * 30, Math.max(R * 3.2, el.apogeu * 1.15));
    const passo = Math.max(0.5, 2e-3 * (el.escapa ? 2 * Math.PI * Math.sqrt(r0 ** 3 / GM) : Math.min(el.periodo, 2 * Math.PI * Math.sqrt(span ** 3 / GM))));
    traj = integrar(GM, R, r0, v, ang, { passo, maxT: el.escapa ? 40 * Math.sqrt(r0 ** 3 / GM) : Math.min(el.periodo * 1.02, 60 * 86400), limite: span * 1.03 });
    traj.el = el;
    $("lgAltV").textContent = `${n(h)} km`;
    $("lgVelV").textContent = `${n(v, 2)} km/s`;
    $("lgAngV").textContent = `${n(ang)}°`;
    for (const [id, txt] of [["lgAlt", `${n(h)} km`], ["lgVel", `${n(v, 2)} km/s`], ["lgAng", `${n(ang)} graus`]]) $(id).setAttribute("aria-valuetext", txt);
    $("lgVc").textContent = `${n(vCirc(GM, r0), 2)} km/s`;
    $("lgVe").textContent = `${n(vEsc(GM, r0), 2)} km/s`;
    const g = GM / (r0 * r0) * 1e3, g0 = GM / (R * R) * 1e3;
    $("lgG").textContent = `${n(g, 2)} m/s² (${n(g / g0 * 100)}% da do chão)`;
    const toca = el.perigeu < R;
    $("lgPeri").textContent = el.perigeu < R ? "abaixo do chão" : `${n(el.perigeu - R)} km de altura`;
    $("lgApo").textContent = el.escapa ? "não há: escapa" : `${n(el.apogeu - R)} km de altura`;
    $("lgPer").textContent = el.escapa ? "—" : toca ? "não completa a volta" : tempo(el.periodo);
    let res;
    if (v === 0) res = "Sem velocidade, o objeto cai em linha reta.";
    else if (traj.fim === "chao") res = `Cai de volta, a ${n(traj.alcance_km)} km de distância pela superfície, depois de ${tempo(traj.tempo)}.`;
    else if (el.escapa) res = `Escapa: a velocidade passa da de escape (${n(vEsc(GM, r0), 2)} km/s) e o objeto não volta.`;
    else if (el.e < 5e-3) res = `Órbita quase circular: uma volta a cada ${tempo(el.periodo)}.`;
    else res = `Órbita elíptica: uma volta a cada ${tempo(el.periodo)}, subindo até ${n(el.apogeu - R)} km.`;
    if (traj.fim === "saiu" && !el.escapa) res += " A órbita sobe tanto que sai do quadro.";
    if (span > R * 3.21) res += ` Quadro afastado: mostra ${n(span / R, 1)} raios do planeta.`;
    $("lgRes").textContent = res;
    sec.dataset.fim = traj.fim;
    sec.dataset.periodo = isFinite(el.periodo) ? el.periodo.toFixed(1) : "infinito";
    const k = escala();
    $("lgPlaneta").setAttribute("r", (R * k).toFixed(2));
    const [bx, by] = ponto([0, r0]);
    $("lgBase").setAttribute("cx", bx.toFixed(2));
    $("lgBase").setAttribute("cy", by.toFixed(2));
    $("lgAntes").setAttribute("d", anterior ? linha(anterior) : "");
    prog = 0;
    desenhar();
  }, linha = function(pts) {
    const passo = Math.max(1, Math.floor(pts.length / 900));
    let d = "";
    for (let i = 0; i < pts.length; i += passo) {
      const [x, y] = ponto(pts[i]);
      d += (d ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
    }
    return d;
  }, caminho = function(ate) {
    const pts = traj.pontos, N = Math.max(2, Math.ceil(pts.length * ate)), passo = Math.max(1, Math.floor(N / 900));
    let d = "";
    for (let i = 0; i < N; i += passo) {
      const [x2, y2] = ponto(pts[i]);
      d += (d ? "L" : "M") + x2.toFixed(1) + " " + y2.toFixed(1);
    }
    const [x, y] = ponto(pts[N - 1]);
    d += "L" + x.toFixed(1) + " " + y.toFixed(1);
    return { d, fim: [x, y] };
  }, desenhar = function() {
    const c = caminho(Math.max(prog, 1 / traj.pontos.length));
    $("lgTraj").setAttribute("d", prog > 0 ? c.d : "");
    $("lgProj").setAttribute("cx", c.fim[0].toFixed(2));
    $("lgProj").setAttribute("cy", c.fim[1].toFixed(2));
  }, quadro = function(t) {
    if (parado) {
      ultimo = 0;
      return;
    }
    if (ultimo) prog = Math.min(1, prog + Math.min(0.25, (t - ultimo) / 1e3) / DUR);
    ultimo = t;
    desenhar();
    if (prog >= 1) {
      tocar(false);
      $("lgLancar").textContent = "Lançar de novo";
      sec.dataset.lancado = "1";
      return;
    }
    requestAnimationFrame(quadro);
  }, tocar = function(v) {
    parado = !v;
    $("lgLancar").textContent = parado ? prog > 0 && prog < 1 ? "Continuar" : "Lançar" : "Pausar";
    if (!parado) {
      if (prog >= 1) prog = 0;
      ultimo = 0;
      requestAnimationFrame(quadro);
    }
  };
  const VISTA = 170;
  let corpo, GM, R, traj = null, anterior = null, span = 1, parado = true, t0 = 0, prog = 0, ultimo = 0;
  const DUR = 7;
  const escala = () => VISTA / span;
  const ponto = ([x, y]) => [x * escala(), -y * escala()];
  const mudou = () => {
    if (prog > 0) anterior = traj.pontos.slice(0, Math.max(2, Math.ceil(traj.pontos.length * prog)));
    tocar(false);
    calcular();
  };
  $("lgLancar").addEventListener("click", () => tocar(parado));
  $("lgZerar").addEventListener("click", () => {
    anterior = null;
    $("lgAntes").setAttribute("d", "");
    tocar(false);
    prog = 0;
    desenhar();
    $("lgLancar").textContent = "Lançar";
    delete sec.dataset.lancado;
  });
  for (const id of ["lgAlt", "lgVel", "lgAng"]) $(id).addEventListener("input", mudou);
  $("lgCorpo").addEventListener("change", () => {
    lerCorpo();
    anterior = null;
    $("lgVel").value = (vCirc(GM, R + +$("lgAlt").value) * 0.85).toFixed(2);
    tocar(false);
    calcular();
  });
  $("lgCirc").addEventListener("click", () => {
    $("lgAng").value = 0;
    $("lgVel").value = vCirc(GM, R + +$("lgAlt").value).toFixed(3);
    mudou();
  });
  $("lgEsc").addEventListener("click", () => {
    $("lgVel").value = (vEsc(GM, R + +$("lgAlt").value) + 5e-3).toFixed(3);
    mudou();
  });
  lerCorpo();
  calcular();
}
