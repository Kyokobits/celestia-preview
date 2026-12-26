export const INICIO = 1955, FIM = 2027;
const bissexto = (a) => a % 4 === 0 && a % 100 !== 0 || a % 400 === 0;
export function anoFracao(s) {
  const [a, m, d] = s.split("-").map(Number), dias = bissexto(a) ? 366 : 365;
  const ini = Date.UTC(a, 0, 1);
  const t = d ? Date.UTC(a, m - 1, d) + 432e5 : (Date.UTC(a, m - 1, 1) + Date.UTC(a, m, 1)) / 2;
  return a + (t - ini) / (dias * 864e5);
}
export function posicao(ano) {
  return Math.min(1, Math.max(0, (ano - INICIO) / (FIM - INICIO)));
}
export function faixas(xs, min) {
  const ult = [];
  return xs.map((x) => {
    let f = 0;
    while (ult[f] !== void 0 && x - ult[f] < min) f++;
    ult[f] = x;
    return f;
  });
}
export function decada(s) {
  return Math.floor(Number(s.slice(0, 4)) / 10) * 10;
}
export function porDecada(lista) {
  const r = {};
  for (const m of lista) {
    const d = decada(m.data);
    r[d] = r[d] || {};
    r[d][m.destino] = (r[d][m.destino] || 0) + 1;
  }
  return r;
}
export function intervalo(a, b) {
  let [a1, m1, d1] = a.split("-").map(Number);
  const [a2, m2, d2] = b.split("-").map(Number);
  let anos = a2 - a1, meses = m2 - m1, dias = d2 - d1;
  if (dias < 0) {
    meses--;
    dias += new Date(Date.UTC(a2, m2 - 1, 0)).getUTCDate();
  }
  if (meses < 0) {
    anos--;
    meses += 12;
  }
  return { anos, meses, dias };
}
const $ = (id) => document.getElementById(id);
const sec = $("linha");
if (sec) {
  let visiveis = function() {
    const d = $("msDestino").value, a = $("msAgencia").value, t = $("msTripulada").checked;
    return dados.filter((m) => (!d || m.destino === d) && (!a || m.agencias.includes(a)) && (!t || m.tripulada));
  }, abrir = function(m, focar) {
    aberto = aberto === m ? null : m;
    for (const x of dados) {
      const sim = x === aberto;
      x.li.querySelector(".ms-b").setAttribute("aria-expanded", String(sim));
      x.li.querySelector(".ms-det").hidden = !sim;
      x.li.classList.toggle("ms-aberto", sim);
    }
    desenhar();
    if (focar && aberto) {
      aberto.li.scrollIntoView({ block: "nearest" });
      aberto.li.querySelector(".ms-b").focus();
    }
  }, desenhar = function() {
    const vis = visiveis();
    for (const m of dados) m.li.hidden = !vis.includes(m);
    if (aberto && !vis.includes(aberto)) abrir(aberto);
    $("msTicks").replaceChildren(...[1960, 1970, 1980, 1990, 2e3, 2010, 2020].flatMap((a) => {
      const x = X(posicao(a));
      const t = el("text", { class: "up-t", x, y: 190, "text-anchor": "middle" });
      t.textContent = String(a);
      return [el("line", { class: "up-tick", x1: x, x2: x, y1: 162, y2: 174 }), t];
    }));
    const xs = vis.map((m) => X(posicao(anoFracao(m.data)))), fx = faixas(xs, 14);
    $("msPontos").replaceChildren(...vis.map((m, i) => {
      const g = el("g", { class: `ms-p ms-d-${m.destino}${m === aberto ? " ms-p-sel" : ""}` });
      const c = el("circle", { cx: xs[i], cy: 152 - fx[i] * 16, r: m === aberto ? 7.5 : 5.5 });
      c.addEventListener("click", () => abrir(m, true));
      g.append(c);
      return g;
    }), ...aberto && vis.includes(aberto) ? (() => {
      const x = X(posicao(anoFracao(aberto.data))), t = el("text", { class: "up-nome", x: Math.min(690, Math.max(30, x)), y: 26, "text-anchor": x < 160 ? "start" : x > 560 ? "end" : "middle" });
      t.textContent = `${aberto.nome} (${aberto.data.slice(0, 4)})`;
      return [t];
    })() : []);
    $("msLinhaD").textContent = vis.length ? `${vis.length} missões de ${vis[0].data.slice(0, 4)} a ${vis[vis.length - 1].data.slice(0, 4)}: ` + vis.map((m) => `${m.nome}, ${m.data.slice(0, 4)}`).join("; ") + "." : "Nenhuma missão com esses filtros.";
    $("msConta").textContent = vis.length ? `Mostrando ${vis.length} de ${dados.length} missões.` : "Nenhuma missão desta seleção combina com esses filtros.";
    sec.dataset.visiveis = String(vis.length);
    decadas(vis);
  }, decadas = function(vis) {
    const cont = porDecada(vis), decs = [1950, 1960, 1970, 1980, 1990, 2e3, 2010, 2020];
    const max = Math.max(1, ...decs.map((d) => Object.values(cont[d] || {}).reduce((s, n) => s + n, 0)));
    const ordem = Object.keys(rotD), larg = 60, passo = 82, base = 220, alt = 180;
    const g = [];
    decs.forEach((d, i) => {
      const x = 44 + i * passo;
      let y = base;
      const c = cont[d] || {};
      for (const dest of ordem) {
        const n2 = c[dest] || 0;
        if (!n2) continue;
        const hh = n2 / max * alt;
        y -= hh;
        g.push(el("rect", { class: `ms-bar ms-d-${dest}`, x, y: y.toFixed(1), width: larg, height: hh.toFixed(1) }));
      }
      const tot = Object.values(c).reduce((s, n2) => s + n2, 0);
      const t = el("text", { class: "up-t", x: x + larg / 2, y: 246, "text-anchor": "middle" });
      t.textContent = `${d}s`;
      const n = el("text", { class: "up-t ms-n", x: x + larg / 2, y: (y - 6).toFixed(1), "text-anchor": "middle" });
      n.textContent = tot ? String(tot) : "";
      g.push(t, n);
    });
    $("msBarras").replaceChildren(...g);
    $("msDecD").textContent = decs.map((d) => {
      const c = cont[d] || {}, ks = Object.keys(c);
      return `Anos ${d}: ${ks.length ? ks.map((k) => `${c[k]} ${rotD[k]}`).join(", ") : "nenhuma"}`;
    }).join("; ") + ".";
    $("decadas").dataset.contagem = JSON.stringify(Object.fromEntries(decs.map((d) => [d, Object.values(cont[d] || {}).reduce((s, n) => s + n, 0)])));
  };
  const ns = "http://www.w3.org/2000/svg";
  const itens = [...document.querySelectorAll("#msLista li[data-missao]")];
  const dados = itens.map((li) => ({ li, id: li.dataset.missao, data: li.dataset.data, destino: li.dataset.destino, agencias: li.dataset.agencias.split(" "), tripulada: li.dataset.tripulada === "true", nome: li.querySelector(".ms-nome").textContent }));
  const rotD = Object.fromEntries([...$("msDestino").options].filter((o) => o.value).map((o) => [o.value, o.textContent]));
  const X = (f) => 24 + f * 672;
  const el = (n, at) => {
    const e = document.createElementNS(ns, n);
    for (const k in at) e.setAttribute(k, at[k]);
    return e;
  };
  let aberto = null;
  for (const m of dados) m.li.querySelector(".ms-b").addEventListener("click", () => abrir(m));
  for (const id of ["msDestino", "msAgencia", "msTripulada"]) $(id).addEventListener("change", desenhar);
  desenhar();
}
