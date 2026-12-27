export const profundidade = (rp, rs) => (rp / rs) ** 2;
export const periodoDias = (aUA, GM, UA) => 2 * Math.PI * Math.sqrt((aUA * UA) ** 3 / GM) / 86400;
export const duracaoDias = (pDias, rsKm, rpKm, aKm) => pDias / Math.PI * Math.asin(Math.min(1, (rsKm + rpKm) / aKm));
export function areaSobreposta(d, r1, r2) {
  if (d >= r1 + r2) return 0;
  if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
  const a1 = r1 * r1 * Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1));
  const a2 = r2 * r2 * Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
  return a1 + a2 - 0.5 * Math.sqrt((-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2));
}
export const brilho = (x, rs, rp) => 1 - areaSobreposta(Math.abs(x), rs, rp) / (Math.PI * rs * rs);
const $ = (id) => document.getElementById(id);
const sec = $("transito");
if (sec) {
  let ler = function() {
    const o = plan.selectedOptions[0], livre = plan.value === "livre";
    rp.closest("label").hidden = !livre;
    const rpKm = livre ? Number(rp.value) * RT : Number(o.dataset.r), rsKm = Number(rs.value) * RSOL, aUA = 10 ** Number(aa.value);
    const P = periodoDias(aUA, GM, UA), T = duracaoDias(P, rsKm, rpKm, aUA * UA / 1e3), k = profundidade(rpKm, rsKm);
    est = { rpKm, rsKm, aUA, P, T, k };
    $("trRpV").textContent = `${nf(rpKm / RT, 1)}`;
    $("trRsV").textContent = nf(Number(rs.value), 2);
    $("trAV").textContent = `${nf(aUA, aUA < 0.1 ? 3 : 2)} UA`;
    $("trProf").textContent = k >= 1e-3 ? `${nf(sig(k * 100), k < 0.01 ? 2 : 1)}%` : `${nf(sig(k * 100, 2), 4)}% (${nf(Math.round(k * 1e6))} partes por milhão)`;
    $("trDur").textContent = T * 24 >= 1 ? `${nf(T * 24, 1)} h` : `${nf(T * 1440)} min`;
    $("trPer").textContent = P >= 365.25 * 2 ? `${nf(P / 365.25, 1)} anos` : `${nf(P, P < 10 ? 2 : 0)} dias`;
    $("trAno").textContent = nf(365.25 / P, 365.25 / P < 10 ? 1 : 0);
    sec.dataset.profundidade = k;
    sec.dataset.duracao = T;
    const esc = 60 / rsKm, r = Math.max(0.8, rpKm * esc);
    $("trPlaneta").setAttribute("r", r.toFixed(2));
    const q = 120 * k;
    $("trEixo").textContent = `−${q >= 0.1 ? nf(sig(q), 1) : nf(sig(q * 1e4, 2), 0) + " ppm"}${q >= 0.1 ? "%" : ""}`;
    curva();
    desenhar();
    $("trRes").textContent = `Queda de ${$("trProf").textContent} durante ${$("trDur").textContent}, uma vez a cada ${$("trPer").textContent}.`;
  }, curva = function() {
    let d = "";
    for (let i = 0; i <= 280; i++) {
      const p = i / 280, x = (p * 2 - 1) * janela();
      d += (i ? "L" : "M") + xs(p).toFixed(1) + " " + ys(brilho(x, est.rsKm, est.rpKm)).toFixed(2);
    }
    $("trLinha").setAttribute("d", d);
  }, desenhar = function() {
    const x = (prog * 2 - 1) * janela();
    $("trPlaneta").setAttribute("cx", (x * 60 / est.rsKm).toFixed(2));
    $("trPonto").setAttribute("cx", xs(prog).toFixed(1));
    $("trPonto").setAttribute("cy", ys(brilho(x, est.rsKm, est.rpKm)).toFixed(2));
  }, passo = function(t) {
    if (!tocando) return;
    const dt = Math.min(0.25, (t - ultimo) / 1e3);
    ultimo = t;
    prog = Math.min(1, prog + dt / 6);
    desenhar();
    if (prog >= 1) {
      parar();
      sec.dataset.passou = "1";
      return;
    }
    requestAnimationFrame(passo);
  }, parar = function() {
    tocando = false;
    $("trPlay").textContent = prog >= 1 ? "Passar de novo" : "Continuar";
  };
  const GM = Number(sec.dataset.gm), UA = Number(sec.dataset.ua), RSOL = Number(sec.dataset.rsol), RT = 6371.0084;
  const nf = (x, d = 0) => x.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
  const sig = (x, n = 2) => Number(x.toPrecision(n));
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let prog = 0, tocando = false, ultimo = 0, est = null;
  const plan = $("trPlan"), rp = $("trRp"), rs = $("trRs"), aa = $("trA");
  const janela = () => (est.rsKm + est.rpKm) * 1.25;
  const xs = (p) => 30 + p * 280, ys = (b) => 20 + (1 - b) / (1.2 * est.k) * 80;
  $("trPlay").addEventListener("click", () => {
    if (tocando) {
      parar();
      return;
    }
    if (prog >= 1) prog = 0;
    if (RM) {
      prog = 1;
      desenhar();
      parar();
      sec.dataset.passou = "1";
      return;
    }
    tocando = true;
    $("trPlay").textContent = "Pausar";
    ultimo = performance.now();
    requestAnimationFrame(passo);
  });
  $("trZerar").addEventListener("click", () => {
    tocando = false;
    prog = 0;
    delete sec.dataset.passou;
    $("trPlay").textContent = "Passar na frente";
    desenhar();
  });
  for (const el of [plan, rp, rs, aa]) el.addEventListener("input", ler);
  plan.addEventListener("change", ler);
  ler();
}
