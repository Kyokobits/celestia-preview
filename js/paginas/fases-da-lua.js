const $ = (id) => document.getElementById(id);
const n = (v, c = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
const RAD = Math.PI / 180;
const FASE = { nova: "Lua nova", quarto_crescente: "Quarto crescente", cheia: "Lua cheia", quarto_minguante: "Quarto minguante" };
export function iluminada(E, r, hemisferio) {
  const e = (E % 360 + 360) % 360, k = Math.cos(e * RAD);
  if (e < 0.5 || e > 359.5) return "";
  const s = (e < 180 ? 1 : -1) * (hemisferio === "norte" ? 1 : -1);
  const rx = Math.abs(k) * r;
  const fora = s > 0 ? 1 : 0;
  const term = k > 0 ? s > 0 ? 0 : 1 : s > 0 ? 1 : 0;
  return `M0 ${-r}A${r} ${r} 0 0 ${fora} 0 ${r}A${rx.toFixed(2)} ${r} 0 0 ${term} 0 ${-r}Z`;
}
export function nomeDaFase(E) {
  const e = (E % 360 + 360) % 360, perto = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180) < 7;
  if (perto(e, 0)) return "Lua nova";
  if (perto(e, 90)) return "Quarto crescente";
  if (perto(e, 180)) return "Lua cheia";
  if (perto(e, 270)) return "Quarto minguante";
  return e < 90 ? "Lua crescente" : e < 180 ? "Crescente gibosa" : e < 270 ? "Minguante gibosa" : "Lua minguante";
}
const hora = (h) => {
  const m = (Math.round(h * 60) % 1440 + 1440) % 1440, mm = m % 60;
  return `${Math.floor(m / 60)} h${mm ? " " + String(mm).padStart(2, "0") : ""}`;
};
const sec = $("simulador");
if (sec && $("fsCena")) {
  let desenhar = function() {
    const E = dia / P * 360, x = -R * Math.cos(E * RAD), y = R * Math.sin(E * RAD);
    $("fsLua").setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    $("fsLinha").setAttribute("x2", x.toFixed(2));
    $("fsLinha").setAttribute("y2", y.toFixed(2));
    $("fsIlum").setAttribute("d", iluminada(E, 50, hem));
    const f = (1 - Math.cos(E * RAD)) / 2, nome = nomeDaFase(E);
    $("fsNome").textContent = `${nome}: ${n(f * 100)}% do disco iluminado.`;
    $("fsDias").textContent = `${n(dia, 1)} de ${n(P, 2)} dias`;
    $("fsElong").textContent = `${n(E)}°`;
    $("fsFracao").textContent = `${n(f * 100)}%`;
    const alto = 12 + E / 15;
    $("fsNasce").textContent = hora(alto - 6);
    $("fsAlto").textContent = hora(alto);
    const altoN = (alto % 24 + 24) % 24;
    $("fsQuando").textContent = E < 15 || E > 345 ? "quase não: está perto do Sol" : altoN > 9 && altoN < 15 ? "de dia, perto do Sol no céu" : altoN >= 15 && altoN < 21 ? "à tarde e no começo da noite" : altoN >= 21 || altoN < 3 ? "a noite toda" : "de madrugada e de manhã";
    $("fsDia").value = dia;
    $("fsDia").setAttribute("aria-valuetext", `${n(dia, 1)} dias: ${nome}`);
  }, quadro = function(t) {
    if (parado) {
      ultimo = 0;
      return;
    }
    if (ultimo) dia = (dia + P * Math.min(0.1, (t - ultimo) / 1e3) / VOLTA) % P;
    ultimo = t;
    desenhar();
    requestAnimationFrame(quadro);
  };
  const S = +sec.dataset.sideral, A = +sec.dataset.ano, P = 1 / (1 / S - 1 / A), VOLTA = 30;
  let parado = true, dia = 0, ultimo = 0, hem = "sul";
  const R = 86;
  const tocar = (v) => {
    parado = !v;
    $("fsTocar").textContent = parado ? "Tocar" : "Pausar";
    if (!parado) {
      ultimo = 0;
      requestAnimationFrame(quadro);
    }
  };
  $("fsTocar").addEventListener("click", () => tocar(parado));
  $("fsZerar").addEventListener("click", () => {
    dia = 0;
    desenhar();
  });
  $("fsDia").addEventListener("input", () => {
    dia = +$("fsDia").value;
    tocar(false);
    desenhar();
  });
  sec.querySelectorAll("[data-e]").forEach((b) => b.addEventListener("click", () => {
    dia = +b.dataset.e / 360 * P;
    tocar(false);
    desenhar();
  }));
  sec.querySelectorAll('input[name="fsHem"]').forEach((r) => r.addEventListener("change", () => {
    hem = r.value;
    desenhar();
  }));
  $("fsDia").max = P.toFixed(2);
  desenhar();
}
function aLuaHoje() {
  const E = window.CelestiaEfemerides, painel = $("lhPainel");
  if (!painel || !E) return;
  const agora = /* @__PURE__ */ new Date();
  const fmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "America/Sao_Paulo" });
  const il = E.iluminacao("lua", agora), k = il.fracao, cresce = il.crescendo;
  const Eq = Math.acos(1 - 2 * k) / RAD, Edes = cresce ? Eq : 360 - Eq;
  $("lhIlum").setAttribute("d", iluminada(Edes, 50, "sul"));
  const prox = E.fases(agora, 8);
  $("lhResumo").textContent = `Em ${fmt.format(agora)}: ${n(k * 100)}% iluminada, ${cresce ? "crescendo" : "minguando"} (${nomeDaFase(Edes).toLowerCase()}). Próxima fase principal: ${FASE[prox[0].fase].toLowerCase()}, em ${fmt.format(prox[0].data)}.`;
  const tb = $("lhProx");
  tb.textContent = "";
  for (const f of prox) {
    const tr = document.createElement("tr");
    const a = document.createElement("td"), b = document.createElement("td");
    a.textContent = FASE[f.fase];
    b.textContent = fmt.format(f.data);
    tr.append(a, b);
    tb.append(tr);
  }
  painel.dataset.instante = agora.toISOString();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", aLuaHoje);
else aLuaHoje();
