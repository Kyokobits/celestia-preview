const G = Math.PI / 180;
export function base(az, alt) {
  const a = az * G, h = alt * G, ca = Math.cos(a), sa = Math.sin(a), ch = Math.cos(h), sh = Math.sin(h);
  return { f: [ch * ca, ch * sa, sh], r: [-sa, ca, 0], u: [-sh * ca, -sh * sa, ch] };
}
export function projetar(p, b, k) {
  const z = p[0] * b.f[0] + p[1] * b.f[1] + p[2] * b.f[2];
  if (z < -0.6) return null;
  const e = 2 * k / (1 + z);
  return { x: (p[0] * b.r[0] + p[1] * b.r[1] + p[2] * b.r[2]) * e, y: -(p[0] * b.u[0] + p[1] * b.u[1] + p[2] * b.u[2]) * e };
}
export const escala = (campo, largura) => largura / 2 / (2 * Math.tan(campo * G / 4));
export function direcao(alt, az) {
  const c = Math.cos(alt * G);
  return [c * Math.cos(az * G), c * Math.sin(az * G), Math.sin(alt * G)];
}
export function altAz(p) {
  return { alt: Math.asin(Math.max(-1, Math.min(1, p[2]))) / G, az: (Math.atan2(p[1], p[0]) / G + 360) % 360 };
}
export const girar = (m, v) => [m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2], m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2], m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2]];
export function limite(sol, lugar) {
  const P = [[-18, 6.5], [-12, 4.5], [-6, 1.5], [0, -2]];
  let m = 6.5;
  if (sol >= 0) m = -5;
  else for (let i = 1; i < P.length; i++) if (sol > P[i - 1][0]) m = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * Math.min(1, (sol - P[i - 1][0]) / (P[i][0] - P[i - 1][0]));
  return Math.min(m, lugar);
}
import { carregar, cor, distancia, preparar } from "./estrelas.js?v=94bb1f4139";
import { instanteLocal, nomeUTC, deslocamentoMin } from "./hora-local.js?v=49e22c62d6";
const $ = (id) => document.getElementById(id), sec = $("planetario"), cv = $("plCeu");
if (sec && cv) iniciar();
function iniciar() {
  const E = window.CelestiaEfemerides, avisar = (t) => {
    $("plRes").textContent = t;
  };
  if (!E) {
    avisar("O motor de cálculo não carregou; recarregue a página.");
    return;
  }
  const RUMOS = ["norte", "nordeste", "leste", "sudeste", "sul", "sudoeste", "oeste", "noroeste"], rumo = (az) => RUMOS[Math.round(az / 45) % 8];
  const nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n }), pad = (n) => String(n).padStart(2, "0");
  const ASTROS = [["sol", "Sol", "#ffd27a", 11], ["lua", "Lua", "#e9ebf1", 9], ["mercurio", "Mercúrio", "#d8c9b8", 3.2], ["venus", "Vênus", "#fff6dc", 5], ["marte", "Marte", "#ff9d78", 4], ["jupiter", "Júpiter", "#ffe3bd", 4.6], ["saturno", "Saturno", "#f2dda6", 3.8]];
  const CONS = new Map([...$("plProcurar").querySelectorAll('option[value^="c:"]')].map((o) => [o.value.slice(2), o.textContent]));
  const st = { az: 180, alt: 32, campo: 100, dados: null, m: null, astros: [], lim: 6.5, sol: -90, alvo: null, tocando: 0 };
  const sel = $("plCidade"), inD = $("plData"), inH = $("plHora");
  const cid = () => {
    const o = sel.selectedOptions[0];
    return { nome: o.textContent.replace(/ \(.*\)$/, ""), lat: +o.dataset.lat, lon: +o.dataset.lon, alt: +o.dataset.alt, fuso: o.dataset.fuso };
  };
  const lugar = () => +document.querySelector('input[name="plLugar"]:checked').value;
  function agora() {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: cid().fuso, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(/* @__PURE__ */ new Date()).map((x) => [x.type, x.value]));
    const ok = +p.year >= 1900 && +p.year <= 2099;
    inD.value = ok ? `${p.year}-${p.month}-${p.day}` : "2027-01-01";
    inH.value = String(Math.floor((+p.hour * 60 + +p.minute) / 10) * 10);
  }
  function instante() {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(inD.value);
    return m && +m[1] >= 1900 && +m[1] <= 2099 ? instanteLocal(+m[1], +m[2], +m[3], +inH.value, cid().fuso) : null;
  }
  function calcular(silencio) {
    const t = instante(), c = cid(), min = +inH.value;
    $("plHoraV").textContent = `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
    if (!t) {
      avisar("Escolha um dia entre 1900 e 2099.");
      return;
    }
    const o = E.observador(c.lat, c.lon, c.alt);
    st.m = E.matrizHorizonteJ2000(t, o);
    st.astros = ASTROS.map(([id, nome, corA, r]) => {
      const p = E.posicao(id, t, o);
      return { id, nome, cor: corA, r, alt: p.altura_graus, az: p.azimute_graus, h: direcao(p.altura_graus, p.azimute_graus) };
    });
    const il = E.iluminacao("lua", t);
    st.lua = il;
    st.sol = st.astros[0].alt;
    st.lim = $("plDia").checked ? lugar() : limite(st.sol, lugar());
    if (st.dados) for (const s of st.dados.estrelas) s.h = girar(st.m, s.p);
    sec.dataset.instante = t.toISOString();
    sec.dataset.limite = st.lim.toFixed(2);
    $("plFuso").textContent = `Hora de ${c.nome}: ${nomeUTC(deslocamentoMin(c.fuso, t))}.`;
    $("plNoite").hidden = !(st.sol > -12);
    if (!silencio) {
      resumo(c);
      lista();
    }
    info();
    desenhar();
  }
  const visiveis = () => st.dados ? st.dados.estrelas.filter((s) => s.h[2] > 0 && s.v <= st.lim) : [];
  function resumo(c) {
    const n = visiveis().length, fase = st.sol > 0 ? "é dia" : st.sol > -18 ? "é crepúsculo" : "é noite";
    sec.dataset.visiveis = st.dados ? n : "";
    avisar(`${c.nome}: ${fase}. ` + (st.dados ? n ? `${nf(n)} ${n === 1 ? "estrela" : "estrelas"} acima do horizonte neste céu.` : "As estrelas estão lá, mas a luz do Sol as esconde." : ""));
  }
  function lista() {
    const li = (t) => {
      const x = document.createElement("li");
      x.textContent = t;
      return x;
    };
    const onde = (alt, az) => `${nf(Math.max(1, Math.round(alt)))}° de altura, para o ${rumo(az)}`;
    const as = st.astros.filter((a) => a.alt > 0).map((a) => li(`${a.nome}: ${onde(a.alt, a.az)}${a.id === "lua" ? `, ${nf(st.lua.fracao * 100)}% iluminada` : ""}.`));
    $("plAstros").replaceChildren(...as.length ? as : [li("Nenhum destes astros está acima do horizonte agora.")]);
    if (!st.dados) return;
    const e = visiveis().filter((s) => s.nome).slice(0, 15).map((s) => {
      const q = altAz(s.h);
      return li(`${s.nome} (${CONS.get(E.constelacao(s.ra / 15, s.dec)) || ""}): ${onde(q.alt, q.az)}.`);
    });
    $("plEstrelas").replaceChildren(...e.length ? e : [li("Nenhuma estrela aparece neste céu.")]);
    const cs = Object.entries(st.dados.linhas).filter(([, ls]) => ls.flat().every((h) => altAz(st.dados.porHip.get(h).h).alt >= 15)).map(([id]) => CONS.get(id)).sort((a, b) => a.localeCompare(b, "pt-BR"));
    $("plCons").textContent = cs.length ? cs.join(", ") + "." : "Nenhuma inteira agora.";
    $("plCons").dataset.total = cs.length;
  }
  let pedido = 0;
  const desenhar = () => {
    if (!pedido) pedido = requestAnimationFrame(() => {
      pedido = 0;
      quadro();
    });
  };
  function quadro() {
    const { g, w, h } = preparar(cv);
    if (!w || !st.m) return;
    const k = escala(st.campo, Math.max(w, h * 0.9)), b = base(st.az, st.alt), cx = w / 2, cy = h / 2;
    const P = (v) => {
      const q2 = projetar(v, b, k);
      return q2 && { x: cx + q2.x, y: cy + q2.y };
    };
    const dentro = (q2, m = 0) => q2 && q2.x > -m && q2.x < w + m && q2.y > -m && q2.y < h + m;
    const f = Math.max(0, Math.min(1, (st.sol + 14) / 18)), mix = (a, c) => Math.round(a + (c - a) * f);
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, `rgb(${mix(4, 30)},${mix(6, 78)},${mix(14, 140)})`);
    gr.addColorStop(1, `rgb(${mix(13, 96)},${mix(20, 142)},${mix(38, 186)})`);
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    st.tela = [];
    const Q = st.dados ? /* @__PURE__ */ new Map() : null;
    if (st.dados) {
      const px = (s) => {
        if (!Q.has(s.hip)) Q.set(s.hip, P(s.h));
        return Q.get(s.hip);
      };
      if ($("plLinhas").checked) {
        for (const [id, ls] of Object.entries(st.dados.linhas)) {
          const eu = st.alvo && st.alvo.tipo === "c" && st.alvo.id === id;
          g.strokeStyle = eu ? "rgba(255,143,112,.95)" : "rgba(166,216,255,.36)";
          g.lineWidth = eu ? 2 : 1;
          g.beginPath();
          for (const l of ls) for (let i = 1; i < l.length; i++) {
            const a = px(st.dados.porHip.get(l[i - 1])), c = px(st.dados.porHip.get(l[i]));
            if (a && c && (dentro(a, 300) || dentro(c, 300))) {
              g.moveTo(a.x, a.y);
              g.lineTo(c.x, c.y);
            }
          }
          g.stroke();
        }
      }
      const zoom2 = Math.min(1.8, Math.max(1, 80 / st.campo));
      for (const s of st.dados.estrelas) {
        if (s.v > st.lim) break;
        if (s.h[2] < -0.02) continue;
        const q2 = px(s);
        if (!dentro(q2, 6)) continue;
        const r = Math.max(0.55, (6.9 - s.v) * 0.44) * zoom2, c = cor(s.bv);
        g.globalAlpha = Math.min(1, Math.max(0.35, (7.4 - s.v) / 3.4));
        g.fillStyle = `rgb(${c})`;
        g.beginPath();
        g.arc(q2.x, q2.y, r, 0, 7);
        g.fill();
        if (s.v < 1.6) {
          g.globalAlpha = 0.16;
          g.beginPath();
          g.arc(q2.x, q2.y, r * 2.5, 0, 7);
          g.fill();
        }
        if (s.v < 5) st.tela.push({ x: q2.x, y: q2.y, r, tipo: "e", id: s.hip });
      }
      g.globalAlpha = 1;
    }
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    const nomes = $("plNomes").checked, usados = [];
    const rotulo = (t, x, y, corT, fonte) => {
      g.font = fonte;
      const l = g.measureText(t).width / 2 + 3;
      if (x - l < 0 || x + l > w || y < 14 || y > h - 4 || usados.some((u) => Math.abs(u[0] - x) < u[1] + l && Math.abs(u[2] - y) < 15)) return;
      usados.push([x, l, y]);
      g.lineWidth = 3;
      g.strokeStyle = "rgba(5,6,10,.75)";
      g.strokeText(t, x, y);
      g.fillStyle = corT;
      g.fillText(t, x, y);
    };
    for (const a of st.astros) {
      const q2 = P(a.h);
      if (!dentro(q2, 20) || a.alt < -1) continue;
      g.fillStyle = a.cor;
      if (a.id === "sol") {
        g.globalAlpha = 0.22;
        g.beginPath();
        g.arc(q2.x, q2.y, 26, 0, 7);
        g.fill();
        g.globalAlpha = 1;
      }
      g.beginPath();
      g.arc(q2.x, q2.y, a.r, 0, 7);
      g.fill();
      st.tela.push({ x: q2.x, y: q2.y, r: a.r, tipo: "a", id: a.id });
      rotulo(a.nome, q2.x, q2.y - a.r - 6, "#fff", "600 13px Inter, sans-serif");
    }
    if (st.dados && nomes) {
      for (const s of st.dados.estrelas) {
        if (s.v > Math.min(st.lim, st.campo < 50 ? 3.2 : 1.7)) break;
        if (s.nome && s.h[2] > 0) {
          const q2 = Q.get(s.hip);
          if (dentro(q2)) rotulo(s.nome, q2.x, q2.y + 18, "#dfe6f2", "12px Inter, sans-serif");
        }
      }
      if ($("plLinhas").checked) for (const [id, ls] of Object.entries(st.dados.linhas)) {
        const v = ls.flat().map((h2) => st.dados.porHip.get(h2).h).reduce((a, p2) => [a[0] + p2[0], a[1] + p2[1], a[2] + p2[2]], [0, 0, 0]), n = Math.hypot(...v), q2 = v[2] / n > 0.03 && P(v.map((x) => x / n));
        if (dentro(q2)) rotulo(CONS.get(id), q2.x, q2.y, st.alvo && st.alvo.id === id ? "#ffb39c" : "#a6d8ff", 'italic 15px "Instrument Serif", serif');
      }
    }
    const al = Math.max(0.5, st.alt) * G, yc = cy - 2 * k / Math.tan(al), R = 2 * k / Math.sin(al);
    g.fillStyle = "rgba(9,12,15,.93)";
    g.beginPath();
    g.rect(0, 0, w, h);
    g.arc(cx, yc, R, 0, 2 * Math.PI, true);
    g.fill("evenodd");
    g.strokeStyle = "rgba(166,216,255,.5)";
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(cx, yc, R, 0, 2 * Math.PI);
    g.stroke();
    ["N", "NE", "L", "SE", "S", "SO", "O", "NO"].forEach((t, i) => {
      const q2 = P(direcao(0, i * 45));
      if (dentro(q2)) {
        g.font = `600 ${i % 2 ? 12 : 16}px Inter, sans-serif`;
        g.fillStyle = i % 2 ? "#9aa3b5" : "#ff8f70";
        g.fillText(t, q2.x, Math.min(h - 6, q2.y + 20));
      }
    });
    const p = alvoDir();
    const q = p && P(p);
    if (st.alvo && st.alvo.tipo !== "c" && dentro(q)) {
      g.strokeStyle = "#ff8f70";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(q.x, q.y, 16, 0, 7);
      g.stroke();
    }
    cv.dataset.vista = `${st.az.toFixed(1)} ${st.alt.toFixed(1)} ${st.campo.toFixed(0)}`;
    $("plVista").textContent = `Olhando para o ${rumo(st.az)}, ${nf(Math.round(st.alt))}° acima do horizonte; campo de ${nf(Math.round(st.campo))}°.`;
  }
  function alvoDir() {
    const a = st.alvo;
    if (!a) return null;
    if (a.tipo === "a") return st.astros.find((x) => x.id === a.id).h;
    if (!st.dados) return null;
    if (a.tipo === "e") return st.dados.porHip.get(+a.id).h;
    const v = st.dados.linhas[a.id].flat().map((h) => st.dados.porHip.get(h).h).reduce((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0]), n = Math.hypot(...v);
    return v.map((x) => x / n);
  }
  function info() {
    const p = alvoDir(), cx = $("plInfo");
    if (!p) return;
    const q = altAz(p), onde = q.alt > 0 ? `Está a ${nf(Math.max(1, Math.round(q.alt)))}° de altura, para o ${rumo(q.az)}.` : "Agora está abaixo do horizonte: mude a hora ou o dia.";
    let t;
    if (st.alvo.tipo === "a") t = [st.astros.find((x) => x.id === st.alvo.id).nome, st.alvo.id === "sol" ? "Nunca olhe diretamente para o Sol." : st.alvo.id === "lua" ? `${nf(st.lua.fracao * 100)}% iluminada, ${st.lua.crescendo ? "crescendo" : "minguando"}.` : "Um planeta: ele muda de lugar entre as estrelas de uma noite para outra."];
    else if (st.alvo.tipo === "c") t = [CONS.get(st.alvo.id), `As linhas ligam ${new Set(st.dados.linhas[st.alvo.id].flat()).size} estrelas.`];
    else {
      const s = st.dados.porHip.get(+st.alvo.id), d = distancia(s.plx, s.e), c = CONS.get(E.constelacao(s.ra / 15, s.dec));
      t = [s.nome || `Estrela HIP ${s.hip}`, `Na constelação ${c}. Magnitude ${nf(s.v, 1)}. ` + (d.boa ? `Distância: cerca de ${nf(d.al, d.al < 100 ? 1 : 0)} anos-luz.` : "A distância dela foi mal medida pelo Hipparcos.")];
    }
    cx.querySelector("strong").textContent = t[0];
    cx.querySelector("span").textContent = `${t[1]} ${onde}`;
    cx.dataset.alvo = `${st.alvo.tipo}:${st.alvo.id}`;
  }
  function escolher(tipo, id, centrar) {
    st.alvo = { tipo, id };
    const p = alvoDir();
    if (!p) {
      st.alvo = null;
      return;
    }
    if (centrar) {
      const q = altAz(p);
      st.az = q.az;
      st.alt = Math.min(88, Math.max(8, q.alt));
      st.campo = tipo === "c" ? 60 : Math.min(st.campo, 75);
    }
    info();
    desenhar();
  }
  const mover = (dx, dy) => {
    st.az = (st.az + dx + 360) % 360;
    st.alt = Math.min(89.9, Math.max(3, st.alt + dy));
    desenhar();
  };
  const zoom = (f) => {
    st.campo = Math.min(150, Math.max(15, st.campo * f));
    desenhar();
  };
  const altura0 = () => cv.clientWidth > cv.clientHeight * 1.2 ? 24 : 32;
  const casa = () => {
    Object.assign(st, { az: 180, alt: altura0(), campo: 100 });
    desenhar();
  };
  const dedos = /* @__PURE__ */ new Map();
  let inicio = null, aberto = 0;
  cv.addEventListener("pointerdown", (e) => {
    cv.setPointerCapture(e.pointerId);
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    inicio = dedos.size === 1 ? [e.clientX, e.clientY] : null;
    aberto = 0;
  });
  cv.addEventListener("pointermove", (e) => {
    const a = dedos.get(e.pointerId);
    if (!a) return;
    const n = [e.clientX, e.clientY];
    dedos.set(e.pointerId, n);
    if (dedos.size === 2) {
      const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (aberto) zoom(aberto / d);
      aberto = d;
      return;
    }
    if (inicio && Math.hypot(n[0] - inicio[0], n[1] - inicio[1]) > 6) inicio = null;
    const g = st.campo / Math.max(cv.clientWidth, cv.clientHeight * 0.9);
    mover(-(n[0] - a[0]) * g / Math.max(0.3, Math.cos(st.alt * G)), (n[1] - a[1]) * g);
  });
  const solta = (e) => {
    if (e.type === "pointerup" && inicio && st.tela) {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const perto = st.tela.map((s) => ({ s, d: Math.hypot(s.x - x, s.y - y) - s.r })).filter((o) => o.d < 20).sort((a, c) => a.d - c.d)[0];
      if (perto) escolher(perto.s.tipo, perto.s.id, false);
    }
    dedos.delete(e.pointerId);
    inicio = null;
    aberto = 0;
  };
  cv.addEventListener("pointerup", solta);
  cv.addEventListener("pointercancel", solta);
  cv.addEventListener("keydown", (e) => {
    const passo = st.campo / 12, f = { ArrowLeft: () => mover(-passo, 0), ArrowRight: () => mover(passo, 0), ArrowUp: () => mover(0, passo), ArrowDown: () => mover(0, -passo), "+": () => zoom(0.8), "=": () => zoom(0.8), "-": () => zoom(1.25), Home: casa }[e.key];
    if (f && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      f();
    }
  });
  $("plMais").addEventListener("click", () => zoom(0.75));
  $("plMenos").addEventListener("click", () => zoom(1.33));
  $("plCasa").addEventListener("click", casa);
  for (const bt of sec.querySelectorAll("button[data-az]")) bt.addEventListener("click", () => {
    st.az = +bt.dataset.az;
    st.alt = bt.dataset.alt ? +bt.dataset.alt : altura0();
    if (st.campo < 60) st.campo = 100;
    desenhar();
  });
  $("plProcurar").addEventListener("change", (e) => {
    const [t, id] = e.target.value.split(":");
    if (id) escolher(t, id, true);
  });
  for (const el of [sel, inD, $("plDia"), ...document.querySelectorAll('input[name="plLugar"]')]) el.addEventListener("change", () => calcular());
  for (const el of [$("plLinhas"), $("plNomes")]) el.addEventListener("change", desenhar);
  inH.addEventListener("input", () => calcular());
  $("plAgora").addEventListener("click", () => {
    parar();
    agora();
    calcular();
  });
  $("plNoite").addEventListener("click", () => {
    parar();
    inH.value = "1260";
    calcular();
  });
  function parar() {
    if (st.tocando) {
      clearInterval(st.tocando);
      st.tocando = 0;
      $("plTempo").setAttribute("aria-pressed", "false");
      $("plTempo").textContent = "Passar o tempo";
      calcular();
    }
  }
  $("plTempo").addEventListener("click", () => {
    if (st.tocando) {
      parar();
      return;
    }
    $("plTempo").setAttribute("aria-pressed", "true");
    $("plTempo").textContent = "Parar o tempo";
    st.tocando = setInterval(() => {
      if (+inH.value >= 1430) {
        parar();
        return;
      }
      inH.value = String(+inH.value + 10);
      calcular(true);
    }, 220);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) parar();
  });
  new ResizeObserver(desenhar).observe(cv);
  st.alt = altura0();
  agora();
  calcular();
  carregar().then((d) => {
    st.dados = d;
    sec.dataset.pronto = "sim";
    calcular();
  }, () => {
    sec.dataset.pronto = "falha";
    $("plFalha").hidden = false;
  });
}
