export const GM_TERRA = 398600.44, GM_LUA = 4902.8;
export const D = 384400, RAIO_TERRA = 6378, RAIO_LUA = 1737.4;
export const ALTURA_0 = 185;
export const DIRECAO = 230 * Math.PI / 180;
export const ENTRADA = 120;
export const V_MIN = 10860, V_MAX = 11020, DIAS_MAX = 20;
export const OMEGA = Math.sqrt((GM_TERRA + GM_LUA) / D ** 3);
const DT = D * GM_LUA / (GM_TERRA + GM_LUA), DL = D - DT;
export function corpos(t) {
  const c = Math.cos(OMEGA * t), s = Math.sin(OMEGA * t);
  return [-DT * c, -DT * s, DL * c, DL * s];
}
function derivada(t, s) {
  const [a, b, c, d] = corpos(t), x1 = s[0] - a, y1 = s[1] - b, x2 = s[0] - c, y2 = s[1] - d, r1 = Math.hypot(x1, y1) ** 3, r2 = Math.hypot(x2, y2) ** 3;
  return [s[2], s[3], -GM_TERRA * x1 / r1 - GM_LUA * x2 / r2, -GM_TERRA * y1 / r1 - GM_LUA * y2 / r2];
}
export function jacobi(t, s) {
  const [a, b, c, d] = corpos(t);
  return (s[2] ** 2 + s[3] ** 2) / 2 - OMEGA * (s[0] * s[3] - s[1] * s[2]) - GM_TERRA / Math.hypot(s[0] - a, s[1] - b) - GM_LUA / Math.hypot(s[0] - c, s[1] - d);
}
export function voo(v, precisao = 1) {
  const r0 = RAIO_TERRA + ALTURA_0, V = v / 1e3;
  let t = 0;
  let s = [-DT + r0 * Math.cos(DIRECAO), r0 * Math.sin(DIRECAO), -V * Math.sin(DIRECAO), V * Math.cos(DIRECAO) - DT * OMEGA];
  const c0 = jacobi(0, s), pts = [];
  let menor = Infinity, diaLua = 0, maior = 0, saiu = false, prox = 0, fim = "espaco", rt = r0;
  const soma = (k, q) => s.map((x, i) => x + k[i] * q);
  while (t < DIAS_MAX * 86400) {
    const [a2, b2, c2, d2] = corpos(t), rl = Math.hypot(s[0] - c2, s[1] - d2);
    rt = Math.hypot(s[0] - a2, s[1] - b2);
    if (t >= prox) {
      pts.push([t / 86400, s[0] - a2, s[1] - b2, c2 - a2, d2 - b2]);
      prox = t + 1800;
    }
    if (rl < menor) {
      menor = rl;
      diaLua = t / 86400;
    }
    maior = Math.max(maior, rt);
    if (rt > 5e4) saiu = true;
    if (rl < RAIO_LUA) {
      fim = "lua";
      break;
    }
    if (saiu && rt < RAIO_TERRA + ENTRADA) {
      fim = "terra";
      break;
    }
    const h = Math.min(600, Math.max(1, 0.01 * Math.min(Math.sqrt(rt ** 3 / GM_TERRA), Math.sqrt(rl ** 3 / GM_LUA)))) / precisao;
    const k1 = derivada(t, s), k2 = derivada(t + h / 2, soma(k1, h / 2)), k3 = derivada(t + h / 2, soma(k2, h / 2)), k4 = derivada(t + h, soma(k3, h));
    s = s.map((x, i) => x + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    t += h;
  }
  const [a, b, c, d] = corpos(t);
  pts.push([t / 86400, s[0] - a, s[1] - b, c - a, d - b]);
  return { fim, dias: t / 86400, alturaLua: menor - RAIO_LUA, diaLua, maior, agora: rt, pts, erro: Math.abs((jacobi(t, s) - c0) / c0) };
}
export function resultado(r) {
  const nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n, minimumFractionDigits: n }), mil = (x) => x < 999500 ? `${nf(x / 1e3, x < 99950 ? 1 : 0)} mil km` : `${nf(x / 1e6, 1)} ${x < 195e4 ? "milhão" : "milhões"} de km`;
  if (r.fim === "lua") return `A nave bateu na Lua depois de ${nf(r.dias, 1)} dias. Mude um pouco a velocidade.`;
  if (r.fim === "terra" && r.maior < 36e4) return `Faltou velocidade: a nave subiu até ${mil(r.maior)} e caiu de volta em ${nf(r.dias, 1)} dias, sem chegar à Lua.`;
  if (r.fim === "terra") return `Volta livre! A nave passou a ${mil(r.alturaLua)} da superfície da Lua, chegou a ${mil(r.maior)} da Terra e voltou em ${nf(r.dias, 1)} dias.`;
  return `A nave não voltou: depois de ${DIAS_MAX} dias, ainda está no espaço, a ${mil(r.agora)} da Terra. A passagem perto da Lua, a ${mil(r.alturaLua)}, desviou o caminho.`;
}
const $ = (id) => document.getElementById(id);
if (typeof document !== "undefined" && $("artV")) {
  let limpar = function() {
    parar();
    const v = +campo.value, txt = `${v.toLocaleString("pt-BR")} m/s`;
    $("artVV").textContent = txt;
    campo.setAttribute("aria-valuetext", txt);
    const p = [0, 0, 0, D, 0];
    $("artPerto").setAttribute("opacity", "0");
    lua(p);
    nave(p);
    traco([]);
    $("artRes").textContent = `Partida a ${txt}. Aperte Partir para ver o caminho.`;
    $("artDesD").textContent = "Terra no centro e a Lua na órbita dela, em escala de distância; os tamanhos foram aumentados.";
    $("voo").removeAttribute("data-fim");
  }, fim = function(r) {
    parar();
    traco(r.pts);
    perto(r);
    const u = r.pts[r.pts.length - 1];
    lua(u);
    nave(u);
    const f = resultado(r);
    $("artRes").textContent = f;
    $("artDesD").textContent = f;
    $("voo").dataset.fim = r.fim;
  };
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const campo = $("artV"), bt = $("artSoltar"), K = 230 / 46e4, X = (x) => (240 + x * K).toFixed(1), Y = (y) => (240 - y * K).toFixed(1);
  let quadro = 0;
  const lua = (p) => {
    $("artLua").setAttribute("cx", X(p[3]));
    $("artLua").setAttribute("cy", Y(p[4]));
  }, nave = (p) => {
    $("artNave").setAttribute("cx", X(p[1]));
    $("artNave").setAttribute("cy", Y(p[2]));
  };
  const traco = (pts) => $("artRota").setAttribute("d", pts.map((p, i) => `${i ? "L" : "M"}${X(p[1])} ${Y(p[2])}`).join(""));
  const parar = () => {
    cancelAnimationFrame(quadro);
    quadro = 0;
    bt.textContent = "Partir";
  };
  const perto = (r) => {
    const p = r.pts.reduce((a, b) => Math.abs(b[0] - r.diaLua) < Math.abs(a[0] - r.diaLua) ? b : a), e = $("artPerto");
    e.setAttribute("cx", X(p[3]));
    e.setAttribute("cy", Y(p[4]));
    e.setAttribute("opacity", "1");
  };
  campo.addEventListener("input", limpar);
  for (const [id, n] of [["artMenos", -1], ["artMais", 1]]) $(id).addEventListener("click", () => {
    campo.value = +campo.value + n;
    limpar();
  });
  bt.addEventListener("click", () => {
    if (quadro) {
      limpar();
      return;
    }
    const r = voo(+campo.value);
    if (RM) {
      fim(r);
      return;
    }
    limpar();
    bt.textContent = "Parar";
    $("artRes").textContent = "A nave partiu. Um dia de viagem passa em 1 segundo.";
    const t0 = performance.now();
    const passo = (t) => {
      const dia = Math.max(0, (t - t0) / 1e3), n = r.pts.findIndex((p2) => p2[0] > dia);
      if (n < 0) {
        fim(r);
        return;
      }
      const p = r.pts[Math.max(0, n - 1)];
      if (dia >= r.diaLua) perto(r);
      traco(r.pts.slice(0, n));
      lua(p);
      nave(p);
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
  });
  limpar();
}
