export const MARCOS = [[0, 0, 0], [2, 45, 4828], [8.5, 113, 27358]];
export function subida(t) {
  const i = t <= 2 ? 1 : 2, [ta, ha, va] = MARCOS[i - 1], [tb, hb, vb] = MARCOS[i], f = (t - ta) / (tb - ta);
  return { altura: ha + (hb - ha) * f, velocidade: va + (vb - va) * f, foguetes: t < 2, tanque: t < 8.5 };
}
export function relogio(t) {
  const s = Math.round(t * 60);
  return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`;
}
const $ = (id) => document.getElementById(id);
const nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n });
const campo = $("oniTempo");
function ler() {
  const t = +campo.value / 60, s = subida(t), txt = relogio(t);
  $("oniTempoV").textContent = txt;
  campo.setAttribute("aria-valuetext", txt);
  $("oniNave").setAttribute("transform", `translate(${(90 + s.velocidade / 27358 * 420).toFixed(1)} ${(232 - s.altura / 120 * 190).toFixed(1)}) rotate(${(t / 8.5 * 70).toFixed(1)})`);
  $("oniFog").toggleAttribute("hidden", !s.foguetes);
  $("oniTan").toggleAttribute("hidden", !s.tanque);
  const oque = t === 0 ? "Tudo pronto para a decolagem: nave, tanque e dois foguetes laterais." : s.foguetes ? "Os dois foguetes laterais fazem quase toda a força." : t < 2.2 ? "Os foguetes laterais acabam de se soltar. Eles descem de paraquedas e voltam a ser usados." : s.tanque ? "Sem os foguetes laterais, a nave segue com os três motores, bebendo o combustível do tanque laranja." : "Os motores param e o tanque se solta. A nave chegou ao espaço!";
  $("oniRes").textContent = `${txt} depois da decolagem: cerca de ${nf(s.altura)} km de altura, a ${nf(Math.round(s.velocidade / 100) * 100)} km/h. ${oque}`;
}
campo.addEventListener("input", ler);
ler();
for (const b of document.querySelectorAll("#oniMarcos button")) b.addEventListener("click", () => {
  campo.value = b.dataset.seg;
  ler();
});
