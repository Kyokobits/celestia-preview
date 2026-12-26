const sec = document.getElementById("cauda");
if (sec) {
  let kepler2 = function(Mm) {
    const m = (Mm % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    let E = m + 0.85 * e * (Math.sin(m) >= 0 ? 1 : -1);
    for (let i = 0; i < 60; i++) {
      const d = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E));
      E -= d;
      if (Math.abs(d) < 1e-12) break;
    }
    return E;
  }, desenhar2 = function(forcar) {
    const E = kepler2(M), [x, y] = pos(E), r = a * (1 - e * Math.cos(E));
    el.nuc.setAttribute("cx", x.toFixed(2));
    el.nuc.setAttribute("cy", y.toFixed(2));
    const ux = x - sx, uy = y, d = Math.hypot(ux, uy) || 1, L = Math.min(55, 40 / (r * r));
    const vx = -a * Math.sin(E), vy = -b * Math.cos(E), vd = Math.hypot(vx, vy) || 1;
    if (L < 0.6) {
      el.ions.setAttribute("d", "");
      el.poeira.setAttribute("d", "");
    } else {
      const ix = x + ux / d * L, iy = y + uy / d * L;
      el.ions.setAttribute("d", `M${x.toFixed(2)} ${y.toFixed(2)}L${ix.toFixed(2)} ${iy.toFixed(2)}`);
      const cx = x + ux / d * L * 0.5 - vx / vd * L * 0.25, cy = y + uy / d * L * 0.5 - vy / vd * L * 0.25;
      const px = x + ux / d * L * 0.8 - vx / vd * L * 0.45, py = y + uy / d * L * 0.8 - vy / vd * L * 0.45;
      el.poeira.setAttribute("d", `M${x.toFixed(2)} ${y.toFixed(2)}Q${cx.toFixed(2)} ${cy.toFixed(2)} ${px.toFixed(2)} ${py.toFixed(2)}`);
    }
    const agora = performance.now();
    if (forcar || agora - mostrado > 150) {
      el.r.textContent = `${n(r, r < 10 ? 2 : 1)} UA (${n(r * UA / 1e6, 0)} milhões de km)`;
      el.v.textContent = `${n(V0 * Math.sqrt(2 / r - 1 / a), 1)} km/s`;
      const m = (M % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
      el.anos.textContent = n(m / (2 * Math.PI) * P, 1);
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
  var kepler = kepler2, desenhar = desenhar2, quadro = quadro2;
  const $ = (id) => document.getElementById(id);
  const GM = 13271244004127942e-5, UA = 1495978707e-1, V0 = Math.sqrt(GM / UA);
  const VOLTA = 30, NS = "http://www.w3.org/2000/svg";
  const a = +sec.dataset.a, e = +sec.dataset.e, P = +sec.dataset.per / 365.25, b = a * Math.sqrt(1 - e * e);
  const k = Math.min(250 / (2 * a), 130 / (2 * b)), x0 = 52 - a * k, sx = x0 + a * e * k;
  let parado = matchMedia("(prefers-reduced-motion: reduce)").matches;
  try {
    if (localStorage.getItem("celestia-anim") === "parado") parado = true;
  } catch (er) {
  }
  let M = 2 * Math.PI - 0.06, ultimo = 0, visivel = true, mostrado = 0;
  const n = (v, c) => v.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
  const el = { orb: $("cmOrb"), nuc: $("cmNuc"), ions: $("cmIons"), poeira: $("cmPoeira"), ref: $("cmRef"), r: $("cmR"), v: $("cmV"), anos: $("cmAnos"), tocar: $("cmTocar") };
  const pos = (E) => [x0 + a * Math.cos(E) * k, -b * Math.sin(E) * k];
  el.orb.setAttribute("d", `M${(x0 + a * k).toFixed(2)} 0A${(a * k).toFixed(2)} ${(b * k).toFixed(2)} 0 1 0 ${(x0 - a * k).toFixed(2)} 0A${(a * k).toFixed(2)} ${(b * k).toFixed(2)} 0 1 0 ${(x0 + a * k).toFixed(2)} 0Z`);
  for (const [nome, r] of [["Terra", 1.00000261], ["Júpiter", 5.202887], ["Netuno", 30.06992276]]) {
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", sx.toFixed(2));
    c.setAttribute("cy", "0");
    c.setAttribute("r", (r * k).toFixed(2));
    const t = document.createElementNS(NS, "text");
    t.setAttribute("x", (sx - r * k * 0.71).toFixed(2));
    t.setAttribute("y", (-r * k * 0.71 - 2).toFixed(2));
    t.textContent = nome;
    el.ref.append(c, t);
  }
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
  $("cmPeri").addEventListener("click", () => {
    M = 2 * Math.PI - 6e-3;
    desenhar2(true);
  });
  new IntersectionObserver((es) => {
    const v = es[0].isIntersecting;
    if (v && !visivel) {
      visivel = true;
      rodar();
    } else visivel = v;
  }).observe($("cmCena"));
  desenhar2(true);
  rodar();
}
