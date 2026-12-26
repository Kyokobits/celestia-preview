const RUMOS = ["norte", "nordeste", "leste", "sudeste", "sul", "sudoeste", "oeste", "noroeste"];
export const rumo = (az) => RUMOS[Math.round((az % 360 + 360) % 360 / 45) % 8];
export function naCupula(altura, azimute, R) {
  const r = (90 - altura) / 90 * R, a = azimute * Math.PI / 180;
  return { x: -r * Math.sin(a), y: -r * Math.cos(a) };
}
export function janela(amostras, altMin = 10, solMax = -6) {
  const ok = amostras.filter((s) => s.alt >= altMin && s.sol < solMax);
  if (!ok.length) return null;
  const melhor = ok.reduce((m, s) => s.alt > m.alt ? s : m);
  return { de: ok[0].t, ate: ok[ok.length - 1].t, melhor: melhor.t, altura: melhor.alt };
}
import { deslocamentoMin, instanteLocal, nomeUTC } from "./hora-local.js?v=49e22c62d6";
const $ = (id) => document.getElementById(id);
const sec = $("cidade");
if (sec) {
  let hojeLocal = function(fuso) {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: fuso, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(/* @__PURE__ */ new Date()).filter((x) => x.type !== "literal").map((x) => [x.type, +x.value]));
    return { data: `${p.year}-${pad(p.month)}-${pad(p.day)}`, min: p.hour * 60 + p.minute };
  }, agora = function() {
    const h = hojeLocal(cid().fuso), d = /* @__PURE__ */ new Date(h.data + "T12:00:00Z");
    inD.value = d.getUTCFullYear() >= 1900 && d.getUTCFullYear() <= 2099 ? h.data : "2027-01-01";
    inH.value = String(Math.floor(h.min / 10) * 10);
  };
  const E = window.CelestiaEfemerides;
  const ASTROS = [["sol", "Sol"], ["lua", "Lua"], ["mercurio", "Mercúrio"], ["venus", "Vênus"], ["marte", "Marte"], ["jupiter", "Júpiter"], ["saturno", "Saturno"]];
  const PLANETAS = ASTROS.slice(2);
  const sel = $("ciCidade"), inD = $("ciData"), inH = $("ciHora");
  const cid = () => {
    const o = sel.selectedOptions[0];
    return { nome: o.textContent.replace(/ \(.*\)$/, ""), lat: +o.dataset.lat, lon: +o.dataset.lon, alt: +o.dataset.alt, fuso: o.dataset.fuso };
  };
  const hhmm = (d, fuso) => d ? new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, hour: "2-digit", minute: "2-digit" }).format(d) : "—";
  const diaHora = (d, fuso) => new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(d);
  const pad = (n) => String(n).padStart(2, "0");
  if (!E) {
    $("ciRes").textContent = "O motor de cálculo não carregou; recarregue a página.";
  } else {
    let calcular = function() {
      const c = cid(), m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(inD.value);
      const min = +inH.value;
      $("ciHoraV").textContent = `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
      if (!m || +m[1] < 1900 || +m[1] > 2099) {
        $("ciRes").textContent = "Escolha um dia entre 1900 e 2099.";
        return;
      }
      const [a, me, di] = [+m[1], +m[2], +m[3]];
      const ob = E.observador(c.lat, c.lon, c.alt), meia = instanteLocal(a, me, di, 0, c.fuso), t = instanteLocal(a, me, di, min, c.fuso);
      const desl = deslocamentoMin(c.fuso, t);
      $("ciFuso").textContent = `Fuso de ${c.nome}: ${nomeUTC(desl)}${desl === -180 ? " (horário de Brasília)" : ""}.`;
      const g = $("ciAstros"), ns = "http://www.w3.org/2000/svg";
      g.replaceChildren();
      const acima = [];
      for (const [id, nome] of ASTROS) {
        const tr = sec.querySelector(`tr[data-astro="${id}"]`), np = E.nascerPor(id, meia, ob), pz = E.posicao(id, t, ob);
        const h = pz.altura_com_refracao_graus;
        tr.querySelector(".ce-n").textContent = hhmm(np.nascer, c.fuso);
        tr.querySelector(".ce-p").textContent = hhmm(np.por, c.fuso);
        tr.querySelector(".ce-a").textContent = h > 0 ? `${Math.round(h)}° de altura, para o ${rumo(pz.azimute_graus)}` : "abaixo do horizonte";
        tr.dataset.altura = h.toFixed(3);
        if (h > 0) {
          acima.push(nome);
          const q = naCupula(h, pz.azimute_graus, 110), el = document.createElementNS(ns, "g");
          el.setAttribute("class", "ce-astro ce-" + id);
          el.setAttribute("transform", `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})`);
          const ci = document.createElementNS(ns, "circle");
          ci.setAttribute("r", id === "sol" ? 9 : id === "lua" ? 7 : 3.6);
          const tx = document.createElementNS(ns, "text");
          tx.setAttribute("y", id === "sol" ? -12 : -8);
          tx.setAttribute("text-anchor", "middle");
          tx.textContent = nome;
          el.append(ci, tx);
          g.append(el);
        }
      }
      const hs = +sec.querySelector('tr[data-astro="sol"]').dataset.altura;
      $("ciCeu").setAttribute("class", "ce-ceu " + (hs > 0 ? "ce-dia" : hs > -12 ? "ce-crep" : "ce-noite"));
      sec.dataset.sol = hs > 0 ? "dia" : hs > -12 ? "crepusculo" : "noite";
      $("ciRes").textContent = `${c.nome}, ${diaHora(t, c.fuso)}: ${acima.length ? "acima do horizonte, " + acima.join(", ") : "nenhum destes astros acima do horizonte"}.`;
      const ch = sel.value + inD.value;
      if (ch !== chaveNoite) {
        chaveNoite = ch;
        noite(c, ob, a, me, di);
      }
    }, noite = function(c, ob, a, me, di) {
      const meioDia = instanteLocal(a, me, di, 720, c.fuso), s = E.nascerPor("sol", meioDia, ob);
      const lista = $("ciNoite"), itens = [];
      if (s.por && s.nascer) {
        const ts = [];
        for (let t = +s.por; t <= +s.nascer; t += 6e5) ts.push(new Date(t));
        const sol = ts.map((d) => E.posicao("sol", d, ob).altura_com_refracao_graus);
        for (const [id, nome] of PLANETAS) {
          const j = janela(ts.map((d, i) => ({ t: d, alt: E.posicao(id, d, ob).altura_com_refracao_graus, sol: sol[i] })));
          if (j) itens.push({ id, txt: `${nome}: das ${hhmm(j.de, c.fuso)} às ${hhmm(j.ate, c.fuso)}; mais alto às ${hhmm(j.melhor, c.fuso)} (${Math.round(j.altura)}°, para o ${rumo(E.posicao(id, j.melhor, ob).azimute_graus)}).` });
        }
      }
      lista.replaceChildren(...(itens.length ? itens : [{ id: "", txt: "Nenhum planeta a olho nu passa no critério esta noite." }]).map((x) => {
        const li = document.createElement("li");
        li.textContent = x.txt;
        if (x.id) li.dataset.planeta = x.id;
        return li;
      }));
      $("noite").dataset.noite = itens.map((x) => x.id).join(" ");
      const t21 = instanteLocal(a, me, di, 1260, c.fuso), il = E.iluminacao("lua", t21);
      $("ciLua").textContent = `Lua às 21 h: ${Math.round(il.fracao * 100)}% iluminada, ${il.crescendo ? "crescendo" : "minguando"}.`;
    };
    let chaveNoite = "";
    agora();
    for (const el of [sel, inD]) el.addEventListener("change", calcular);
    inH.addEventListener("input", calcular);
    $("ciAgora").addEventListener("click", () => {
      agora();
      calcular();
    });
    calcular();
  }
}
