export function numeroDoDia(d) {
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
}
const mdc = (a, b) => {
  while (b) [a, b] = [b, a % b];
  return a;
};
export function doDia(dia, n) {
  let passo = Math.max(1, Math.round(n * 0.382));
  while (mdc(passo, n) !== 1) passo++;
  return (dia * passo % n + n) % n;
}
export function rodada(ids, certas, n, sorte) {
  const mexer = (l) => {
    const v = [...l];
    for (let i = v.length - 1; i > 0; i--) {
      const j = Math.floor(sorte() * (i + 1));
      [v[i], v[j]] = [v[j], v[i]];
    }
    return v;
  };
  return [...mexer(ids.filter((i) => !certas.includes(i))), ...mexer(ids.filter((i) => certas.includes(i)))].slice(0, n);
}
export function comJornada(f) {
  if (window.CelestiaJornada) f(window.CelestiaJornada);
  else document.addEventListener("celestia-jornada", () => f(window.CelestiaJornada), { once: true });
}
export function preparar(q, aoResponder) {
  const ops = [...q.querySelectorAll(".jo-op")], exp = q.querySelector(".jo-exp"), ver = q.querySelector(".jo-ver"), certa = +q.dataset.certa;
  exp.hidden = true;
  exp.querySelector(".jo-certa").hidden = true;
  ops.forEach((b, i) => b.addEventListener("click", () => {
    if (q.dataset.feita) return;
    q.dataset.feita = "1";
    const ok = i === certa;
    ops.forEach((o, j) => {
      o.setAttribute("aria-disabled", "true");
      if (j === certa) {
        o.classList.add("jo-boa");
        o.append(" ✓");
      } else if (j === i) {
        o.classList.add("jo-ruim");
        o.append(" ✗");
      }
    });
    ver.textContent = ok ? "Isso mesmo!" : `Não foi dessa vez. A resposta é: ${ops[certa].textContent.replace(" ✓", "")}.`;
    exp.hidden = false;
    exp.open = true;
    exp.querySelector("summary").textContent = "Por quê?";
    aoResponder(q.dataset.quiz, ok);
  }));
}
export function limpar(q) {
  delete q.dataset.feita;
  for (const o of q.querySelectorAll(".jo-op")) {
    o.removeAttribute("aria-disabled");
    o.classList.remove("jo-boa", "jo-ruim");
    o.textContent = o.textContent.replace(/ [✓✗]$/, "");
  }
  q.querySelector(".jo-ver").textContent = "";
  const e = q.querySelector(".jo-exp");
  e.open = false;
  e.hidden = true;
}
