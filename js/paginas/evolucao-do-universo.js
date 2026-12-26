export const IDADE = 138e8;
export const LOG_MIN = 1e4;
export const ANO_S = 365 * 86400;
export function posicao(t, escala) {
  if (escala === "linear") return Math.min(1, Math.max(0, t / IDADE));
  if (t <= LOG_MIN) return 0;
  return Math.min(1, Math.log10(t / LOG_MIN) / Math.log10(IDADE / LOG_MIN));
}
export function noAnoCosmico(t) {
  return t / IDADE * ANO_S;
}
export function dataCosmica(seg) {
  const d = new Date(Date.UTC(2027, 0, 1) + Math.min(seg, ANO_S - 1e-3) * 1e3);
  return { dia: d.getUTCDate(), mes: d.getUTCMonth() + 1, h: d.getUTCHours(), min: d.getUTCMinutes(), s: d.getUTCSeconds() + d.getUTCMilliseconds() / 1e3 };
}
export function idadeNoAno(anos) {
  return anos / IDADE * ANO_S;
}
const $ = (id) => document.getElementById(id);
const sec = $("linha");
if (sec) {
  let regua = function() {
    const esc = document.querySelector('input[name="upEscala"]:checked').value;
    const ticks = esc === "linear" ? [0, 2e9, 4e9, 6e9, 8e9, 1e10, 12e9].map((t) => [t, t ? `${t / 1e9} bi` : "0"]) : [1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10].map((t) => [t, t >= 1e9 ? `${t / 1e9} bi` : t >= 1e6 ? `${t / 1e6} mi` : `${t / 1e3} mil`]);
    $("upTicks").replaceChildren(...ticks.flatMap(([t, rot]) => {
      const x = X(posicao(t, esc)), l = document.createElementNS(ns, "line"), tx = document.createElementNS(ns, "text");
      l.setAttribute("class", "up-tick");
      l.setAttribute("x1", x);
      l.setAttribute("x2", x);
      l.setAttribute("y1", 90);
      l.setAttribute("y2", 102);
      tx.setAttribute("class", "up-t");
      tx.setAttribute("x", x);
      tx.setAttribute("y", 120);
      tx.setAttribute("text-anchor", "middle");
      tx.textContent = rot;
      return [l, tx];
    }));
    $("upPontos").replaceChildren(...marcos.map((li, i) => {
      const g = document.createElementNS(ns, "g"), c = document.createElementNS(ns, "circle"), tx = document.createElementNS(ns, "text");
      const x = X(posicao(+li.dataset.apos, esc));
      g.setAttribute("class", "up-p" + (li === escolhido ? " up-p-sel" : ""));
      g.dataset.marco = li.dataset.marco;
      c.setAttribute("cx", x);
      c.setAttribute("cy", 96);
      c.setAttribute("r", li === escolhido ? 7 : 5);
      tx.setAttribute("x", x);
      tx.setAttribute("y", i % 2 ? 76 : 66);
      tx.setAttribute("text-anchor", "middle");
      tx.textContent = String(i + 1);
      g.append(c, tx);
      return g;
    }), (() => {
      const x = X(posicao(+escolhido.dataset.apos, esc)), t = document.createElementNS(ns, "text");
      t.setAttribute("class", "up-nome");
      t.setAttribute("x", Math.min(680, Math.max(40, x)));
      t.setAttribute("y", 30);
      t.setAttribute("text-anchor", x < 140 ? "start" : x > 580 ? "end" : "middle");
      t.textContent = `${marcos.indexOf(escolhido) + 1}. ${escolhido.querySelector("button").textContent}`;
      return t;
    })());
    sec.dataset.escala = esc;
    $("upReguaD").textContent = `Régua ${esc === "linear" ? "comum" : "logarítmica"}: ` + marcos.map((li) => `${li.querySelector("button").textContent} em ${Math.round(posicao(+li.dataset.apos, esc) * 100)}% da régua`).join("; ") + ".";
  }, escolher = function(li) {
    escolhido = li;
    for (const m of marcos) m.querySelector("button").setAttribute("aria-pressed", String(m === li));
    $("upMarco").value = li.dataset.marco;
    regua();
    anoMarco();
  }, anoMarco = function() {
    const li = marcos.find((m) => m.dataset.marco === $("upMarco").value), seg = noAnoCosmico(+li.dataset.apos), d = dataCosmica(seg);
    const nome = li.querySelector("button").textContent;
    const hora = `${String(d.h).padStart(2, "0")}:${String(d.min).padStart(2, "0")}`;
    $("upAnoMarco").textContent = li.dataset.marco === "hoje" ? `${nome}: meia-noite de 31 de dezembro, o fim do ano.` : seg < 86400 ? `${nome}: 1º de janeiro, às ${hora}${seg < 60 ? ` (${nf(seg, 1)} segundos depois da meia-noite)` : ""}.` : `${nome}: por volta de ${d.dia === 1 ? "1º" : d.dia} de ${MESES[d.mes - 1]}.`;
    $("upAnoPino").style.left = `${(seg / ANO_S * 100).toFixed(2)}%`;
    $("ano").dataset.marco = li.dataset.marco;
  }, anoIdade = function() {
    const a = +$("upIdade").value;
    if (!(a >= 0 && a <= 130)) {
      $("upAnoIdade").textContent = "Digite uma idade entre 0 e 130 anos.";
      return;
    }
    const s = idadeNoAno(a);
    $("upAnoIdade").textContent = `${nf(a)} ${a === 1 ? "ano" : "anos"}: os últimos ${nf(s, s < 1 ? 3 : 2)} segundo${s >= 2 ? "s" : ""} antes da meia-noite de 31 de dezembro.`;
    $("ano").dataset.idadeSeg = s.toFixed(4);
  };
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const marcos = [...document.querySelectorAll("#upMarcos li[data-marco]")];
  const ns = "http://www.w3.org/2000/svg", X = (f) => 30 + f * 660;
  const nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n, minimumFractionDigits: 0 });
  let escolhido = marcos.find((li) => li.dataset.marco === "sol") || marcos[0];
  for (const li of marcos) li.querySelector("button").addEventListener("click", () => escolher(li));
  for (const r of document.querySelectorAll('input[name="upEscala"]')) r.addEventListener("change", regua);
  $("upMarco").addEventListener("change", () => escolher(marcos.find((m) => m.dataset.marco === $("upMarco").value)));
  $("upIdade").addEventListener("input", anoIdade);
  escolher(escolhido);
  anoIdade();
}
