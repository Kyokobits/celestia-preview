const $ = (id) => document.getElementById(id);
const n = (v, c = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
const RAD = Math.PI / 180, DEG = 180 / Math.PI;
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export function daData(lambdaJ2000, anos) {
  return ((lambdaJ2000 + 1.3968878 * anos / 100) % 360 + 360) % 360;
}
export function declinacao(lambda, eps) {
  return Math.asin(Math.sin(eps * RAD) * Math.sin(lambda * RAD)) * DEG;
}
export function duracaoDia(lat, dec, h0 = -0.833) {
  const c = (Math.sin(h0 * RAD) - Math.sin(lat * RAD) * Math.sin(dec * RAD)) / (Math.cos(lat * RAD) * Math.cos(dec * RAD));
  return c <= -1 ? 24 : c >= 1 ? 0 : 2 * Math.acos(c) * DEG / 15;
}
export function alturaMeioDia(lat, dec) {
  return 90 - Math.abs(lat - dec);
}
export function energiaDia(lat, dec, r, S0) {
  const c = -Math.tan(lat * RAD) * Math.tan(dec * RAD), H = c <= -1 ? Math.PI : c >= 1 ? 0 : Math.acos(c);
  return S0 / (r * r) * 24 / Math.PI * (H * Math.sin(lat * RAD) * Math.sin(dec * RAD) + Math.cos(lat * RAD) * Math.cos(dec * RAD) * Math.sin(H)) / 1e3;
}
const hm = (h) => {
  const m = Math.round(h * 60);
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`;
};
function iniciar() {
  const E = window.CelestiaEfemerides, sec = $("simulador");
  if (!sec || !$("esCena") || !E) return;
  const d = sec.dataset, S0 = +d.irradiancia, EPS0 = +d.obliquidade, UA_KM = 1495978707e-1;
  const ano = (/* @__PURE__ */ new Date()).getUTCFullYear(), BIS = ano % 4 === 0 && ano % 100 !== 0 || ano % 400 === 0, DIAS = BIS ? 366 : 365;
  sec.dataset.ano = String(ano);
  $("esData").max = String(DIAS - 1);
  const instante = (i) => new Date(Date.UTC(ano, 0, 1 + i, 15));
  const SOL = Array.from({ length: DIAS }, (_, i) => {
    const t = E.heliocentricaEcliptica("terra", instante(i));
    return { lambda: daData(t.longitude + 180, (+instante(i) - Date.UTC(2e3, 0, 1, 12)) / 315576e5), r: t.distancia_ua };
  });
  let dia = +$("esData").value, pos = dia, eps = EPS0, lat = 0, parado = true, ultimo = 0;
  const fmtData = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" });
  const ES = E.estacoes(ano), INICIOS = [["equinocio_marco", "outono", "primavera"], ["solsticio_junho", "inverno", "verão"], ["equinocio_setembro", "primavera", "outono"], ["solsticio_dezembro", "verão", "inverno"]];
  const comecaNoDia = (i) => INICIOS.find(([k]) => {
    const t = +ES[k], ini = Date.UTC(ano, 0, 1 + i, 3);
    return t >= ini && t < ini + 864e5;
  });
  const lugar = () => {
    const o = $("esLugar").selectedOptions[0];
    return { lat: +o.dataset.lat, nome: o.textContent };
  };
  const RX = 150, RY = 58, posTerra = (lam) => {
    const a = (lam + 180 - 90) * RAD;
    return [RX * Math.cos(a), RY * Math.sin(a)];
  };
  const NS = "http://www.w3.org/2000/svg", meses = $("esMeses");
  for (const [lam, t] of [[0, "março"], [90, "junho"], [180, "setembro"], [270, "dezembro"]]) {
    const [x, y] = posTerra(lam), e = document.createElementNS(NS, "text");
    e.setAttribute("x", (x * 0.8).toFixed(1));
    e.setAttribute("y", (y === 0 ? 4 : y * 1.27 + 4).toFixed(1));
    e.textContent = t;
    meses.append(e);
  }
  function desenharOrbita(lambda) {
    const [x, y] = posTerra(lambda);
    $("esTerra").setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    const a = Math.atan2(-y, -x), pts = [];
    for (let k = 0; k <= 16; k++) {
      const b = a + Math.PI / 2 + k * Math.PI / 16;
      pts.push(`${(13 * Math.cos(b)).toFixed(2)} ${(13 * Math.sin(b)).toFixed(2)}`);
    }
    $("esNoite").setAttribute("d", "M" + pts.join("L") + "Z");
    const dx = Math.sin(eps * RAD), dy = -Math.cos(eps * RAD);
    $("esEixo").setAttribute("x1", (-dx * 20).toFixed(2));
    $("esEixo").setAttribute("y1", (-dy * 20).toFixed(2));
    $("esEixo").setAttribute("x2", (dx * 20).toFixed(2));
    $("esEixo").setAttribute("y2", (dy * 20).toFixed(2));
    $("esPolo").setAttribute("x", (-dx * 27).toFixed(2));
    $("esPolo").setAttribute("y", (-dy * 27 + 4).toFixed(2));
  }
  function desenharSolo(alt) {
    const W = 30, c = Math.cos(alt * RAD), s = Math.sin(alt * RAD);
    if (alt <= 0) {
      $("esFeixe").setAttribute("d", "");
      $("esEspalha").textContent = "O Sol não nasce neste dia";
      return;
    }
    const L = Math.min(W / s, 150), xb = 205, xa = xb - L, comp = Math.min(90, 95 / s);
    $("esFeixe").setAttribute("d", `M${xa.toFixed(1)} 105L${xb.toFixed(1)} 105L${(xb - c * comp).toFixed(1)} ${(105 - s * comp).toFixed(1)}L${(xa - c * comp).toFixed(1)} ${(105 - s * comp).toFixed(1)}Z`);
    $("esEspalha").textContent = alt > 89.5 ? "Sol a pino: luz mais concentrada" : `A mesma luz cobre ${n(1 / s, 2)} vezes mais chão`;
  }
  const SERIES = {
    dur: { max: 24, passo: 6, un: "h", f: (q, la) => duracaoDia(la, declinacao(q.lambda, eps)) },
    alt: { max: 90, passo: 30, un: "°", f: (q, la) => Math.max(0, alturaMeioDia(la, declinacao(q.lambda, eps))) },
    energia: { max: 14, passo: 2, un: "kWh/m²", f: (q, la) => energiaDia(la, declinacao(q.lambda, eps), q.r, S0) }
  };
  const GX = (i) => 50 + i / (DIAS - 1) * 570, GY = (v, m) => 200 - v / m * 180;
  function grafico() {
    const s = SERIES[$("esSerie").value], g = $("esGrade");
    g.textContent = "";
    const el = (tag, at, txt) => {
      const e = document.createElementNS(NS, tag);
      for (const k in at) e.setAttribute(k, at[k]);
      if (txt) e.textContent = txt;
      g.append(e);
    };
    for (let v = 0; v <= s.max; v += s.passo) {
      el("path", { d: `M50 ${GY(v, s.max).toFixed(1)}H620`, class: "lb-grade" });
      el("text", { x: 44, y: (GY(v, s.max) + 4).toFixed(1), "text-anchor": "end" }, `${n(v)} ${s.un}`);
    }
    for (let m = 0; m < 12; m++) {
      const i = Math.round((Date.UTC(ano, m, 1) - Date.UTC(ano, 0, 1)) / 864e5);
      el("text", { x: GX(i).toFixed(1), y: 222 }, MESES[m]);
    }
    $("esLinha").setAttribute("d", "M" + SOL.map((q, i) => `${GX(i).toFixed(1)} ${GY(s.f(q, lat), s.max).toFixed(1)}`).join("L"));
    pontoGrafico();
  }
  function pontoGrafico() {
    const s = SERIES[$("esSerie").value];
    $("esPonto").setAttribute("cx", GX(dia).toFixed(1));
    $("esPonto").setAttribute("cy", GY(s.f(SOL[dia], lat), s.max).toFixed(1));
  }
  function atualizar() {
    const q = SOL[dia], dec = declinacao(q.lambda, eps), alt = alturaMeioDia(lat, dec), L = lugar();
    $("esDataV").textContent = fmtData.format(instante(dia));
    $("esData").setAttribute("aria-valuetext", fmtData.format(instante(dia)));
    $("esIncV").textContent = `${n(eps, 1)}°`;
    $("esInc").setAttribute("aria-valuetext", `${n(eps, 1)} graus`);
    $("esDecl").textContent = `${n(Math.abs(dec), 1)}° ${dec >= 0 ? "norte" : "sul"}`;
    $("esAlt").textContent = alt <= 0 ? "abaixo do horizonte" : `${n(alt, 1)}°${alt > 89.95 ? " (a pino)" : dec > lat ? ", ao norte" : ", ao sul"}`;
    $("esDur").textContent = hm(duracaoDia(lat, dec));
    $("esEnergia").textContent = `${n(energiaDia(lat, dec, q.r, S0), 1)} kWh/m²`;
    $("esDist").textContent = `${n(q.r * UA_KM / 1e6, 1)} milhões de km`;
    const est = (l) => {
      const sul = ["outono", "inverno", "primavera", "verão"][Math.floor(l / 90) % 4], norte = ["primavera", "verão", "outono", "inverno"][Math.floor(l / 90) % 4];
      return { sul, norte };
    };
    const e = est(q.lambda);
    const hoje = comecaNoDia(dia);
    $("esEstacao").textContent = eps < 0.05 ? `${L.nome}: sem inclinação, não há estações; só a pequena variação da distância ao Sol.` : hoje ? `${L.nome}, ${fmtData.format(instante(dia))}: começa o ${hoje[1]} no hemisfério sul (e o ${hoje[2]} no hemisfério norte).` : `${L.nome}, ${fmtData.format(instante(dia))}: ${e.sul} no hemisfério sul, ${e.norte} no hemisfério norte.`;
    desenharOrbita(q.lambda);
    desenharSolo(alt);
    pontoGrafico();
    $("esData").value = dia;
  }
  function quadro(t) {
    if (parado) {
      ultimo = 0;
      return;
    }
    if (ultimo) {
      pos = (pos + DIAS * Math.min(0.1, (t - ultimo) / 1e3) / 30) % DIAS;
      dia = Math.floor(pos);
    }
    ultimo = t;
    atualizar();
    requestAnimationFrame(quadro);
  }
  const tocar = (v) => {
    parado = !v;
    $("esTocar").textContent = parado ? "Tocar o ano" : "Pausar";
    if (!parado) {
      ultimo = 0;
      requestAnimationFrame(quadro);
    }
  };
  $("esTocar").addEventListener("click", () => tocar(parado));
  $("esData").addEventListener("input", () => {
    dia = pos = +$("esData").value;
    tocar(false);
    atualizar();
  });
  $("esLugar").addEventListener("change", () => {
    lat = lugar().lat;
    grafico();
    atualizar();
  });
  $("esInc").addEventListener("input", () => {
    eps = +$("esInc").value;
    grafico();
    atualizar();
  });
  $("esReal").addEventListener("click", () => {
    eps = EPS0;
    $("esInc").value = EPS0;
    grafico();
    atualizar();
  });
  $("esSerie").addEventListener("change", grafico);
  lat = lugar().lat;
  grafico();
  atualizar();
  sec.dataset.pronto = "1";
  const fmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "America/Sao_Paulo" });
  const es = ES, tb = $("dtTab");
  tb.textContent = "";
  for (const [k, nome, est] of [["equinocio_marco", "Equinócio de março", "Outono"], ["solsticio_junho", "Solstício de junho", "Inverno"], ["equinocio_setembro", "Equinócio de setembro", "Primavera"], ["solsticio_dezembro", "Solstício de dezembro", "Verão"]]) {
    const tr = document.createElement("tr");
    for (const v of [nome, est, fmt.format(es[k])]) {
      const td = document.createElement("td");
      td.textContent = v;
      tr.append(td);
    }
    tb.append(tr);
  }
  $("datas").dataset.ano = String(ano);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
else iniciar();
