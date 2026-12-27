import { numeroDoDia, doDia, comJornada, preparar, limpar } from "./jornada-comum.js?v=4fa9ac636a";
const $ = (id) => document.getElementById(id);
const itens = (s) => [...document.querySelectorAll(s)];
const grupos = [itens("#desafio .jo-q"), itens("#curiosidade [data-dia]"), itens("#imagem [data-dia]")];
const hoje = /* @__PURE__ */ new Date(), H = numeroDoDia(hoje), PARA_TRAS = 60;
let atras = 0, jornada = null;
comJornada((j) => {
  jornada = j;
});
for (const q of grupos[0]) preparar(q, (id, ok) => {
  if (ok && jornada) jornada.mudar((e) => jornada.juntar(e.certas, id));
});
function mostrar() {
  grupos.forEach((l) => {
    const k = doDia(H - atras, l.length);
    l.forEach((x, i) => {
      x.hidden = i !== k;
    });
  });
  for (const q of grupos[0]) if (q.dataset.feita) limpar(q);
  const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - atras, 12), t = d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  $("joData").textContent = atras === 0 ? `Hoje, ${t}` : atras === 1 ? `Ontem, ${t}` : t.charAt(0).toUpperCase() + t.slice(1);
  $("joAntes").disabled = atras >= PARA_TRAS;
  $("joDepois").disabled = atras === 0;
}
$("joAntes").hidden = false;
$("joDepois").hidden = false;
$("joAntes").addEventListener("click", () => {
  atras++;
  mostrar();
});
$("joDepois").addEventListener("click", () => {
  atras--;
  mostrar();
});
mostrar();
