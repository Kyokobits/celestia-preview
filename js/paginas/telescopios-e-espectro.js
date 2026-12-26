export const frequencia = (lambda, c) => c / lambda;
export const energiaEV = (lambda, c, h, ev) => h * c / lambda / ev;
export function lerFaixas(texto) {
  return texto.trim().split(/\s+/).map((f) => {
    const [id, a, b] = f.split(":");
    return { id, a: Number(a), b: Number(b) };
  });
}
export function faixaDe(faixas, lambda) {
  return faixas.find((f) => lambda >= f.a && lambda < f.b) || null;
}
export const rayleigh = (lambda, d) => 1.22 * lambda / d;
export const RAD_SEG = 180 / Math.PI * 3600;
const $ = (id) => document.getElementById(id);
const nf = (x, d = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: d });
const sig = (x, n = 3) => Number(x.toPrecision(n));
function potencia(x, unid) {
  if (x >= 1e-3 && x < 1e6) return `${nf(sig(x), x < 1 ? 4 : x < 100 ? 2 : 0)} ${unid}`;
  const e = Math.floor(Math.log10(x)), m = x / 10 ** e;
  return `${nf(sig(m), 2)} × 10${String(e).replace("-", "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d])} ${unid}`;
}
function comprimento(l) {
  if (l < 1e-9) return `${nf(sig(l * 1e12), 2)} pm`;
  if (l < 1e-6) return `${nf(sig(l * 1e9), 1)} nm`;
  if (l < 1e-3) return `${nf(sig(l * 1e6), 2)} μm`;
  if (l < 1) return `${nf(sig(l * 1e3), 1)} mm`.replace(/^(\d+) mm$/, (m, v) => Number(v) >= 10 ? `${nf(Number(v) / 10, 1)} cm` : m);
  return `${nf(sig(l), 2)} m`;
}
const es = $("espectro");
if (es) {
  let atualizar = function() {
    const l = exato ?? 10 ** Number(inp.value), f = faixaDe(F, l);
    $("esLambdaV").textContent = comprimento(l);
    $("esFreq").textContent = potencia(frequencia(l, C), "Hz");
    $("esEnergia").textContent = potencia(energiaEV(l, C, H, EVJ), "eV");
    $("esChao").textContent = f ? CHAO[f.id] : "—";
    $("esTel").textContent = f ? TELS[f.id] : "—";
    $("esFaixa").textContent = f ? `${comprimento(l)}: ${NOMES[f.id][0].toLowerCase() + NOMES[f.id].slice(1)}.` : "—";
    es.dataset.faixa = f ? f.id : "";
    $("esCursor").setAttribute("d", `M${X(l).toFixed(1)} 30V64`);
  };
  const C = Number(es.dataset.c), H = Number(es.dataset.h), EVJ = Number(es.dataset.ev), F = lerFaixas(es.dataset.faixas);
  const NOMES = {}, CHAO = {}, TELS = {};
  for (const li of $("esDados").children) {
    const d = li.dataset;
    NOMES[d.id] = d.nome;
    CHAO[d.id] = d.chao;
    TELS[d.id] = d.tel;
  }
  const inp = $("esLambda"), X = (l) => 40 + (Math.log10(l) + 12) / 13 * 560;
  let exato = null;
  inp.addEventListener("input", () => {
    exato = null;
    atualizar();
  });
  for (const b of es.querySelectorAll("[data-l]")) b.addEventListener("click", () => {
    exato = Number(b.dataset.l);
    inp.value = Math.log10(exato).toFixed(2);
    atualizar();
  });
  atualizar();
}
const pil = $("pilares");
if (pil) {
  const dados = [...$("pilDados").children], botoes = [...pil.querySelectorAll("[data-pilar]")];
  for (const b of botoes) b.addEventListener("click", () => {
    const d = dados[Number(b.dataset.pilar)].dataset;
    for (const o of botoes) o.setAttribute("aria-pressed", String(o === b));
    const img = $("pilImg");
    img.src = d.src;
    img.alt = "Pilares da Criação, " + d.nome;
    $("pilNome").textContent = d.nome;
    $("pilTxt").textContent = d.txt;
    $("pilFil").textContent = d.fil;
    $("pilIns").textContent = d.ins;
    $("pilCred").textContent = d.cred;
  });
}
const ni = $("nitidez");
if (ni) {
  let lambdaAtual = function(o) {
    const a = Number(o.dataset.min), b = Number(o.dataset.max);
    return a === b ? a : 10 ** (Math.log10(a) + Number(inp.value) * (Math.log10(b) - Math.log10(a)));
  }, atualizar = function() {
    const o = sel.selectedOptions[0], d = Number(o.dataset.d), fixo = o.dataset.min === o.dataset.max, l = lambdaAtual(o);
    inp.disabled = fixo;
    $("niLambdaV").textContent = comprimento(l) + (fixo ? " (fixo)" : "");
    const th = rayleigh(l, d);
    $("niTheta").textContent = ang(th);
    $("niPub").textContent = `cerca de ${nf(Number(o.dataset.pub), 2)} ${plural(Number(o.dataset.pub), o.dataset.unid)}`;
    const km = th * LUA;
    $("niLua").textContent = "cerca de " + tamanho(km);
    $("niD").textContent = d >= 1e4 ? `${nf(d / 1e3)} km (a Terra)` : `${nf(d, 1)} m`;
    $("niRes").textContent = `${o.textContent} em ${comprimento(l)}: separa detalhes de ${ang(th)}; na Lua, algo de cerca de ${tamanho(km)}.`;
    ni.dataset.theta = th;
  };
  const sel = $("niTel"), inp = $("niLambda"), LUA = 384400;
  const tamanho = (km) => km >= 1 ? `${nf(sig(km, 2), 1)} km` : km >= 1e-3 ? `${nf(sig(km * 1e3, 2), 1)} m` : `${nf(sig(km * 1e5, 2), 1)} cm`;
  const plural = (v, u) => v >= 2 ? u.replace(/^(\S+)/, "$1s") : u;
  const ang = (rad) => {
    const s = rad * RAD_SEG;
    return s >= 0.01 ? `${nf(sig(s, 2), 3)} segundo de arco` : `${nf(sig(s * 1e6, 2), 1)} microssegundos de arco`;
  };
  sel.addEventListener("change", () => {
    inp.value = "0.5";
    const o = sel.selectedOptions[0];
    if (o.dataset.min !== o.dataset.max) inp.value = String((Math.log10(Number(o.dataset.ref)) - Math.log10(Number(o.dataset.min))) / (Math.log10(Number(o.dataset.max)) - Math.log10(Number(o.dataset.min))));
    atualizar();
  });
  inp.addEventListener("input", atualizar);
  sel.dispatchEvent(new Event("change"));
}
