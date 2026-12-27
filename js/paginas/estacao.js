export const GM = 398600.44, RAIO = 6371;
export const ALTURA = 402, VOLTA = 90;
export const MORADORES = Date.UTC(2e3, 10, 2);
export function parteNaSombra(h) {
  return Math.asin(RAIO / (RAIO + h)) / Math.PI;
}
export function aBordo(min) {
  const f = min / VOLTA - Math.floor(min / VOLTA);
  return { amanheceres: Math.floor(min / VOLTA) + 1, sol: f < 1 - parteNaSombra(ALTURA), fracao: f };
}
export function gravidade(h) {
  return (RAIO / (RAIO + h)) ** 2;
}
export function velocidade(h) {
  return Math.sqrt(GM / (RAIO + h));
}
export function dias(de, ate) {
  return Math.floor((ate - de) / 864e5);
}
const $ = (id) => document.getElementById(id);
const nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n, minimumFractionDigits: n });
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
function moradores() {
  const n = dias(MORADORES, Date.now());
  if (n < 0) return;
  $("issDias").textContent = `Contando até hoje, são ${nf(n)} dias seguidos com gente a bordo, mais de ${nf(Math.floor(n / 365.25))} anos.`;
  $("issDias").hidden = false;
}
function umDia() {
  const campo = $("issHora"), bt = $("issPassar"), m = parteNaSombra(ALTURA) * Math.PI, R = 130 * (RAIO + ALTURA) / RAIO;
  let quadro = 0;
  const mostrar = (min) => {
    const s = aBordo(min), a = m + 2 * Math.PI * s.fracao, hh = Math.floor(min / 60), mm = Math.floor(min % 60), hora = `${hh} h ${String(mm).padStart(2, "0")} min`;
    $("issHoraV").textContent = hora;
    campo.setAttribute("aria-valuetext", hora);
    $("issPonto").setAttribute("cx", (180 + R * Math.cos(a)).toFixed(2));
    $("issPonto").setAttribute("cy", (160 - R * Math.sin(a)).toFixed(2));
    $("issPonto").classList.toggle("ms-iss-noite", !s.sol);
    $("issRes").textContent = `Depois de ${hora}, o Sol já nasceu ${s.amanheceres} ${s.amanheceres === 1 ? "vez" : "vezes"}. Agora a Estação está ${s.sol ? "no sol" : "na sombra da Terra"}.`;
  };
  const parar = () => {
    cancelAnimationFrame(quadro);
    quadro = 0;
    bt.textContent = "Passar o dia";
    $("issRes").setAttribute("role", "status");
  };
  const ir = (min) => {
    campo.value = String(Math.round(min));
    mostrar(min);
  };
  campo.addEventListener("input", () => {
    parar();
    mostrar(+campo.value);
  });
  bt.addEventListener("click", () => {
    if (quadro) {
      parar();
      return;
    }
    if (RM) {
      ir(1439);
      return;
    }
    const de = +campo.value >= 1439 ? 0 : +campo.value, t0 = performance.now();
    bt.textContent = "Parar";
    $("issRes").removeAttribute("role");
    const passo = (t) => {
      const min = de + Math.max(0, t - t0) / 1e3 * 40;
      if (min >= 1439) {
        parar();
        ir(1439);
        return;
      }
      ir(min);
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
  });
  mostrar(+campo.value);
}
function flutuar() {
  const campo = $("issAlt");
  const ler = () => {
    const h = +campo.value, g = gravidade(h) * 100, txt = `${nf(h)} km`;
    $("issAltV").textContent = txt;
    campo.setAttribute("aria-valuetext", txt);
    $("issBarra").setAttribute("width", (g / 100 * 300).toFixed(1));
    $("issPct").textContent = `${nf(g, 1)}%`;
    $("issGravRes").textContent = h === 0 ? "No chão, a gravidade é 100%: a que você sente agora." : `A ${txt} de altura, a gravidade ainda é ${nf(g, 1)}% da nossa. Para ficar em órbita aí, é preciso andar a ${nf(velocidade(h), 1)} km por segundo.`;
  };
  campo.addEventListener("input", ler);
  ler();
}
moradores();
umDia();
flutuar();
