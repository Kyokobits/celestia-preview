export function melhorMomento(E, e, o) {
  if (e.maximo.altura_graus > 0) return { data: e.maximo.data, coberto: e.coberto, altura: e.maximo.altura_graus };
  let m = null;
  for (let t = +e.inicio.data; t <= +e.fim.data; t += 6e4) {
    const d = new Date(t), h = E.posicao("sol", d, o).altura_com_refracao_graus;
    if (h <= 0) continue;
    const c = E.solELua(d, o).coberto;
    if (c > 0 && (!m || c > m.coberto)) m = { data: d, coberto: c, altura: h };
  }
  return m;
}
export function proximos(E, ini, o, quantos, quais = "todos") {
  const p = procurar(E, ini, o, quantos, quais);
  let x = p.next();
  while (!x.done) x = p.next();
  return x.value;
}
export function* procurar(E, ini, o, quantos, quais = "todos") {
  const r = [], fim = new Date(E.FAIXA.fim), DIA = 864e5;
  if (quais !== "lua") for (let d = ini; r.length < quantos; ) {
    const e = E.eclipseSolarLocal(d, o);
    if (!e) break;
    const m = melhorMomento(E, e, o);
    if (m) r.push({ astro: "sol", tipo: m.data === e.maximo.data ? e.tipo : "parcial", data: m.data, coberto: m.coberto, altura: m.altura, e });
    d = new Date(+e.maximo.data + 5 * DIA);
    if (d > fim) break;
    yield;
  }
  if (quais !== "sol") for (let d = ini, n = 0; n < quantos; ) {
    const e = E.fasesEclipseLunar(d);
    if (!e) break;
    const h = (x) => E.posicao("lua", x, o).altura_com_refracao_graus, f = e.total || e.parcial || e.penumbra;
    if ([e.maximo, f.inicio, f.fim].some((x) => h(x) > 0)) {
      r.push({ astro: "lua", tipo: e.tipo, data: e.maximo, altura: h(e.maximo), e });
      n++;
    }
    d = new Date(+e.maximo + 5 * DIA);
    if (d > fim) break;
    yield;
  }
  return r.sort((a, b) => a.data - b.data).slice(0, quantos);
}
export function porcento(f, total) {
  return total ? 100 : Math.min(99, Math.max(1, Math.round(f * 100)));
}
export function mordida(f, r) {
  if (f <= 0) return "";
  if (f >= 0.999) return `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}Z`;
  const area = (s) => (2 * Math.acos(s / 2) - s / 2 * Math.sqrt(4 - s * s)) / Math.PI;
  let a = 0, b = 2;
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (area(m) > f) a = m;
    else b = m;
  }
  const x = a / 2 * r, y = Math.sqrt(r * r - x * x);
  return `M${x.toFixed(2)} ${(-y).toFixed(2)}A${r} ${r} 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}A${r} ${r} 0 0 1 ${x.toFixed(2)} ${(-y).toFixed(2)}Z`;
}
import { instanteLocal } from "./hora-local.js?v=49e22c62d6";
const $ = (id) => document.getElementById(id);
if ($("ebLista")) {
  const E = window.CelestiaEfemerides;
  const TIPO = { total: "total", anular: "anular", parcial: "parcial", penumbral: "penumbral" }, sel = $("ebCidade");
  const dados = (o) => ({ id: o.value, nome: o.textContent.replace(/ \(.*\)$/, ""), lat: +o.dataset.lat, lon: +o.dataset.lon, alt: +o.dataset.alt, fuso: o.dataset.fuso });
  const lugar = (c) => E.observador(c.lat, c.lon, c.alt);
  const fmt = (op, d, fuso) => new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, ...op }).format(d);
  const dia = (d, f) => fmt({ day: "numeric", month: "long", year: "numeric" }, d, f), hora = (d, f) => fmt({ hour: "2-digit", minute: "2-digit" }, d, f);
  const el = (tag, txt, cls) => {
    const e = document.createElement(tag);
    if (txt !== void 0) e.textContent = txt;
    if (cls) e.className = cls;
    return e;
  };
  const svg = (tag, at, txt) => {
    const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in at) e.setAttribute(k, at[k]);
    if (txt) e.textContent = txt;
    return e;
  };
  let itens = [], atual = null, cid = null;
  if (!E) $("ebRes").textContent = "O motor de cálculo não carregou; recarregue a página.";
  else {
    let escolher = function(i) {
      atual = itens[i];
      const f = cid.fuso, sol = atual.astro === "sol", e = atual.e;
      $("ebLista").querySelectorAll(".ce-item").forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
      $("ebNome").textContent = `${dia(atual.data, f)}, em ${cid.nome}: ${resumo(atual)}.`;
      $("ebSol").hidden = !sol;
      $("ebLua").hidden = sol;
      $("como").dataset.astro = atual.astro;
      const linha = (nome, d, h) => el("li", `${nome}: ${hora(d, f)}${h > 0 ? "" : sol ? " (Sol abaixo do horizonte)" : " (Lua abaixo do horizonte)"}`);
      if (sol) {
        const r = $("ebHora");
        r.max = String(Math.round((e.fim.data - e.inicio.data) / 6e4));
        r.value = String(Math.round((atual.data - e.inicio.data) / 6e4));
        $("ebContatos").replaceChildren(...[["Começa", e.inicio], ["Fase central começa", e.centro_inicio], ["Máximo", e.maximo], ["Fase central termina", e.centro_fim], ["Termina", e.fim]].filter((x) => x[1]).map(([n, x]) => linha(n, x.data, x.altura_graus)));
        desenhar();
      } else fasesLua(e, linha);
      capitais();
    }, desenhar = function() {
      if (!atual || atual.astro !== "sol") return;
      const e = atual.e, m = +$("ebHora").value, exato = m === Math.round((atual.data - e.inicio.data) / 6e4), d = exato ? atual.data : new Date(+e.inicio.data + m * 6e4);
      const o = lugar(cid), v = E.solELua(d, o), h = E.posicao("sol", d, o).altura_com_refracao_graus, k = 27 / v.raio_sol_graus;
      $("ebL").setAttribute("r", (v.raio_lua_graus * k).toFixed(2));
      $("ebL").setAttribute("cx", (v.direita_graus * k).toFixed(2));
      $("ebL").setAttribute("cy", (-v.cima_graus * k).toFixed(2));
      $("ebHoraV").textContent = hora(d, cid.fuso);
      $("ebCob").textContent = v.coberto <= 0 ? "0%" : `${porcento(v.coberto, v.coberto >= 1)}%`;
      $("ebAlt").textContent = h > 0 ? `${Math.round(h)}°` : "abaixo do horizonte";
      $("como").dataset.coberto = v.coberto.toFixed(4);
    }, fasesLua = function(e, linha) {
      const alt = (d) => E.posicao("lua", d, lugar(cid)).altura_com_refracao_graus, L = $("ebLinha"), a = +e.penumbra.inicio, b = +e.penumbra.fim, x = (t) => (t - a) / (b - a) * 580 + 10;
      L.replaceChildren();
      for (const [c, fx, y] of [["pen", e.penumbra, 26], ["par", e.parcial, 26], ["tot", e.total, 26]]) if (fx) L.append(svg("rect", { class: "eb-" + c, x: x(+fx.inicio), y, width: x(+fx.fim) - x(+fx.inicio), height: 22, rx: 4 }));
      for (let t = a; t < b; t += 3e5) if (alt(new Date(t)) <= 0) L.append(svg("rect", { class: "eb-fora", x: x(t), y: 20, width: x(Math.min(b, t + 3e5)) - x(t) + 0.5, height: 34 }));
      L.append(svg("line", { class: "eb-max", x1: x(+e.maximo), x2: x(+e.maximo), y1: 16, y2: 58 }), svg("text", { x: 10, y: 72 }, hora(e.penumbra.inicio, cid.fuso)), svg("text", { x: x(+e.maximo), y: 12, "text-anchor": "middle" }, `máximo ${hora(e.maximo, cid.fuso)}`), svg("text", { x: 590, y: 72, "text-anchor": "end" }, hora(e.penumbra.fim, cid.fuso)));
      const li = [];
      for (const [n, fx] of [["penumbra", e.penumbra], ["sombra (fase parcial)", e.parcial], ["fase total", e.total]]) if (fx) li.push([+fx.inicio, linha(`Entra na ${n}`.replace("Entra na fase total", "Começa a fase total"), fx.inicio, alt(fx.inicio))], [+fx.fim, linha(`Sai da ${n}`.replace("Sai da fase total", "Termina a fase total"), fx.fim, alt(fx.fim))]);
      li.push([+e.maximo, linha("Máximo", e.maximo, alt(e.maximo))]);
      $("ebFases").replaceChildren(...li.sort((p, q) => p[0] - q[0]).map((p) => p[1]));
    };
    const agora = /* @__PURE__ */ new Date(), anoAgora = agora.getUTCFullYear();
    if (anoAgora >= 1900 && anoAgora <= 2095) $("ebAno").value = String(anoAgora);
    const resumo = (x) => x.astro === "sol" ? `Sol ${TIPO[x.tipo]}, ${porcento(x.coberto, x.tipo === "total")}% coberto` : `Lua ${TIPO[x.tipo]}${x.altura > 0 ? "" : " (só uma parte, perto do horizonte)"}`;
    let vez = 0, vezCap = 0;
    const respirar = () => new Promise((r) => {
      const c = new MessageChannel();
      c.port1.onmessage = () => {
        c.port1.close();
        r();
      };
      c.port2.postMessage(0);
    });
    async function emPassos(passos, valendo) {
      let t = performance.now();
      for (; ; ) {
        const x = passos.next();
        if (x.done) return x;
        if (performance.now() - t > 12) {
          await respirar();
          if (!valendo()) return false;
          t = performance.now();
        }
      }
    }
    async function listar(manter) {
      const minha = ++vez;
      const ano = Math.round(+$("ebAno").value), c = dados(sel.selectedOptions[0]);
      if (!(ano >= 1900 && ano <= 2095)) {
        $("ebRes").textContent = "Escolha um ano entre 1900 e 2095.";
        $("como").removeAttribute("aria-busy");
        return;
      }
      const ini = ano === anoAgora ? agora : instanteLocal(ano, 1, 1, 0, c.fuso);
      $("como").setAttribute("aria-busy", "true");
      const achados = await emPassos(procurar(E, ini, lugar(c), 10, $("ebTipo").value), () => minha === vez);
      if (!achados) return;
      const antes = atual && atual.data;
      cid = c;
      itens = achados.value;
      $("como").removeAttribute("aria-busy");
      $("ebRes").textContent = `${itens.length} próximos eclipses vistos de ${cid.nome}, a partir de ${ano === anoAgora ? "hoje" : ano}.`;
      const comFoco = $("ebLista").contains(document.activeElement) ? document.activeElement.dataset.dia : null;
      $("ebLista").replaceChildren(...itens.map((x, i) => {
        const li = el("li"), b = el("button", `${dia(x.data, cid.fuso)}: ${resumo(x)}`, "ce-item");
        b.type = "button";
        b.setAttribute("aria-pressed", "false");
        b.dataset.astro = x.astro;
        b.dataset.dia = x.data.toISOString().slice(0, 10);
        b.addEventListener("click", () => escolher(i));
        li.append(b, el("span", `${x.astro === "sol" ? "Melhor hora" : "Máximo"}: ${hora(x.data, cid.fuso)}, a ${Math.max(0, Math.round(x.altura))}° de altura`, "ce-info"));
        return li;
      }));
      if (!itens.length) return;
      const igual = manter && antes ? itens.findIndex((x) => Math.abs(x.data - antes) < 864e5) : -1;
      escolher(igual >= 0 ? igual : Math.max(0, itens.findIndex((x) => x.astro === "sol")));
      if (comFoco) ($("ebLista").querySelector(`[data-dia="${comFoco}"]`) || $("ebLista").querySelector('[aria-pressed="true"]')).focus({ preventScroll: true });
    }
    async function capitais() {
      const minha = ++vezCap, eu = cid.id, sol = atual.astro === "sol", ref = sol ? +atual.e.maximo.data : +atual.data;
      $("ebCol").textContent = sol ? "Sol coberto" : "Lua no máximo";
      $("ebMapaNome").textContent = `${sol ? "Eclipse do Sol" : "Eclipse da Lua"} de ${dia(atual.data, cid.fuso)}`;
      const quando = atual.data, linhas = [], fazer = function* () {
        for (const o of sel.options) {
          linhas.push(linhaDe(o));
          yield;
        }
      };
      const linhaDe = (o) => {
        const c = dados(o), ob = lugar(c);
        if (!sol) {
          const h = E.posicao("lua", quando, ob).altura_com_refracao_graus;
          return { c, f: 0, txt: h > 0 ? `a ${Math.round(h)}° de altura` : "abaixo do horizonte", quando: hora(quando, c.fuso), ordem: h };
        }
        const e = E.eclipseSolarLocal(new Date(ref - 864e5 / 2), ob), m = e && Math.abs(e.maximo.data - ref) < 864e5 / 2 ? melhorMomento(E, e, ob) : null, cheio = m && m.data === e.maximo.data;
        return m ? { c, f: m.coberto, txt: `${porcento(m.coberto, cheio && e.tipo === "total")}%${cheio && e.tipo !== "parcial" ? ` (${TIPO[e.tipo]})` : ""}`, quando: hora(m.data, c.fuso), ordem: m.coberto } : { c, f: 0, txt: "não visível", quando: "—", ordem: -1 };
      };
      if (!await emPassos(fazer(), () => minha === vezCap)) return;
      for (const l of linhas) {
        const g = $("ebMapa").querySelector(`[data-id="${l.c.id}"]`);
        g.querySelector(".eb-pc").setAttribute("d", mordida(l.f, 6.5));
        g.setAttribute("class", "eb-p" + (l.c.id === eu ? " eb-eu" : "") + (sol ? "" : l.ordem > 0 ? " eb-lua" : " eb-nao") + (sol && l.ordem < 0 ? " eb-nao" : ""));
      }
      $("ebTab").replaceChildren(...linhas.sort((a, b) => b.ordem - a.ordem).map((l) => {
        const tr = el("tr"), th = el("th", l.c.nome);
        th.scope = "row";
        if (l.c.id === eu) tr.className = "eb-minha";
        tr.dataset.id = l.c.id;
        tr.append(th, el("td", l.txt), el("td", l.quando));
        return tr;
      }));
    }
    sel.addEventListener("change", () => listar(true));
    $("ebAno").addEventListener("change", () => listar(false));
    $("ebTipo").addEventListener("change", () => listar(true));
    $("ebHora").addEventListener("input", desenhar);
    listar(false);
  }
}
