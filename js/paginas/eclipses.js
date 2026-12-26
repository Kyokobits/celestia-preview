const $ = (id) => document.getElementById(id);
const n = (v, c = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
const RAD = Math.PI / 180, DEG = 180 / Math.PI;
export const diametroAparente = (r, d) => 2 * Math.asin(r / d) * DEG;
export function limites(c) {
  const piL = Math.asin(c.raioTerra / c.distLua) * DEG, piS = Math.asin(c.raioTerra / c.ua) * DEG;
  const sS = Math.asin(c.raioSol / c.ua) * DEG, sL = Math.asin(c.raioLua / c.distLua) * DEG;
  return { sol: piL - piS + sS + sL, lua: piL * (1 + 1 / c.danjon) + piS - sS + sL };
}
const ta = $("total-ou-anular");
if (ta && $("taCeu")) {
  let calcular = function() {
    const dl = +$("taLuaD").value, ds = +$("taSolD").value * 1e6;
    const aL = diametroAparente(RL, dl), aS = diametroAparente(RS, ds), m = aL / aS;
    $("taLua").setAttribute("r", (aL / 2 * K).toFixed(2));
    $("taSol").setAttribute("r", (aS / 2 * K).toFixed(2));
    const total = m >= 1;
    $("taCoroa").setAttribute("r", (aS / 2 * K * 1.25).toFixed(2));
    $("taCeu").classList.toggle("lb-total", total);
    $("taLuaV").textContent = `${n(dl)} km`;
    $("taSolV").textContent = `${n(ds / 1e6, 1)} milhões de km`;
    $("taDLua").textContent = `${n(aL, 3)}° (${n(aL * 60, 1)}′)`;
    $("taDSol").textContent = `${n(aS, 3)}° (${n(aS * 60, 1)}′)`;
    $("taMag").textContent = n(m, 3);
    $("taRes").textContent = total ? `Eclipse total: a Lua parece ${n((m - 1) * 100, 1)}% maior que o Sol e o cobre inteiro.` : `Eclipse anular: a Lua parece ${n((1 - m) * 100, 1)}% menor que o Sol e sobra um anel de luz.`;
    $("taLuaD").setAttribute("aria-valuetext", `${n(dl)} km`);
    $("taSolD").setAttribute("aria-valuetext", `${n(ds / 1e6, 1)} milhões de km`);
  };
  const d = ta.dataset, RL = +d.raioLua, RS = +d.raioSol, K = 190;
  ["taLuaD", "taSolD"].forEach((id) => $(id).addEventListener("input", calcular));
  ta.querySelectorAll("[data-lua]").forEach((b) => b.addEventListener("click", () => {
    $("taLuaD").value = b.dataset.lua;
    calcular();
  }));
  ta.querySelectorAll("[data-sol]").forEach((b) => b.addEventListener("click", () => {
    $("taSolD").value = b.dataset.sol;
    calcular();
  }));
  calcular();
}
const tm = $("todo-mes");
if (tm && $("tmCena")) {
  let sizigias = function() {
    const r2 = [];
    for (let k = 0; k * P / 2 <= ANO; k++) {
      const x = k * P / 2, b = beta(x), nova = k % 2 === 0;
      r2.push({ x, b, nova, ecl: Math.abs(b) < (nova ? LIM.sol : LIM.lua) });
    }
    return r2;
  }, faixa = function() {
    const g = $("tmMarcas"), NS = "http://www.w3.org/2000/svg";
    g.textContent = "";
    const el = (tag, at, txt) => {
      const e = document.createElementNS(NS, tag);
      for (const k in at) e.setAttribute(k, at[k]);
      if (txt) e.textContent = txt;
      g.append(e);
      return e;
    };
    el("text", { x: 40, y: 13, class: "lb-faixa-t" }, "Luas novas");
    el("text", { x: 40, y: 92, class: "lb-faixa-t" }, "Luas cheias");
    const s = sizigias();
    for (const q of s) el("circle", { cx: X(q.x).toFixed(1), cy: q.nova ? 30 : 66, r: 7, class: q.ecl ? q.nova ? "lb-m-sol" : "lb-m-lua" : "lb-m" });
    $("tmSol").textContent = String(s.filter((q) => q.nova && q.ecl).length);
    $("tmLunar").textContent = String(s.filter((q) => !q.nova && q.ecl).length);
  }, desenhar = function() {
    const lE = (lonSol(t) + 180) * RAD, ex = R * Math.cos(lE), ey = -R * Math.sin(lE);
    $("tmTerra").setAttribute("transform", `translate(${ex.toFixed(2)} ${ey.toFixed(2)})`);
    $("tmLinha").setAttribute("x2", ex.toFixed(2));
    $("tmLinha").setAttribute("y2", ey.toFixed(2));
    const N = no(t), lm = lonLua(t) * RAD;
    $("tmAcima").setAttribute("d", arco(N, N + 180));
    $("tmAbaixo").setAttribute("d", arco(N + 180, N + 360));
    $("tmNos").setAttribute("d", `M${(-(r + 8) * Math.cos(N * RAD)).toFixed(2)} ${((r + 8) * Math.sin(N * RAD)).toFixed(2)}L${((r + 8) * Math.cos(N * RAD)).toFixed(2)} ${(-(r + 8) * Math.sin(N * RAD)).toFixed(2)}`);
    $("tmLua").setAttribute("cx", (r * Math.cos(lm)).toFixed(2));
    $("tmLua").setAttribute("cy", (-r * Math.sin(lm)).toFixed(2));
    const b = beta(t);
    $("tmBeta").textContent = `${n(Math.abs(b), 2)}° ${b >= 0 ? "acima" : "abaixo"} (${n(Math.abs(b) / DLUA, 1)} diâmetros da Lua)`;
    const prox = sizigias().find((q) => q.x >= t - 1e-9);
    if (prox) {
      const em = prox.x - t, quando = em < 0.05 ? "agora" : `em ${n(em, 1)} dias`;
      $("tmProx").textContent = `${prox.nova ? "Lua nova" : "Lua cheia"} ${quando}: a Lua vai passar ${n(Math.abs(prox.b), 2)}° ${prox.b >= 0 ? "acima" : "abaixo"} do plano. ${prox.ecl ? prox.nova ? "Eclipse do Sol!" : "Eclipse da Lua!" : "Sem eclipse."}`;
    } else $("tmProx").textContent = "Fim do ano simulado: toque em Recomeçar.";
    $("tmCursor").setAttribute("x1", X(t).toFixed(1));
    $("tmCursor").setAttribute("x2", X(t).toFixed(1));
    $("tmDia").value = t;
    $("tmDia").setAttribute("aria-valuetext", `dia ${n(t)} do ano simulado`);
  }, quadro = function(ts) {
    if (parado) {
      ultimo = 0;
      return;
    }
    if (ultimo) t += ANO * Math.min(0.1, (ts - ultimo) / 1e3) / VOLTA;
    if (t > ANO) {
      t = ANO;
      tocar(false);
    }
    ultimo = ts;
    desenhar();
    if (!parado) requestAnimationFrame(quadro);
  }, tocar = function(v) {
    parado = !v;
    $("tmTocar").textContent = parado ? "Tocar" : "Pausar";
    if (!parado) {
      if (t >= ANO) t = 0;
      ultimo = 0;
      requestAnimationFrame(quadro);
    }
  };
  const d = tm.dataset, base = ta ? ta.dataset : {};
  const S = +d.sideral, A = +d.ano, TD = +d.draconico, P = 1 / (1 / S - 1 / A), TR = 1 / (1 / TD - 1 / S);
  const LIM = limites({ raioTerra: +d.raioTerra, distLua: +d.distanciaLua, ua: +d.ua, raioSol: +(base.raioSol || 695700), raioLua: +(base.raioLua || 1737.4), danjon: +d.danjon });
  const DLUA = diametroAparente(+(base.raioLua || 1737.4), +d.distanciaLua);
  const NO0 = 60, ANO = 365, VOLTA = 40, R = 110, r = 26;
  let t = 0, parado = true, ultimo = 0, inc = +$("tmInc").value;
  const lonSol = (x) => 360 * x / A, lonLua = (x) => 360 * x / S, no = (x) => NO0 - 360 * x / TR;
  const beta = (x) => Math.asin(Math.sin(inc * RAD) * Math.sin((lonLua(x) - no(x)) * RAD)) * DEG;
  const X = (x) => 40 + x / ANO * 580;
  const arco = (a0, a1) => {
    const p = (a) => [r * Math.cos(a * RAD), -r * Math.sin(a * RAD)], [x0, y0] = p(a0), [x1, y1] = p(a1);
    return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 0 0 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  const mudaInc = (v) => {
    inc = v;
    $("tmInc").value = v;
    $("tmIncV").textContent = `${n(v, 1)}°`;
    $("tmInc").setAttribute("aria-valuetext", `${n(v, 1)} graus`);
    faixa();
    desenhar();
  };
  $("tmTocar").addEventListener("click", () => tocar(parado));
  $("tmZerar").addEventListener("click", () => {
    t = 0;
    desenhar();
  });
  $("tmReal").addEventListener("click", () => mudaInc(+d.inclinacao));
  $("tmInc").addEventListener("input", () => mudaInc(+$("tmInc").value));
  $("tmDia").addEventListener("input", () => {
    t = +$("tmDia").value;
    tocar(false);
    desenhar();
  });
  $("tmLimS").textContent = `${n(LIM.sol, 2)}° (da Lua: ${n(LIM.lua, 2)}°)`;
  tm.dataset.limiteSol = LIM.sol.toFixed(4);
  tm.dataset.limiteLua = LIM.lua.toFixed(4);
  tm.dataset.regressao = TR.toFixed(2);
  mudaInc(inc);
}
const TIPO = { total: "Total", anular: "Anular", parcial: "Parcial", penumbral: "Penumbral (quase imperceptível)" };
function proximos() {
  const E = window.CelestiaEfemerides, sec = $("proximos");
  if (!sec || !E) return;
  const agora = /* @__PURE__ */ new Date(), fmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "America/Sao_Paulo" });
  const encher = (id, lista) => {
    const tb = $(id);
    tb.textContent = "";
    for (const e of lista) {
      const tr = document.createElement("tr"), a = document.createElement("td"), b = document.createElement("td");
      a.textContent = fmt.format(e.maximo);
      b.textContent = TIPO[e.tipo] || e.tipo;
      tr.append(a, b);
      tb.append(tr);
    }
  };
  encher("pxSol", E.eclipsesSolares(agora, 6));
  encher("pxLua", E.eclipsesLunares(agora, 6));
  sec.dataset.instante = agora.toISOString();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", proximos);
else proximos();
