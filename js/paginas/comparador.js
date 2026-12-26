const selA = document.getElementById("cpA");
if (selA) {
  let circulo2 = function(cx, r, nome, cy) {
    const g = document.createElementNS(NS, "g");
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", cx.toFixed(2));
    c.setAttribute("cy", cy.toFixed(2));
    c.setAttribute("r", Math.max(r, 0.8).toFixed(2));
    const t = document.createElementNS(NS, "text");
    t.setAttribute("x", cx.toFixed(2));
    t.setAttribute("y", "204");
    t.textContent = nome;
    g.append(c, t);
    return g;
  }, mostrar2 = function() {
    const a = A[selA.value], b = A[selB.value];
    if (!a || !b) return;
    $("cpRes").hidden = false;
    const g = $("cpCirc");
    g.replaceChildren();
    const [gr, pq] = a.d >= b.d ? [a, b] : [b, a];
    let R = 88;
    const r0 = R * pq.d / gr.d;
    const larg = 2 * R + 2 * r0 + 30;
    if (larg > 380) R *= 380 / larg;
    const r = R * pq.d / gr.d, cy = 182 - R;
    const ladoA = a === gr, xG = ladoA ? 10 + R : 390 - R, xP = ladoA ? xG + R + 30 + Math.max(r, 3) : xG - R - 30 - Math.max(r, 3);
    g.append(circulo2(xG, R, gr.nome, cy), circulo2(xP, r, pq.nome, 182 - Math.max(r, 0.8)));
    g.lastChild.setAttribute("class", "cp-menor");
    g.firstChild.setAttribute("class", "cp-maior");
    const razao = gr.d / pq.d, lista = $("cpLista");
    lista.replaceChildren();
    const item = (t) => {
      const li = document.createElement("li");
      li.textContent = t;
      lista.append(li);
    };
    if (a === b) {
      $("cpFrase").textContent = `Os dois são ${com(a)}: escolha dois astros diferentes.`;
    } else {
      $("cpFrase").textContent = razao < 1.005 ? `${Ini(com(gr))} e ${com(pq)} têm quase o mesmo diâmetro.` : `O diâmetro ${de(gr)} é ${vezes(razao)} vezes o ${de(pq)}.`;
      const vol = Math.pow(razao, 3);
      if (vol >= 1.5) item(`Em volume, ${com(gr)} equivale a cerca de ${vol >= 100 ? n(Math.round(vol)) : n(vol, 1)} vezes ${com(pq)} (supondo esferas perfeitas).`);
      if (r < 1) item(`${Ini(com(pq))} fica pequeno demais para aparecer no desenho: o ponto marca só o lugar.`);
      if (a.g !== null && b.g !== null) item(`Gravidade na superfície, comparada com a da Terra: ${a.nome}, ${n(a.g, 2)} ×; ${b.nome}, ${n(b.g, 2)} ×.`);
    }
    item(`Diâmetros médios: ${a.nome}, ${n(a.d)} km; ${b.nome}, ${n(b.d)} km.`);
    $("cpNomeA").textContent = a.nome;
    $("cpFichaA").textContent = `${a.grupo}. ${a.ficha}`;
    $("cpNomeB").textContent = b.nome;
    $("cpFichaB").textContent = `${b.grupo}. ${b.ficha}`;
  };
  var circulo = circulo2, mostrar = mostrar2;
  const $ = (id) => document.getElementById(id);
  const selB = $("cpB"), NS = "http://www.w3.org/2000/svg";
  const n = (v, c = 0) => v.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
  const A = {};
  for (const tr of document.querySelectorAll("#cpTab tr[data-id]")) {
    const d = tr.dataset;
    A[d.id] = { id: d.id, nome: d.nome, d: +d.d, g: d.g === "" ? null : +d.g, grupo: d.grupo, ficha: d.ficha };
  }
  const ART = { sol: "o", terra: "a", lua: "a" };
  const com = (x) => (ART[x.id] ? ART[x.id] + " " : "") + x.nome;
  const de = (x) => (ART[x.id] ? ART[x.id] === "o" ? "do " : "da " : "de ") + x.nome;
  const Ini = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const vezes = (r) => r >= 100 ? n(r) : r >= 10 ? n(r, 1) : n(r, 2);
  selA.addEventListener("change", mostrar2);
  selB.addEventListener("change", mostrar2);
  $("cpTroca").addEventListener("click", () => {
    const t = selA.value;
    selA.value = selB.value;
    selB.value = t;
    mostrar2();
  });
  for (const bt of document.querySelectorAll("[data-par]")) bt.addEventListener("click", () => {
    const [x, y] = bt.dataset.par.split(",");
    selA.value = x;
    selB.value = y;
    mostrar2();
  });
  mostrar2();
}
