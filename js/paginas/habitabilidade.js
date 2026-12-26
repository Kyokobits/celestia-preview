export const zona = (L, dIn, dOut) => [dIn * Math.sqrt(L), dOut * Math.sqrt(L)];
export const luzRecebida = (L, d) => L / (d * d);
export function situacao(d, [a, b]) {
  return d < a ? "quente" : d > b ? "frio" : "zona";
}
const $ = (id) => document.getElementById(id);
const sec = $("zona");
if (sec) {
  let atualizar = function() {
    const L = exatoL ?? 10 ** Number(iL.value), d = exatoD ?? 10 ** Number(iD.value), z = zona(L, IN, OUT), s = situacao(d, z);
    $("zhLV").textContent = nf(L, casas(L) + 1);
    $("zhDV").textContent = `${nf(d, casas(d))} UA`;
    $("zhFaixa").textContent = `de ${nf(z[0], casas(z[0]))} a ${nf(z[1], casas(z[1]))} UA`;
    const luz = luzRecebida(L, d);
    $("zhLuz").textContent = nf(luz, luz < 0.1 ? 3 : 2);
    $("zhRes").textContent = TXT[s];
    sec.dataset.situacao = s;
    $("zhInt").setAttribute("r", R(z[0]).toFixed(1));
    $("zhZona").setAttribute("r", ((R(z[0]) + R(z[1])) / 2).toFixed(1));
    $("zhZona").setAttribute("stroke-width", Math.max(1.5, R(z[1]) - R(z[0])).toFixed(1));
    $("zhOrb").setAttribute("r", R(d).toFixed(1));
    $("zhPlaneta").setAttribute("cx", R(d).toFixed(1));
    $("zhPlaneta").setAttribute("class", "lb-zh-planeta lb-zh-s-" + s);
    $("zhEstrela").setAttribute("r", (5 + 3 * Math.log10(L * 10 + 1)).toFixed(1));
  };
  const IN = Number(sec.dataset.in), OUT = Number(sec.dataset.out), iL = $("zhL"), iD = $("zhD");
  const nf = (x, d = 0) => x.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: d });
  const R = (d) => Math.max(0, (Math.log10(d) + 2.3) / 3.4 * 140);
  const casas = (x) => x < 0.1 ? 3 : x < 10 ? 2 : 1;
  let exatoL = null, exatoD = null;
  const TXT = { quente: "Quente demais: perto demais da estrela, a água ferveria e escaparia.", zona: "Na zona habitável: a água poderia ficar líquida, se houver atmosfera adequada.", frio: "Frio demais: longe demais da estrela, a água congelaria." };
  iL.addEventListener("input", () => {
    exatoL = null;
    atualizar();
  });
  iD.addEventListener("input", () => {
    exatoD = null;
    atualizar();
  });
  for (const b of sec.querySelectorAll("[data-d]")) b.addEventListener("click", () => {
    exatoD = Number(b.dataset.d);
    exatoL = Number(b.dataset.l);
    iD.value = Math.log10(exatoD).toFixed(3);
    iL.value = Math.log10(exatoL).toFixed(2);
    atualizar();
  });
  atualizar();
}
