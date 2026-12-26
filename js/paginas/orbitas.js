const $ = (id) => document.getElementById(id);
const sel = $("obCorpo");
if (sel) {
  let kepler2 = function(Mm, ee) {
    const m = (Mm % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    let E = ee < 0.8 ? m : m + 0.85 * ee * (Math.sin(m) >= 0 ? 1 : -1);
    for (let i = 0; i < 50; i++) {
      const d = (E - ee * Math.sin(E) - m) / (1 - ee * Math.cos(E));
      E -= d;
      if (Math.abs(d) < 1e-12) break;
    }
    return E;
  }, areas2 = function() {
    el.areas.replaceChildren();
    if (el.areasBt.getAttribute("aria-pressed") !== "true") return;
    const sx = a * e * k;
    for (let j = 0; j < 12; j++) {
      const pts = [[sx, 0]];
      for (let s = 0; s <= 10; s++) pts.push(pos(kepler2(2 * Math.PI * (j + s / 10) / 12, e)));
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", "M" + pts.map((q) => q[0].toFixed(2) + " " + q[1].toFixed(2)).join("L") + "Z");
      p.setAttribute("class", j % 2 ? "ob-fatia ob-fatia2" : "ob-fatia");
      el.areas.append(p);
    }
  }, escolher2 = function() {
    const o = sel.selectedOptions[0], teste = o.value === "teste";
    el.eCampo.hidden = !teste;
    a = +o.dataset.a;
    e = teste ? +el.eIn.value : +o.dataset.e;
    if (teste) el.eVal.textContent = n(e, 2);
    b = a * Math.sqrt(1 - e * e);
    k = Math.min(108 / a, 82 / b);
    el.elipse.setAttribute("d", `M${(a * k).toFixed(2)} 0A${(a * k).toFixed(2)} ${(b * k).toFixed(2)} 0 1 0 ${(-a * k).toFixed(2)} 0A${(a * k).toFixed(2)} ${(b * k).toFixed(2)} 0 1 0 ${(a * k).toFixed(2)} 0Z`);
    const sx = a * e * k;
    el.sol.setAttribute("cx", sx.toFixed(2));
    el.peri.setAttribute("transform", `translate(${(a * k).toFixed(2)} 0)`);
    el.afe.setAttribute("transform", `translate(${(-a * k).toFixed(2)} 0)`);
    const q = a * (1 - e), Q = a * (1 + e);
    el.q.textContent = `${n(q, cs(q))} UA`;
    el.ad.textContent = `${n(Q, cs(Q))} UA`;
    el.t.textContent = periodo();
    el.vq.textContent = `${n(vel(q), 1)} km/s`;
    el.va.textContent = `${n(vel(Q), 1)} km/s`;
    const nome = teste ? "Órbita de teste, a 1 UA do Sol" : o.textContent;
    el.resumo.textContent = `${nome}: excentricidade ${n(e, 3)}. A distância até o Sol vai de ${n(q, cs(q))} a ${n(Q, cs(Q))} UA, e a velocidade, de ${n(vel(Q), 1)} a ${n(vel(q), 1)} km/s.`;
    areas2();
    desenhar2(true);
  }, desenhar2 = function(forcar) {
    const E = kepler2(M, e), [x, y] = pos(E), sx = a * e * k;
    el.astro.setAttribute("cx", x.toFixed(2));
    el.astro.setAttribute("cy", y.toFixed(2));
    el.raio.setAttribute("x1", sx.toFixed(2));
    el.raio.setAttribute("y1", "0");
    el.raio.setAttribute("x2", x.toFixed(2));
    el.raio.setAttribute("y2", y.toFixed(2));
    const agora = performance.now();
    if (forcar || agora - mostrado > 150) {
      const r = a * (1 - e * Math.cos(E));
      el.agora.textContent = `${n(r, cs(r))} UA do Sol · ${n(vel(r), 1)} km/s`;
      mostrado = agora;
    }
  }, quadro2 = function(t) {
    if (parado || !visivel) {
      ultimo = 0;
      return;
    }
    if (ultimo) M += 2 * Math.PI * Math.min(0.1, (t - ultimo) / 1e3) / VOLTA;
    ultimo = t;
    desenhar2(false);
    requestAnimationFrame(quadro2);
  };
  var kepler = kepler2, areas = areas2, escolher = escolher2, desenhar = desenhar2, quadro = quadro2;
  const GM = 13271244004127942e-5, UA = 1495978707e-1, V0 = Math.sqrt(GM / UA);
  const VOLTA = 12;
  const NS = "http://www.w3.org/2000/svg";
  let parado = matchMedia("(prefers-reduced-motion: reduce)").matches;
  try {
    if (localStorage.getItem("celestia-anim") === "parado") parado = true;
  } catch (e2) {
  }
  const n = (v, c) => v.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
  const cs = (v) => v < 10 ? 2 : v < 100 ? 1 : 0;
  const el = {
    elipse: $("obElipse"),
    raio: $("obRaio"),
    sol: $("obSol"),
    astro: $("obAstro"),
    peri: $("obPeri"),
    afe: $("obAfe"),
    areas: $("obAreas"),
    q: $("obQ"),
    ad: $("obAd"),
    t: $("obT"),
    vq: $("obVq"),
    va: $("obVa"),
    agora: $("obAgora"),
    resumo: $("obResumo"),
    eIn: $("obE"),
    eCampo: $("obECampo"),
    eVal: $("obEVal"),
    tocar: $("obTocar"),
    areasBt: $("obAreasBtn")
  };
  let a = 1, e = 0, b = 1, k = 1, M = Math.PI / 3, ultimo = 0, visivel = true, mostrado = 0;
  const pos = (E) => [a * Math.cos(E) * k, -b * Math.sin(E) * k];
  const periodo = () => {
    const T = Math.pow(a, 1.5);
    return T < 1 ? `${n(T * 365.25, 0)} dias` : T < 10 ? `${n(T, 2)} anos` : `${n(T, T < 100 ? 1 : 0)} anos`;
  };
  const vel = (r) => V0 * Math.sqrt(2 / r - 1 / a);
  const rodar = () => {
    el.tocar.textContent = parado ? "Tocar" : "Pausar";
    if (!parado) {
      ultimo = 0;
      requestAnimationFrame(quadro2);
    }
  };
  el.tocar.addEventListener("click", () => {
    parado = !parado;
    rodar();
  });
  el.areasBt.addEventListener("click", () => {
    el.areasBt.setAttribute("aria-pressed", el.areasBt.getAttribute("aria-pressed") === "true" ? "false" : "true");
    areas2();
  });
  sel.addEventListener("change", escolher2);
  el.eIn.addEventListener("input", escolher2);
  new IntersectionObserver((es) => {
    const v = es[0].isIntersecting;
    if (v && !visivel) {
      visivel = true;
      rodar();
    } else visivel = v;
  }).observe($("obCena"));
  escolher2();
  rodar();
}
