import { rodada, comJornada, preparar, limpar } from "./jornada-comum.js?v=4fa9ac636a";
const $ = (id) => document.getElementById(id);
const qs = [...document.querySelectorAll("#joLista .jo-q")], porId = Object.fromEntries(qs.map((q) => [q.dataset.quiz, q]));
const temas = [...document.querySelectorAll("#joTemas button")], N = 5, certasAqui = [];
let tema = "", fila = [], pos = 0, acertos = 0, jornada = null;
comJornada((j) => {
  jornada = j;
});
const certas = () => jornada ? jornada.estado().certas : certasAqui;
for (const q of qs) preparar(q, (id, ok) => {
  if (ok) {
    acertos++;
    if (!certasAqui.includes(id)) certasAqui.push(id);
    if (jornada) jornada.mudar((e) => jornada.juntar(e.certas, id));
  }
  $("joProxima").textContent = pos + 1 < fila.length ? "Próxima pergunta" : "Ver como foi";
  $("joProxima").hidden = false;
});
function mostrar(focar) {
  for (const q of qs) q.hidden = q.dataset.quiz !== fila[pos];
  $("joAnda").textContent = `Pergunta ${pos + 1} de ${fila.length}`;
  $("joAnda").hidden = false;
  $("joFim").hidden = true;
  $("joProxima").hidden = true;
  $("joGuardar").hidden = true;
  if (focar) porId[fila[pos]].querySelector("h3").focus();
}
function comecar(focar) {
  const lista = qs.filter((q) => (!tema || q.dataset.tema === tema) && (!$("joFaceis").checked || q.dataset.nivel === "1")).map((q) => q.dataset.quiz);
  qs.forEach(limpar);
  fila = rodada(lista, certas(), N, Math.random);
  pos = 0;
  acertos = 0;
  mostrar(focar);
}
$("joProxima").addEventListener("click", () => {
  if (pos >= fila.length) {
    comecar(true);
    return;
  }
  pos++;
  if (pos < fila.length) {
    mostrar(true);
    return;
  }
  for (const q of qs) q.hidden = true;
  $("joAnda").hidden = true;
  $("joFim").hidden = false;
  $("joFimT").textContent = `Você acertou ${acertos} de ${fila.length}`;
  $("joFimP").textContent = acertos === fila.length ? "Todas! Que tal outro tema?" : "As que ficaram para trás voltam nas próximas rodadas. Vale rever a explicação e tentar de novo.";
  $("joProxima").textContent = "Outra rodada";
  $("joGuardar").hidden = !jornada || jornada.ativa();
  $("joFimT").focus();
});
for (const b of temas) b.addEventListener("click", () => {
  tema = b.dataset.tema;
  for (const o of temas) o.setAttribute("aria-pressed", String(o === b));
  comecar(false);
});
$("joFaceis").addEventListener("change", () => comecar(false));
$("joTemas").hidden = false;
$("joNivelC").hidden = false;
comecar(false);
