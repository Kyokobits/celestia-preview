const sec = document.getElementById("ressonancia");
if (sec) {
  let kepler2 = function(M, e) {
    const m = (M % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    let E = m;
    for (let i = 0; i < 40; i++) {
      const d = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E));
      E -= d;
      if (Math.abs(d) < 1e-12) break;
    }
    return E;
  }, ponto2 = function(o, anos) {
    const E = kepler2(o.M0 + 2 * Math.PI * anos / o.T, o.e), x = o.a * (Math.cos(E) - o.e), y = o.a * Math.sqrt(1 - o.e * o.e) * Math.sin(E);
    const cO = Math.cos(o.om), sO = Math.sin(o.om), cW = Math.cos(o.w), sW = Math.sin(o.w), cI = Math.cos(o.i);
    return [(cO * cW - sO * sW * cI) * x + (-cO * sW - sO * cW * cI) * y, -((sO * cW + cO * sW * cI) * x + (-sO * sW + cO * cW * cI) * y)];
  }, desenhar2 = function() {
    for (const [c, o] of [[el.nep, NEP], [el.plu, PLU]]) {
      const [x, y] = ponto2(o, t);
      c.setAttribute("cx", x.toFixed(2));
      c.setAttribute("cy", y.toFixed(2));
    }
    el.vn.textContent = n(Math.floor(t / NEP.T));
    el.vp.textContent = n(Math.floor(t / PLU.T));
    el.anos.textContent = n(t);
  }, quadro2 = function(ts) {
    if (parado || !visivel) {
      ultimo = 0;
      return;
    }
    if (ultimo) t += NEP.T * Math.min(0.1, (ts - ultimo) / 1e3) / VOLTA_NEP;
    ultimo = ts;
    desenhar2();
    requestAnimationFrame(quadro2);
  };
  var kepler = kepler2, ponto = ponto2, desenhar = desenhar2, quadro = quadro2;
  const $ = (id) => document.getElementById(id);
  const RAD = Math.PI / 180, VOLTA_NEP = 6;
  const elem = (s) => {
    const [a, e, i, om, w] = s.split(",").map(Number);
    return { a, e, i: i * RAD, om: om * RAD, w: w * RAD };
  };
  const NEP = Object.assign(elem(sec.dataset.nep), { T: +sec.dataset.tn, M0: 0 }), PLU = Object.assign(elem(sec.dataset.plu), { T: +sec.dataset.tp, M0: Math.PI });
  let parado = matchMedia("(prefers-reduced-motion: reduce)").matches;
  try {
    if (localStorage.getItem("celestia-anim") === "parado") parado = true;
  } catch (er) {
  }
  let t = 0, ultimo = 0, visivel = true;
  const n = (v, c = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
  const el = { nep: $("kpNep"), plu: $("kpPlu"), vn: $("kpVn"), vp: $("kpVp"), anos: $("kpAnos"), tocar: $("kpTocar") };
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
  $("kpZerar").addEventListener("click", () => {
    t = 0;
    desenhar2();
  });
  new IntersectionObserver((es) => {
    const v = es[0].isIntersecting;
    if (v && !visivel) {
      visivel = true;
      rodar();
    } else visivel = v;
  }).observe($("kpCena"));
  desenhar2();
  rodar();
}
