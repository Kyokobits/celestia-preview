export function lerPontos(texto) {
  return texto.trim().split(/\s+/).map((par) => par.split(":").map(Number)).sort((a, b) => a[0] - b[0]);
}
export function vidaPrincipal(pontos, m) {
  if (!(m >= pontos[0][0] && m <= pontos[pontos.length - 1][0])) throw new RangeError("massa fora da tabela");
  let i = 0;
  while (i < pontos.length - 2 && m > pontos[i + 1][0]) i++;
  const [m0, t0] = pontos[i], [m1, t1] = pontos[i + 1];
  const f = (Math.log10(m) - Math.log10(m0)) / (Math.log10(m1) - Math.log10(m0));
  return 10 ** (Math.log10(t0) + f * (Math.log10(t1) - Math.log10(t0)));
}
export function destino(m, limNeutrons, limBuraco) {
  return m < limNeutrons ? "ana-branca" : m < limBuraco ? "estrela-de-neutrons" : "buraco-negro";
}
export function massaQueJaTerminou(pontos, idade) {
  let a = pontos[0][0], b = pontos[pontos.length - 1][0];
  for (let k = 0; k < 60; k++) {
    const m = Math.sqrt(a * b);
    if (vidaPrincipal(pontos, m) > idade) a = m;
    else b = m;
  }
  return Math.sqrt(a * b);
}
const $ = (id) => document.getElementById(id);
const sec = $("massa");
if (sec) iniciar();
function iniciar() {
  const P = lerPontos(sec.dataset.vida), IDADE = Number(sec.dataset.idadeUniverso);
  const LN = Number(sec.dataset.limiteNeutrons), LB = Number(sec.dataset.limiteBuraco);
  const nf = (x, d = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: d, minimumFractionDigits: 0 });
  const sig = (x) => {
    const k = Math.floor(Math.log10(x)) - 1;
    return k > 0 ? Math.round(x / 10 ** k) * 10 ** k : Math.round(x * 10 ** -k) / 10 ** -k;
  };
  const unid = (v, um, varios) => `${nf(sig(v), 1)} ${sig(v) < 2 ? um : varios}`;
  const anos = (t) => t >= 1e12 ? unid(t / 1e12, "trilhão", "trilhões") + " de anos" : t >= 1e9 ? unid(t / 1e9, "bilhão", "bilhões") + " de anos" : unid(t / 1e6, "milhão", "milhões") + " de anos";
  const X = (t) => 50 + (Math.log10(t) - 6) / 7 * 560;
  const FIM = { "ana-branca": "anã branca", "estrela-de-neutrons": "supernova e estrela de nêutrons", "buraco-negro": "supernova e buraco negro" };
  const input = $("evMassa");
  function atualizar() {
    const m = 10 ** Number(input.value), t = vidaPrincipal(P, m), d = destino(m, LN, LB);
    const mTxt = m < 1 ? nf(m, 2) : m < 10 ? nf(m, 1) : nf(m, 0);
    $("evMassaV").textContent = `${mTxt} ${m >= 1.95 ? "vezes" : "vez"} a do Sol`;
    $("evVida").textContent = "cerca de " + anos(t);
    const r = t / 1e10;
    $("evSol").textContent = Math.abs(Math.log10(r)) < 0.05 ? "igual ao Sol" : r > 1 ? `cerca de ${nf(sig(r), 1)} vezes mais` : `cerca de ${nf(sig(1 / r), 1)} vezes menos`;
    const ja = t < IDADE;
    $("evUniverso").textContent = ja ? `cerca de ${nf(sig(100 * t / IDADE), 3)}% da idade do Universo` : `cerca de ${nf(sig(t / IDADE), 1)} vezes a idade do Universo`;
    $("evFim").textContent = FIM[d];
    const texto = d === "ana-branca" ? ja ? `Com ${mTxt} massa(s) solar(es), a estrela vira gigante vermelha e termina como anã branca.` : `Com ${mTxt} massa solar, nenhuma estrela assim terminou ainda a fase principal: o Universo é jovem demais. No futuro, ela vai terminar como anã branca.` : d === "estrela-de-neutrons" ? `Com ${mTxt} massas solares, a estrela vira supergigante, explode em supernova e deixa uma estrela de nêutrons.` : `Com ${mTxt} massas solares, o núcleo é pesado demais: termina como buraco negro.`;
    $("evDestino").textContent = texto.replace("massa(s) solar(es)", m >= 1.95 ? "massas solares" : "massa solar");
    sec.dataset.destino = d;
    $("evCirc").setAttribute("r", (8 + 14 * (Math.log10(m) + 1)).toFixed(1));
    $("evCirc").setAttribute("class", "lb-est lb-est-" + (m < 0.6 ? "v" : m < 1.5 ? "a" : m < 8 ? "b" : "z"));
    $("evPonto").setAttribute("cx", Math.min(615, X(t)).toFixed(1));
    const caminho = d === "ana-branca" ? "sol" : "grande";
    for (const li of document.querySelectorAll(".lb-etapa")) li.classList.toggle("lb-fora", li.dataset.caminho !== "comum" && li.dataset.caminho !== caminho);
  }
  input.addEventListener("input", atualizar);
  for (const b of sec.querySelectorAll("[data-m]")) b.addEventListener("click", () => {
    input.value = Math.log10(Number(b.dataset.m)).toFixed(3);
    atualizar();
  });
  atualizar();
}
