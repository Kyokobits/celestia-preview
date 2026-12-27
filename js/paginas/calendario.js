export const diasNoMes = (ano, mes) => new Date(Date.UTC(ano, mes, 0)).getUTCDate();
export const primeiroDia = (ano, mes) => new Date(Date.UTC(ano, mes - 1, 1)).getUTCDay();
const NOME_ESTACAO = { equinocio_marco: "Equinócio de março: começa o outono", solsticio_junho: "Solstício de junho: começa o inverno", equinocio_setembro: "Equinócio de setembro: começa a primavera", solsticio_dezembro: "Solstício de dezembro: começa o verão" };
const NOME_FASE = { nova: "Lua nova", quarto_crescente: "Quarto crescente", cheia: "Lua cheia", quarto_minguante: "Quarto minguante" };
const NOME_ECLIPSE = { total: "total", anular: "anular", parcial: "parcial", penumbral: "penumbral" };
const NOME_PLANETA = { mercurio: "Mercúrio", venus: "Vênus", marte: "Marte", jupiter: "Júpiter", saturno: "Saturno" };
const OLHO_NU = ["mercurio", "venus", "marte", "jupiter", "saturno"];
export function proximaOposicao(E, p, d) {
  try {
    return E.oposicao(p, d);
  } catch (e) {
    if (e instanceof RangeError) return null;
    throw e;
  }
}
export const ENCONTRO_MAX = 1;
export function eventosDoMes(E, ini, fim, ob, chuvas = []) {
  const ev = [], dentro = (d) => d >= ini && d < fim;
  for (const c of chuvas) {
    const t = E.instanteLongitudeSolar(c.lambda, ini);
    if (dentro(t)) ev.push({ tipo: "chuva", nome: `Máximo das ${c.nome} (até ${c.zhr} meteoros por hora em céu perfeito)`, data: t, chuva: c.id });
  }
  for (const f of E.fases(ini, 8)) if (dentro(f.data)) ev.push({ tipo: "fase", fase: f.fase, nome: NOME_FASE[f.fase] || f.fase, data: f.data });
  for (const ano of /* @__PURE__ */ new Set([ini.getUTCFullYear(), new Date(+fim - 1).getUTCFullYear()])) {
    if (ano < 1900 || ano > 2100) continue;
    const s = E.estacoes(ano);
    for (const k of Object.keys(s)) if (dentro(s[k])) ev.push({ tipo: "estacao", nome: NOME_ESTACAO[k], data: s[k] });
  }
  for (const e of E.eclipsesSolares(ini, 2)) if (dentro(e.maximo)) {
    const l = E.eclipseSolarLocal(new Date(+e.maximo - 864e5 / 2), ob), aqui = l && Math.abs(l.maximo.data - e.maximo) < 864e5 / 4 && [l.inicio, l.maximo, l.fim].some((x) => x.altura_graus > 0);
    ev.push({ tipo: "eclipse-sol", nome: `Eclipse ${NOME_ECLIPSE[e.tipo] || e.tipo} do Sol`, data: e.maximo, eclipse: e.tipo, visivel: !!aqui, coberto: aqui ? l.coberto : 0, sol_no_maximo: aqui ? l.maximo.altura_graus > 0 : false });
  }
  for (const e of E.eclipsesLunares(ini, 2)) {
    if (!dentro(e.maximo)) continue;
    const h = E.posicao("lua", e.maximo, ob).altura_com_refracao_graus;
    ev.push({ tipo: "eclipse-lua", nome: `Eclipse ${NOME_ECLIPSE[e.tipo] || e.tipo} da Lua`, data: e.maximo, eclipse: e.tipo, visivel: h > 0, altura: h });
  }
  for (const p of ["marte", "jupiter", "saturno"]) {
    const t = proximaOposicao(E, p, ini);
    if (t && dentro(t)) ev.push({ tipo: "oposicao", nome: `Oposição de ${NOME_PLANETA[p]}: a noite toda no céu`, data: t, planeta: p });
  }
  for (let i = 0; i < OLHO_NU.length; i++) for (let j = i + 1; j < OLHO_NU.length; j++) {
    for (const c of E.conjuncoes(OLHO_NU[i], OLHO_NU[j], ini, fim)) if (c.separacao_graus <= ENCONTRO_MAX && dentro(c.data)) ev.push({ tipo: "encontro", nome: `${NOME_PLANETA[OLHO_NU[i]]} e ${NOME_PLANETA[OLHO_NU[j]]} a ${c.separacao_graus.toFixed(2).replace(".", ",")}° um do outro`, data: c.data, par: OLHO_NU[i] + "-" + OLHO_NU[j] });
  }
  return ev.sort((a, b) => a.data - b.data);
}
import { instanteLocal, deslocamentoMin, nomeUTC } from "./hora-local.js?v=49e22c62d6";
const $ = (id) => document.getElementById(id);
const CHUVAS = [...document.querySelectorAll("#caChuvas li")].map((li) => ({ id: li.dataset.chuva, nome: li.textContent, lambda: +li.dataset.lambda, zhr: +li.dataset.zhr }));
const sec = $("mes");
if (sec) {
  let hojeLocal = function(fuso) {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: fuso, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(/* @__PURE__ */ new Date()).filter((x) => x.type !== "literal").map((x) => [x.type, +x.value]));
    return p;
  };
  const E = window.CelestiaEfemerides;
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const ICONE = { nova: "●", quarto_crescente: "◑", cheia: "○", quarto_minguante: "◐" };
  const selM = $("caMes"), inA = $("caAno"), selC = $("caCidade");
  const cid = () => {
    const o = selC.selectedOptions[0];
    return { nome: o.textContent.replace(/ \(.*\)$/, ""), lat: +o.dataset.lat, lon: +o.dataset.lon, alt: +o.dataset.alt, fuso: o.dataset.fuso };
  };
  const quando = (d, fuso) => new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(d);
  const diaLocal = (d, fuso) => +new Intl.DateTimeFormat("en-US", { timeZone: fuso, day: "numeric" }).format(d);
  if (!E) $("caRes").textContent = "O motor de cálculo não carregou; recarregue a página.";
  else {
    let mostrar = function() {
      const ano = Math.round(+inA.value), mes = +selM.value, c = cid();
      if (!(ano >= 1900 && ano <= 2099)) {
        $("caRes").textContent = "Escolha um ano entre 1900 e 2099.";
        return;
      }
      const ini = instanteLocal(ano, mes, 1, 0, c.fuso), fim = mes === 12 ? instanteLocal(ano + 1, 1, 1, 0, c.fuso) : instanteLocal(ano, mes + 1, 1, 0, c.fuso);
      const ob = E.observador(c.lat, c.lon, c.alt), ev = eventosDoMes(E, ini, fim, ob, CHUVAS);
      const g = $("caGrade"), cab = [...g.querySelectorAll(".ce-sem")], hoje = hojeLocal(c.fuso);
      const cel = [];
      for (let i = 0; i < primeiroDia(ano, mes); i++) {
        const v = document.createElement("span");
        v.className = "ce-dia ce-vazio";
        cel.push(v);
      }
      for (let d = 1; d <= diasNoMes(ano, mes); d++) {
        const v = document.createElement("span");
        v.className = "ce-dia" + (hoje.year === ano && hoje.month === mes && hoje.day === d ? " ce-hoje" : "");
        const n = document.createElement("b");
        n.textContent = d;
        v.append(n);
        for (const e of ev.filter((x) => diaLocal(x.data, c.fuso) === d)) {
          const m = document.createElement("i");
          m.className = "ce-m ce-" + e.tipo;
          m.textContent = e.tipo === "fase" ? ICONE[e.fase] : e.tipo === "estacao" ? "✦" : e.tipo === "eclipse-sol" ? "☉" : e.tipo === "eclipse-lua" ? "☾" : e.tipo === "oposicao" ? "⊕" : e.tipo === "chuva" ? "✧" : "⁘";
          m.title = e.nome;
          v.append(m);
        }
        cel.push(v);
      }
      g.replaceChildren(...cab, ...cel);
      const lista = $("caLista");
      lista.replaceChildren(...(ev.length ? ev : [null]).map((e) => {
        const li = document.createElement("li");
        if (!e) {
          li.textContent = "Nenhum evento neste mês.";
          return li;
        }
        li.dataset.tipo = e.tipo;
        const t = document.createElement("time");
        t.dateTime = e.data.toISOString();
        t.textContent = quando(e.data, c.fuso);
        let extra = "";
        if (e.tipo === "eclipse-lua") {
          li.dataset.visivel = e.visivel ? "1" : "0";
          extra = e.visivel ? ` Visível em ${c.nome}: a Lua estará ${Math.round(e.altura)}° acima do horizonte no máximo.` : ` Não visível em ${c.nome}: a Lua estará abaixo do horizonte no máximo.`;
        }
        if (e.tipo === "eclipse-sol") {
          li.dataset.visivel = e.visivel ? "1" : "0";
          extra = !e.visivel ? ` Não visível em ${c.nome}.` : e.sol_no_maximo ? ` Em ${c.nome}, até ${Math.max(1, Math.round(e.coberto * 100))}% do Sol coberto.` : ` Em ${c.nome}, só uma parte, com o Sol nascendo ou se pondo.`;
        }
        li.append(t, document.createTextNode(` · ${e.nome}${e.tipo.startsWith("eclipse") ? " (máximo)" : ""}.${extra}`));
        return li;
      }));
      sec.dataset.eventos = ev.map((e) => e.tipo + (e.fase ? ":" + e.fase : "")).join(" ");
      $("caRes").textContent = `${MESES[mes - 1].replace(/^./, (x) => x.toUpperCase())} de ${ano}, horários de ${c.nome} (${nomeUTC(deslocamentoMin(c.fuso, new Date((+ini + +fim) / 2)))}): ${ev.length} ${ev.length === 1 ? "evento" : "eventos"}.`;
    };
    const h0 = hojeLocal(cid().fuso);
    if (h0.year >= 1900 && h0.year <= 2099) {
      inA.value = String(h0.year);
      selM.value = String(h0.month);
    }
    const mudar = (dm) => {
      let m = +selM.value + dm, a = Math.round(+inA.value);
      if (m < 1) {
        m = 12;
        a--;
      }
      if (m > 12) {
        m = 1;
        a++;
      }
      if (a < 1900 || a > 2099) return;
      selM.value = String(m);
      inA.value = String(a);
      mostrar();
    };
    $("caAnt").addEventListener("click", () => mudar(-1));
    $("caProx").addEventListener("click", () => mudar(1));
    for (const el of [selM, selC]) el.addEventListener("change", mostrar);
    inA.addEventListener("change", mostrar);
    mostrar();
  }
}
