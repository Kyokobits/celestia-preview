export const DIA = 86400;
export const periodoDias = (aUA, GM, UA) => 2 * Math.PI * Math.sqrt((aUA * UA) ** 3 / GM) / DIA;
export function idadeNoPlaneta(nasc, agora, pDias) {
  const dias = (agora - nasc) / (DIA * 1e3), anos = dias / pDias, proximo = new Date(nasc.getTime() + Math.ceil(anos - 1e-9) * pDias * DIA * 1e3);
  return { anos, completos: Math.floor(anos), proximo, fracao: anos - Math.floor(anos) };
}
export function lerData(texto) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto || "");
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 15));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? d : null;
}
import { iluminada, nomeDaFase } from "./fases-da-lua.js?v=d8c2e96b95";
const $ = (id) => document.getElementById(id);
const sec = $("idade");
if (sec) {
  let atualizar = function() {
    const nasc = lerData(inp.value), agora = /* @__PURE__ */ new Date();
    if (!nasc || nasc > agora || nasc < lerData("1900-01-01")) {
      for (const tr of linhas) {
        tr.querySelector('[data-c="idade"]').textContent = "—";
        tr.querySelector('[data-c="prox"]').textContent = "—";
        tr.querySelector(".lb-barra span").style.width = "0";
      }
      $("anRes").textContent = inp.value ? "Escolha uma data de 1900 até hoje." : "Escolha uma data para ver os resultados.";
      $("anLua").textContent = "Escolha uma data acima.";
      $("anIlum").setAttribute("d", "");
      delete sec.dataset.calculado;
      return;
    }
    let menor = null;
    for (const tr of linhas) {
      const p = periodoDias(Number(tr.dataset.a), GM, UA), r = idadeNoPlaneta(nasc, agora, p);
      tr.querySelector('[data-c="idade"]').textContent = r.anos < 1 ? `${nf(r.anos * 100)}% de um ano` : `${nf(r.anos, r.anos < 10 ? 1 : 0)} ${r.anos < 2 ? "ano" : "anos"}`;
      tr.querySelector('[data-c="prox"]').textContent = fmt.format(r.proximo);
      tr.querySelector(".lb-barra span").style.width = (r.fracao * 100).toFixed(1) + "%";
      tr.dataset.anos = r.anos.toFixed(6);
      if (!menor || r.proximo < menor.data) menor = { data: r.proximo, nome: tr.querySelector("th").textContent };
    }
    $("anRes").textContent = `Seu próximo aniversário em algum planeta: em ${menor.nome}, em ${fmt.format(menor.data)}.`;
    sec.dataset.calculado = "1";
    lua(nasc);
  }, lua = function(d) {
    const E = window.CelestiaEfemerides;
    if (!E) {
      $("anLua").textContent = "O motor de cálculo ainda não carregou.";
      return;
    }
    const il = E.iluminacao("lua", d), Eq = Math.acos(1 - 2 * il.fracao) * 180 / Math.PI, Edes = il.crescendo ? Eq : 360 - Eq;
    $("anIlum").setAttribute("d", iluminada(Edes, 50, "sul"));
    $("anLua").textContent = `Em ${fmt.format(d)}, ao meio-dia: ${nomeDaFase(Edes).replace(/^(Quarto|Crescente|Minguante)/, (m) => m.toLowerCase())}, ${nf(il.fracao * 100)}% iluminada, ${il.crescendo ? "crescendo" : "minguando"}.`;
  };
  const GM = Number(sec.dataset.gm), UA = Number(sec.dataset.ua), inp = $("anData");
  const nf = (x, d = 0) => x.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
  const fmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" });
  const hoje = /* @__PURE__ */ new Date();
  inp.max = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(hoje);
  const ano = (d) => d < 1e3 ? `${nf(d)} dias` : `${nf(d / 365.25, d < 3650 ? 1 : 0)} anos da Terra`;
  const linhas = [...sec.querySelectorAll("tbody tr")];
  for (const tr of linhas) tr.querySelector('[data-c="ano"]').textContent = ano(periodoDias(Number(tr.dataset.a), GM, UA));
  inp.addEventListener("input", atualizar);
  inp.addEventListener("change", atualizar);
  if (inp.value) atualizar();
}
