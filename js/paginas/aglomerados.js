export const GRUPOS = { pleiades: { ra: 56.75, dec: 24.12, raio: 1.05, de: 300, ate: 450 }, hiades: { ra: 66.75, dec: 15.87, raio: 4.4, de: 130, ate: 170 } };
export function projetar(ra, dec, c) {
  const r = Math.PI / 180, d = dec * r, d0 = c.dec * r, a = (ra - c.ra) * r;
  const k = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(a);
  if (k <= 0) return null;
  return { x: -Math.cos(d) * Math.sin(a) / k / r, y: (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(a)) / k / r };
}
export const combina = (d, g) => d.boa && d.max !== null && d.max >= g.de && d.min <= g.ate;
import { carregar, cor, distancia, preparar } from "./estrelas.js?v=94bb1f4139";
import { lerPontos, massaQueJaTerminou, vidaPrincipal } from "./evolucao-estelar.js?v=db2bb0b7ce";
const $ = (id) => document.getElementById(id), nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n });
if ($("agMapa")) carregar().then(mapa, () => {
  $("agFalha").hidden = false;
  $("perto").dataset.pronto = "falha";
});
if ($("idade")) idade();
function mapa(dados) {
  const cv = $("agMapa"), sec = $("perto");
  let qual = "pleiades", lista = [], alvo = 0, tela = [], ped = 0;
  const lim = () => +document.querySelector('input[name="agLugar"]:checked').value;
  const quem = (s) => s.nome || `HIP ${s.hip}`;
  const desenhar = () => {
    if (!ped) ped = requestAnimationFrame(() => {
      ped = 0;
      quadro();
    });
  };
  function montar() {
    const g = GRUPOS[qual];
    lista = dados.estrelas.map((s) => ({ s, q: projetar(s.ra, s.dec, g) })).filter((i) => i.q && Math.hypot(i.q.x, i.q.y) <= g.raio).map((i) => {
      const d = distancia(i.s.plx, i.s.e);
      return { ...i, d, do: combina(d, g) };
    }).sort((a, b) => a.s.v - b.s.v);
    alvo = 0;
    contar();
  }
  function contar() {
    const v = lista.filter((i) => i.s.v <= lim()), n = v.filter((i) => i.do).length, nome = qual === "pleiades" ? "Plêiades" : "Híades", o = v.length - n;
    $("agRes").textContent = `${nome}: ${n} ${n === 1 ? "estrela visível" : "estrelas visíveis"} na distância do grupo${o ? ` e ${o} na mesma direção, mas em outra distância` : ""}.`;
    const cel = (t, x) => {
      const e = document.createElement(t);
      e.textContent = x;
      if (t === "th") e.scope = "row";
      return e;
    };
    $("agTab").replaceChildren(...v.map((i) => {
      const tr = document.createElement("tr");
      tr.append(cel("th", quem(i.s)), cel("td", nf(i.s.v, 1)), cel("td", i.d.boa ? nf(i.d.al) : "incerta"), cel("td", i.do ? "sim" : "não"));
      return tr;
    }));
    sec.dataset.grupo = qual;
    sec.dataset.visiveis = v.length;
    sec.dataset.doGrupo = n;
    desenhar();
  }
  function quadro() {
    const { g, w, h } = preparar(cv);
    if (!w) return;
    const R = GRUPOS[qual].raio, k = Math.min(w, h) * 0.46 / R, usados = [];
    tela = [];
    g.fillStyle = "#05060a";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(166,216,255,.16)";
    g.lineWidth = 1;
    g.beginPath();
    g.arc(w / 2, h / 2, R * k, 0, 7);
    g.stroke();
    for (const i of lista) {
      if (i.s.v > lim()) continue;
      const x = w / 2 + i.q.x * k, y = h / 2 - i.q.y * k, r = Math.max(2.2, 9.5 - i.s.v * 1.15), c = `rgb(${cor(i.s.bv)})`;
      tela.push([i, x, y]);
      if (i.do) {
        g.fillStyle = c;
        g.globalAlpha = 0.2;
        g.beginPath();
        g.arc(x, y, r * 2.3, 0, 7);
        g.fill();
        g.globalAlpha = 1;
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      } else {
        g.strokeStyle = c;
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.stroke();
      }
      if (alvo === i.s.hip) {
        g.strokeStyle = "#ff8f70";
        g.lineWidth = 2;
        g.beginPath();
        g.arc(x, y, r + 7, 0, 7);
        g.stroke();
      }
      if (i.s.nome || alvo === i.s.hip) {
        const t = quem(i.s) + (alvo === i.s.hip && i.d.boa ? ` · ${nf(i.d.al)} anos-luz` : "");
        g.font = "13px Inter, sans-serif";
        g.textAlign = "center";
        const l = g.measureText(t).width / 2 + 3, tx = Math.min(w - l, Math.max(l, x)), ty = [y + r + 17, y - r - 9].find((q) => q > 12 && q < h - 3 && !usados.some((u) => Math.abs(u[0] - tx) < u[1] + l && Math.abs(u[2] - q) < 16));
        if (ty) {
          usados.push([tx, l, ty]);
          g.lineWidth = 3;
          g.strokeStyle = "rgba(5,6,10,.85)";
          g.strokeText(t, tx, ty);
          g.fillStyle = "#dfe6f2";
          g.fillText(t, tx, ty);
        }
      }
    }
  }
  for (const r of document.querySelectorAll('input[name="agGrupo"]')) r.addEventListener("change", () => {
    qual = r.value;
    montar();
  });
  for (const r of document.querySelectorAll('input[name="agLugar"]')) r.addEventListener("change", contar);
  cv.addEventListener("click", (e) => {
    const b = cv.getBoundingClientRect(), p = tela.map(([i, x, y]) => [i, Math.hypot(x - e.clientX + b.left, y - e.clientY + b.top)]).filter((q) => q[1] < 28).sort((a, c) => a[1] - c[1])[0];
    alvo = p ? p[0].s.hip : 0;
    desenhar();
  });
  new ResizeObserver(desenhar).observe(cv);
  sec.dataset.pronto = "sim";
  montar();
}
function idade() {
  const sec = $("idade"), P = lerPontos(sec.dataset.vida), i = $("agIdade"), sis = [...sec.querySelectorAll("[data-massa]")];
  const sig = (x, n) => Number(x.toPrecision(n)), anos = (t) => t >= 1e9 ? `${nf(sig(t / 1e9, 2), 1)} ${t >= 195e7 ? "bilhões" : "bilhão"} de anos` : `${nf(sig(t / 1e6, 2), 1)} milhões de anos`;
  function ver(exata) {
    const t = exata || 10 ** +i.value, M = massaQueJaTerminou(P, t);
    let vivas = 0;
    for (const el of sis) {
      const viva = vidaPrincipal(P, +el.dataset.massa) > t;
      el.classList.toggle("up-fim", !viva);
      el.querySelector("small").textContent = viva ? "na fase principal" : "já saiu";
      if (viva) vivas++;
    }
    $("agIdadeV").textContent = anos(t);
    i.setAttribute("aria-valuetext", anos(t));
    $("agRelogio").textContent = `Com ${anos(t)}, já saíram da fase principal as estrelas com mais de ${nf(sig(M, 2), 2)} ${M >= 1.95 ? "vezes" : "vez"} a massa do Sol.`;
    sec.dataset.vivas = vivas;
    sec.dataset.corte = M.toPrecision(3);
  }
  i.addEventListener("input", () => ver());
  for (const b of sec.querySelectorAll("button[data-idade]")) b.addEventListener("click", () => {
    i.value = Math.log10(+b.dataset.idade);
    ver(+b.dataset.idade);
  });
  ver();
}
