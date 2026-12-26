export const SOL_ESCURO = -12;
export const JANELA_H = 12;
export const PASSO_MIN = 10;
export function maximoNoAno(E, lambda, inicioDoAno) {
  return E.instanteLongitudeSolar(lambda, inicioDoAno);
}
export function taxa(zhr, altura) {
  return altura > 0 ? zhr * Math.sin(altura * Math.PI / 180) : 0;
}
export function amostras(E, ob, raGraus, decGraus, t) {
  const r = [];
  for (let m = -JANELA_H * 60; m <= JANELA_H * 60; m += PASSO_MIN) {
    const d = new Date(+t + m * 6e4);
    r.push({ data: d, radiante: E.horizonteJ2000(raGraus / 15, decGraus, d, ob).altura_graus, sol: E.posicao("sol", d, ob).altura_com_refracao_graus, lua: E.posicao("lua", d, ob).altura_com_refracao_graus });
  }
  return r;
}
export function melhorMomento(lista) {
  let m = null;
  for (const a of lista) if (a.sol < SOL_ESCURO && (!m || a.radiante > m.radiante)) m = a;
  return m;
}
import { instanteLocal } from "./hora-local.js?v=49e22c62d6";
const $ = (id) => document.getElementById(id);
const sec = $("chuvas");
if (sec) {
  let grafico = function(tr) {
    const c = cid(), k = calc.get(tr.dataset.chuva);
    if (!k) return;
    const lin = (campo) => k.lista.map((a, i2) => (i2 ? "L" : "M") + X(i2).toFixed(1) + " " + Y(a[campo]).toFixed(1)).join("");
    $("meCurva").setAttribute("d", lin("radiante"));
    $("meCurvaLua").setAttribute("d", lin("lua"));
    const esc = [];
    let ini = null;
    k.lista.forEach((a, i2) => {
      const e = a.sol < SOL_ESCURO;
      if (e && ini === null) ini = i2;
      if ((!e || i2 === k.lista.length - 1) && ini !== null) {
        esc.push([ini, e ? i2 : i2 - 1]);
        ini = null;
      }
    });
    $("meEscuro").replaceChildren(...esc.map(([a, b]) => {
      const r = document.createElementNS(ns, "rect");
      r.setAttribute("class", "me-esc");
      r.setAttribute("x", X(a).toFixed(1));
      r.setAttribute("y", 10);
      r.setAttribute("width", Math.max(1, X(b) - X(a)).toFixed(1));
      r.setAttribute("height", 250);
      return r;
    }));
    const g = [];
    for (const h of [0, 30, 60, 90]) {
      const l = document.createElementNS(ns, "line");
      l.setAttribute("class", h ? "me-g" : "me-hor");
      l.setAttribute("x1", 40);
      l.setAttribute("x2", 620);
      l.setAttribute("y1", Y(h));
      l.setAttribute("y2", Y(h));
      const t = document.createElementNS(ns, "text");
      t.setAttribute("class", "me-t");
      t.setAttribute("x", 34);
      t.setAttribute("y", Y(h) + 4);
      t.setAttribute("text-anchor", "end");
      t.textContent = h + "°";
      g.push(l, t);
    }
    k.lista.forEach((a, i2) => {
      if (i2 % 18 === 0) {
        const t = document.createElementNS(ns, "text");
        t.setAttribute("class", "me-t");
        t.setAttribute("x", X(i2));
        t.setAttribute("y", 280);
        t.setAttribute("text-anchor", "middle");
        t.textContent = hm(a.data, c.fuso);
        g.push(t);
      }
    });
    $("meGrade").replaceChildren(...g);
    const i = k.melhor ? k.lista.indexOf(k.melhor) : -1;
    $("mePico").setAttribute("cx", i >= 0 ? X(i) : -10);
    $("mePico").setAttribute("cy", i >= 0 ? Y(k.melhor.radiante) : -10);
    const nome = tr.querySelector("button").textContent;
    $("meSel").textContent = !k.melhor ? `${nome}: o céu não fica escuro na noite do máximo em ${c.nome}.` : k.melhor.radiante <= 0 ? `${nome}: o radiante fica abaixo do horizonte durante a noite escura em ${c.nome}.` : `${nome} em ${c.nome}: o radiante chega a ${Math.round(k.melhor.radiante)}° de altura ${quando(k.melhor.data, k.t, c.fuso)}, com o céu escuro; cerca de ${Math.round(taxa(+tr.dataset.zhr, k.melhor.radiante))} meteoros por hora num céu perfeito.`;
    for (const l of linhas) l.querySelector("button").setAttribute("aria-pressed", String(l === tr));
    $("noite").dataset.chuva = tr.dataset.chuva;
  }, calcular = function() {
    const ano = Math.round(+inA.value), c = cid(), chave = ano + "|" + selC.value;
    if (chave === ultima) return;
    ultima = chave;
    if (!E) {
      $("meRes").textContent = "O motor de cálculo não carregou; recarregue a página.";
      return;
    }
    if (!(ano >= 1900 && ano <= 2099)) {
      $("meRes").textContent = "Escolha um ano entre 1900 e 2099.";
      return;
    }
    const ob = E.observador(c.lat, c.lon, c.alt), ini = instanteLocal(ano, 1, 1, 0, c.fuso);
    calc = /* @__PURE__ */ new Map();
    for (const tr of linhas) {
      const t = maximoNoAno(E, +tr.dataset.lambda, ini), lista = amostras(E, ob, +tr.dataset.ra, +tr.dataset.dec, t), melhor = melhorMomento(lista);
      const tx = melhor ? taxa(+tr.dataset.zhr, melhor.radiante) : 0, lua = E.iluminacao("lua", t).fracao;
      calc.set(tr.dataset.chuva, { t, lista, melhor });
      tr.querySelector(".me-max").textContent = `${dia(t, c.fuso)}, ${hm(t, c.fuso)}`;
      tr.querySelector(".me-taxa").textContent = melhor && tx >= 0.5 ? `cerca de ${Math.round(tx)} por hora, ${quando(melhor.data, t, c.fuso)}` : "radiante abaixo do horizonte";
      tr.querySelector(".me-lua").textContent = `${Math.round(lua * 100)}%`;
      tr.dataset.taxa = String(Math.round(tx));
      tr.dataset.lua = String(Math.round(lua * 100));
    }
    $("meRes").textContent = `${ano}: máximos e horários no fuso de ${c.nome}; taxas estimadas para céu perfeito, sem Lua.`;
    grafico(escolhida);
  };
  const E = window.CelestiaEfemerides;
  const inA = $("meAno"), selC = $("meCidade"), linhas = [...document.querySelectorAll("#meLista tr[data-chuva]")];
  const cid = () => {
    const o = selC.selectedOptions[0];
    return { nome: o.textContent.replace(/ \(.*\)$/, ""), lat: +o.dataset.lat, lon: +o.dataset.lon, alt: +o.dataset.alt, fuso: o.dataset.fuso };
  };
  const fmt = (d, fuso, op) => new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, ...op }).format(d);
  const hm = (d, fuso) => fmt(d, fuso, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const dia = (d, fuso) => fmt(d, fuso, { day: "numeric", month: "short" });
  const quando = (d, t, fuso) => dia(d, fuso) === dia(t, fuso) ? `às ${hm(d, fuso)}` : `em ${dia(d, fuso)}, às ${hm(d, fuso)}`;
  let calc = /* @__PURE__ */ new Map(), escolhida = linhas.find((l) => l.dataset.chuva === "gem") || linhas[0], ultima = "";
  const ns = "http://www.w3.org/2000/svg";
  const X = (i) => 40 + i / (JANELA_H * 120 / PASSO_MIN) * 580, Y = (h) => 260 - (Math.max(-10, Math.min(90, h)) + 10) / 100 * 250;
  for (const tr of linhas) tr.querySelector("button").addEventListener("click", () => {
    escolhida = tr;
    grafico(tr);
  });
  inA.addEventListener("change", calcular);
  selC.addEventListener("change", calcular);
  calcular();
}
