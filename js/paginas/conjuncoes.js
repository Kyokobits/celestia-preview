export const PLANETAS = ["mercurio", "venus", "marte", "jupiter", "saturno"];
export const NOMES = { lua: "Lua", mercurio: "Mercúrio", venus: "Vênus", marte: "Marte", jupiter: "Júpiter", saturno: "Saturno", sol: "Sol" };
export const DIAMETRO_LUA = 0.52;
export function pares(comLua) {
  const r = [];
  for (let i = 0; i < PLANETAS.length; i++) for (let j = i + 1; j < PLANETAS.length; j++) r.push([PLANETAS[i], PLANETAS[j]]);
  if (comLua) for (const p of PLANETAS) r.push(["lua", p]);
  return r;
}
export function encontros(E, lista, ini, fim, max) {
  const r = [];
  for (const [a, b] of lista) {
    for (const c of E.conjuncoes(a, b, ini, fim)) {
      if (c.separacao_graus > max) continue;
      const sol = Math.min(E.separacao(a, "sol", c.data), E.separacao(b, "sol", c.data));
      r.push({ a, b, data: c.data, sep: c.separacao_graus, sol, pertoDoSol: sol < 15 });
    }
  }
  return r.sort((x, y) => x.data - y.data);
}
export function oposicoes(E, ini, fim) {
  const r = [];
  for (const p of ["marte", "jupiter", "saturno"]) {
    let t = null;
    try {
      t = E.oposicao(p, ini);
    } catch (e) {
      if (!(e instanceof RangeError)) throw e;
    }
    if (t && t < fim) r.push({ planeta: p, data: t, distancia_mi_km: E.posicao(p, t, E.observador(0, 0, 0)).distancia_ua * 149.5978707 });
  }
  return r.sort((x, y) => x.data - y.data);
}
export function deslocamento(ra1h, dec1, ra2h, dec2) {
  let dra = (ra2h - ra1h) * 15;
  if (dra > 180) dra -= 360;
  if (dra < -180) dra += 360;
  return { leste: dra * Math.cos((dec1 + dec2) / 2 * Math.PI / 180), norte: dec2 - dec1 };
}
export function quandoVer(E, ob, a, b, horas, altMin = 10) {
  return horas.filter(([, t]) => t && E.posicao(a, t, ob).altura_com_refracao_graus >= altMin && E.posicao(b, t, ob).altura_com_refracao_graus >= altMin).map(([n]) => n);
}
import { instanteLocal } from "./hora-local.js?v=49e22c62d6";
const $ = (id) => document.getElementById(id);
const sec = $("encontros");
if (sec) {
  const E = window.CelestiaEfemerides;
  const inA = $("cjAno"), selM = $("cjMax"), selC = $("cjCidade"), chL = $("cjLua");
  const cid = () => {
    const o = selC.selectedOptions[0];
    return { nome: o.textContent.replace(/ \(.*\)$/, ""), lat: +o.dataset.lat, lon: +o.dataset.lon, alt: +o.dataset.alt, fuso: o.dataset.fuso };
  };
  const dia = (d, fuso) => new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, day: "numeric", month: "long" }).format(d);
  const nf = (x, n) => x.toLocaleString("pt-BR", { minimumFractionDigits: n, maximumFractionDigits: n });
  const partes = (d, fuso) => Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: fuso, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(d).filter((x) => x.type !== "literal").map((x) => [x.type, +x.value]));
  let lista = [], ultima = "", resumo = "";
  if (!E) $("cjRes").textContent = "O motor de cálculo não carregou; recarregue a página.";
  else {
    let mostrar = function(e, li) {
      const c = cid(), ob = E.observador(c.lat, c.lon, c.alt), p1 = E.posicao(e.a, e.data, ob), p2 = E.posicao(e.b, e.data, ob);
      const d = deslocamento(p1.ascensao_reta_horas, p1.declinacao_graus, p2.ascensao_reta_horas, p2.declinacao_graus);
      const campo = Math.max(Math.hypot(d.leste, d.norte), DIAMETRO_LUA) * 3, k = 170 / campo, g = $("cjAstros"), ns = "http://www.w3.org/2000/svg";
      const pts = [[e.a, 0, 0], [e.b, d.leste, d.norte]], cx = d.leste / 2, cy = d.norte / 2;
      g.replaceChildren(...pts.map(([id, le, no]) => {
        const el = document.createElementNS(ns, "g");
        el.setAttribute("class", "ce-astro ce-" + id);
        el.setAttribute("transform", `translate(${(-(le - cx) * k).toFixed(1)} ${(-(no - cy) * k).toFixed(1)})`);
        const ci = document.createElementNS(ns, "circle");
        ci.setAttribute("r", id === "lua" ? (DIAMETRO_LUA / 2 * k).toFixed(1) : 4);
        const tx = document.createElementNS(ns, "text");
        tx.setAttribute("y", -9);
        tx.setAttribute("text-anchor", "middle");
        tx.textContent = NOMES[id];
        el.append(ci, tx);
        return el;
      }));
      $("cjLuaEsc").setAttribute("r", (DIAMETRO_LUA / 2 * k).toFixed(1));
      $("cjLuaEsc").setAttribute("transform", "translate(0 72)");
      $("cjLuaTxt").setAttribute("y", (72 + DIAMETRO_LUA / 2 * k + 11).toFixed(1));
      $("cjSel").textContent = `${NOMES[e.a]} e ${NOMES[e.b]}, ${dia(e.data, c.fuso)}: ${nf(e.sep, e.sep < 1 ? 2 : 1)} grau${e.sep >= 2 ? "s" : ""} de separação, ${nf(e.sep / DIAMETRO_LUA, 1)} vezes o tamanho da Lua cheia. Vistos de ${c.nome}.`;
      for (const x of $("cjLista").querySelectorAll("button")) x.setAttribute("aria-pressed", String(x.closest("li") === li));
    }, calcular = function() {
      const ano = Math.round(+inA.value), c = cid(), chave = [ano, selM.value, selC.value, chL.checked].join("|");
      if (chave === ultima) {
        $("cjRes").textContent = resumo;
        return;
      }
      ultima = chave;
      if (!(ano >= 1900 && ano <= 2099)) {
        resumo = $("cjRes").textContent = "Escolha um ano entre 1900 e 2099.";
        return;
      }
      const ini = instanteLocal(ano, 1, 1, 0, c.fuso), fim = instanteLocal(ano + 1, 1, 1, 0, c.fuso), ob = E.observador(c.lat, c.lon, c.alt);
      lista = encontros(E, pares(chL.checked), ini, fim, +selM.value);
      const ol = $("cjLista");
      ol.replaceChildren(...(lista.length ? lista : [null]).map((e) => {
        const li = document.createElement("li");
        if (!e) {
          li.textContent = "Nenhum encontro com essa separação neste ano.";
          return li;
        }
        const p = partes(e.data, c.fuso), sol = E.nascerPor("sol", instanteLocal(p.year, p.month, p.day, 0, c.fuso), ob);
        const quando = e.pertoDoSol ? [] : quandoVer(E, ob, e.a, e.b, [["ao anoitecer", sol.por && new Date(+sol.por + 45 * 6e4)], ["antes do amanhecer", sol.nascer && new Date(+sol.nascer - 45 * 6e4)]]);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ce-item";
        btn.textContent = `${dia(e.data, c.fuso)}: ${NOMES[e.a]} e ${NOMES[e.b]}, a ${nf(e.sep, e.sep < 1 ? 2 : 1)}°`;
        const info = document.createElement("span");
        info.className = "ce-info";
        info.textContent = e.pertoDoSol ? ` Perto demais do Sol (${Math.round(e.sol)}°): não dá para ver.` : quando.length ? ` Em ${c.nome}: ${quando.join(" e ")}.` : ` Em ${c.nome}: baixo demais no céu escuro.`;
        li.dataset.par = e.a + "-" + e.b;
        li.dataset.ver = e.pertoDoSol ? "sol" : quando.length ? "sim" : "nao";
        btn.addEventListener("click", () => mostrar(e, li));
        li.append(btn, info);
        return li;
      }));
      if (lista.length) mostrar(lista[0], ol.firstElementChild);
      else {
        $("cjAstros").replaceChildren();
        $("cjSel").textContent = "Nenhum encontro para mostrar.";
      }
      sec.dataset.encontros = lista.map((e) => e.a + "-" + e.b).join(" ");
      resumo = `${ano}: ${lista.length} ${lista.length === 1 ? "encontro" : "encontros"} com até ${selM.value} grau${+selM.value > 1 ? "s" : ""} de separação${chL.checked ? ", com a Lua" : ""}; datas no fuso de ${c.nome}.`;
      $("cjRes").textContent = resumo;
      const op = oposicoes(E, ini, fim), ul = $("cjOpos");
      ul.replaceChildren(...(op.length ? op : [null]).map((o) => {
        const li = document.createElement("li");
        li.textContent = o ? `${NOMES[o.planeta]}: ${dia(o.data, c.fuso)}, a ${nf(o.distancia_mi_km, 1)} milhões de km da Terra.` : "Nenhuma oposição de Marte, Júpiter ou Saturno neste ano.";
        if (o) li.dataset.planeta = o.planeta;
        return li;
      }));
      $("oposicoes").dataset.oposicoes = op.map((o) => o.planeta).join(" ");
    }, pedir = function() {
      $("cjRes").textContent = "Calculando…";
      setTimeout(calcular, 30);
    };
    const h0 = partes(/* @__PURE__ */ new Date(), cid().fuso);
    if (h0.year >= 1900 && h0.year <= 2099) inA.value = String(h0.year);
    for (const el of [selM, selC, chL]) el.addEventListener("change", pedir);
    inA.addEventListener("change", pedir);
    calcular();
  }
}
