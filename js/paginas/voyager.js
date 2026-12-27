export const SEG_POR_UA = 499.004783836;
export const KM_POR_UA = 1495978707e-1;
export const INICIO = Date.UTC(2026, 0, 1);
export const DIAS = 1795;
export const NETUNO_UA = 30.07;
export const FRONTEIRA = { "voyager-1": 121.6, "voyager-2": 119 };
export function juliana(dia) {
  return 24610415e-1 + dia;
}
export function posicao(nos, jd) {
  if (!(jd >= nos[0][0] && jd <= nos[nos.length - 1][0])) throw new RangeError("data fora do intervalo copiado do JPL");
  let i = 0;
  while (i < nos.length - 2 && jd > nos[i + 1][0]) i++;
  const a = nos[i], b = nos[i + 1], h = b[0] - a[0], s = (jd - a[0]) / h, s2 = s * s, s3 = s2 * s;
  return [1, 2, 3].map((k) => (2 * s3 - 3 * s2 + 1) * a[k] + (s3 - 2 * s2 + s) * h * a[k + 3] + (3 * s2 - 2 * s3) * b[k] + (s3 - s2) * h * b[k + 3]);
}
export function distancias(nos, jd, terra) {
  const [x, y, z] = posicao(nos, jd);
  return { sol: Math.hypot(x, y, z), terra: Math.hypot(x - terra.x, y - terra.y, z - terra.z) };
}
export function tempoLuz(ua) {
  const m = Math.round(ua * SEG_POR_UA / 60);
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}
import { prepararNave } from "./nave-3d.js?v=1913e50eac";
const $ = (id) => document.getElementById(id);
prepararNave();
const mapa = $("voyMapa"), E = window.CelestiaEfemerides;
if (mapa && !E) $("voyRes").textContent = "O motor de cálculo não carregou; a viagem, a energia e o disco continuam na página.";
if (mapa && E) {
  let mostrar = function() {
    parar();
    const n = +campo.value, dia = longa(dataDe(n));
    $("voyDiaV").textContent = dia;
    campo.setAttribute("aria-valuetext", dia);
    let des = "";
    for (const [id, nome, y] of NAVES) {
      const m = medir(id, n), v = n < DIAS ? medir(id, n + 1).terra - m.terra : m.terra - medir(id, n - 1).terra;
      atual[id] = m;
      const td = document.querySelector(`#voyTab tr[data-nave="${id}"]`).children;
      td[1].textContent = `${nf(m.terra * KM_POR_UA / 1e9, 2)} bilhões de km (${nf(m.terra, 1)} UA)`;
      td[2].textContent = tempoLuz(m.terra);
      td[3].textContent = `${nf(m.sol, 1)} UA`;
      td[4].textContent = `${v > 0 ? "mais longe" : "mais perto"}: ${nf(Math.abs(v) * KM_POR_UA / 1e6, 1)} milhão${Math.abs(v) * KM_POR_UA / 1e6 >= 2 ? "es" : ""} de km`.replace("milhãoes", "milhões");
      des += `<line class="up-eixo" x1="${X0}" x2="${X1}" y1="${y}" y2="${y}"/><circle class="ms-sol" cx="${X0}" cy="${y}" r="7"/><line class="ms-netuno" x1="${X(NETUNO_UA)}" x2="${X(NETUNO_UA)}" y1="${y - 12}" y2="${y + 12}"/><line class="ms-front" x1="${X(FRONTEIRA[id])}" x2="${X(FRONTEIRA[id])}" y1="${y - 20}" y2="${y + 20}"/><path class="ms-voy-n" d="M${X(m.sol).toFixed(1)} ${y - 7}l7 7l-7 7l-7 -7z"/><text class="up-t" x="${Math.min(X(m.sol), 640).toFixed(1)}" y="${y + (id === "voyager-1" ? -16 : 30)}" text-anchor="middle">${nome}</text>`;
    }
    des += `<text class="up-t" x="${X0}" y="112" text-anchor="middle">Sol</text><text class="up-t" x="${X(NETUNO_UA)}" y="112" text-anchor="middle">Netuno</text><text class="up-t" x="${X(120)}" y="112" text-anchor="middle">fronteira</text>`;
    for (let u = 0; u <= 150; u += 50) des += `<text class="up-t" x="${X(u)}" y="216" text-anchor="middle">${u}${u === 0 ? " UA" : ""}</text>`;
    $("voyDes").innerHTML = des;
    const a = atual["voyager-1"], b = atual["voyager-2"];
    $("voyMapaD").textContent = `Em ${dia}, a Voyager 1 está a ${nf(a.sol, 1)} UA do Sol e a Voyager 2, a ${nf(b.sol, 1)} UA. Netuno fica a cerca de 30 UA.`;
    $("voyRes").textContent = `Em ${dia}, um sinal da Terra leva ${tempoLuz(a.terra)} até a Voyager 1 e ${tempoLuz(b.terra)} até a Voyager 2. A resposta demora outro tanto.`;
  };
  const NAVES = [["voyager-1", "Voyager 1", 70], ["voyager-2", "Voyager 2", 150]];
  const NOS = Object.fromEntries(NAVES.map(([id]) => [id, JSON.parse(mapa.getAttribute("data-" + id))]));
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n, minimumFractionDigits: n });
  const X0 = 40, X1 = 690, MAX = 195, X = (ua) => X0 + ua / MAX * (X1 - X0);
  const campo = $("voyDia"), msg = $("voyMsg"), bt = $("voyMandar");
  const dataDe = (n) => new Date(INICIO + n * 864e5);
  const longa = (d) => `${d.getUTCDate() === 1 ? "1º" : d.getUTCDate()} de ${MESES[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
  const medir = (id, n) => distancias(NOS[id], juliana(n), E.heliocentrica("terra", dataDe(n)));
  const diaDeHoje = () => {
    const h = /* @__PURE__ */ new Date();
    return Math.round((Date.UTC(h.getFullYear(), h.getMonth(), h.getDate()) - INICIO) / 864e5);
  };
  let quadro = 0, atual = {};
  const parar = () => {
    cancelAnimationFrame(quadro);
    quadro = 0;
    msg.setAttribute("opacity", "0");
    bt.textContent = "Mandar uma mensagem";
  };
  campo.addEventListener("input", mostrar);
  const hoje = () => {
    const n = diaDeHoje();
    campo.value = Math.min(DIAS, Math.max(0, n));
    mostrar();
    if (n < 0 || n > DIAS) $("voyRes").textContent += " A data de hoje está fora do intervalo desta página; esta é a mais próxima.";
  };
  $("voyHoje").addEventListener("click", hoje);
  bt.addEventListener("click", () => {
    if (quadro) {
      mostrar();
      return;
    }
    const d = atual["voyager-1"], x1 = X(d.sol), horas = d.terra * SEG_POR_UA / 3600, dura = horas / 4 * 1e3;
    const chegou = () => {
      mostrar();
      msg.setAttribute("cx", x1.toFixed(1));
      msg.setAttribute("opacity", "1");
      $("voyRes").textContent = `Chegou! Na vida real, a mensagem levaria ${tempoLuz(d.terra)} até a Voyager 1, e a resposta chegaria à Terra ${tempoLuz(2 * d.terra)} depois do envio.`;
    };
    if (RM) {
      chegou();
      return;
    }
    bt.textContent = "Parar";
    msg.setAttribute("opacity", "1");
    const t0 = performance.now();
    const passo = (t) => {
      const f = Math.max(0, (t - t0) / dura);
      if (f >= 1) {
        chegou();
        return;
      }
      msg.setAttribute("cx", (X(1) + (x1 - X(1)) * f).toFixed(1));
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
  });
  hoje();
}
