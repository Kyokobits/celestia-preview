const RAD = Math.PI / 180;
export function naSuperficie(x, y, polo, lib) {
  const r2 = x * x + y * y;
  if (r2 > 1) return null;
  const a = polo * RAD, u = x * Math.cos(a) + y * Math.sin(a), v = -x * Math.sin(a) + y * Math.cos(a), z = Math.sqrt(1 - r2), b = lib.latitude * RAD;
  return { lon: (lib.longitude + Math.atan2(u, z * Math.cos(b) - v * Math.sin(b)) / RAD + 540) % 360 - 180, lat: Math.asin(Math.max(-1, Math.min(1, v * Math.cos(b) + z * Math.sin(b)))) / RAD };
}
export function luz(x, y, lado, fase) {
  const z = Math.sqrt(Math.max(0, 1 - x * x - y * y)), a = lado * RAD, i = fase * RAD;
  return (-x * Math.sin(a) + y * Math.cos(a)) * Math.sin(i) + z * Math.cos(i);
}
export function pintarDisco(px, N, v, mapa) {
  const R = N / 2 - 6, a = v.polo * RAD, ca = Math.cos(a), sa = Math.sin(a), b = v.lib.latitude * RAD, cb = Math.cos(b), sb = Math.sin(b), lon0 = v.lib.longitude + 540;
  const l = v.lado * RAD, i = v.fase * RAD, lx = -Math.sin(l) * Math.sin(i), ly = Math.cos(l) * Math.sin(i), lz = Math.cos(i), W = mapa && mapa.width, H = mapa && mapa.height;
  for (let j = 0, q = 0; j < N; j++) {
    const y = (N / 2 - j - 0.5) / R;
    for (let k = 0; k < N; k++, q += 4) {
      const x = (k + 0.5 - N / 2) / R, r2 = x * x + y * y;
      if (r2 > 1) continue;
      const z = Math.sqrt(1 - r2);
      let c0 = 176, c1 = 172, c2 = 166;
      if (mapa) {
        const u = x * ca + y * sa, w = -x * sa + y * ca, lon = (lon0 + Math.atan2(u, z * cb - w * sb) / RAD) % 360 - 180, lat = Math.asin(Math.max(-1, Math.min(1, w * cb + z * sb))) / RAD;
        const m = (Math.min(H - 1, Math.floor((90 - lat) / 180 * H)) * W + Math.floor((lon + 180) / 360 * W) % W) * 4;
        c0 = mapa.data[m];
        c1 = mapa.data[m + 1];
        c2 = mapa.data[m + 2];
      }
      const f = x * lx + y * ly + z * lz, br = 0.07 + 1.02 * Math.min(1, Math.max(0, f * 5 + 0.1)) * (0.72 + 0.28 * Math.max(0, f));
      px[q] = c0 * br;
      px[q + 1] = c1 * br;
      px[q + 2] = c2 * br;
      px[q + 3] = 255 * Math.min(1, (1 - Math.sqrt(r2)) * R);
    }
  }
}
import { instanteLocal } from "./hora-local.js?v=49e22c62d6";
import { iluminada, nomeDaFase } from "./fases-da-lua.js?v=d8c2e96b95";
import { rumo } from "./ceu-da-sua-cidade.js?v=52d7f640d7";
const $ = (id) => document.getElementById(id);
if ($("lhTela")) {
  let agora = function() {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: cid().fuso, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(/* @__PURE__ */ new Date()).filter((x) => x.type !== "literal").map((x) => [x.type, x.value]));
    inD.value = +p.year >= 1900 && +p.year <= 2099 ? `${p.year}-${p.month}-${p.day}` : "2027-01-01";
    inH.value = String(Math.floor((+p.hour * 60 + +p.minute) / 10) * 10);
  }, pintar = function() {
    marcada = 0;
    const v = ultimaVista;
    if (!v) return;
    const im = g.createImageData(N, N);
    pintarDisco(im.data, N, v, mapa);
    g.putImageData(im, 0, 0);
    tela.dataset.pintada = mapa ? "mapa" : "lisa";
  };
  const E = window.CelestiaEfemerides, sel = $("lhCidade"), inD = $("lhData"), inH = $("lhHora"), tela = $("lhTela"), N = tela.width, g = tela.getContext("2d", { willReadFrequently: true });
  const pad = (n) => String(n).padStart(2, "0"), n0 = (v) => Math.round(v).toLocaleString("pt-BR");
  const cid = () => {
    const o = sel.selectedOptions[0];
    return { nome: o.textContent.replace(/ \(.*\)$/, ""), lat: +o.dataset.lat, lon: +o.dataset.lon, alt: +o.dataset.alt, fuso: o.dataset.fuso };
  };
  const fmt = (op, d, fuso) => new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, ...op }).format(d);
  const NOME = { nova: "Lua nova", quarto_crescente: "Quarto crescente", cheia: "Lua cheia", quarto_minguante: "Quarto minguante" };
  let mapa = null, marcada = 0, ultimaVista = null, esperando = true;
  const marcar = () => {
    if (!marcada && !esperando) marcada = requestAnimationFrame(pintar);
  };
  if (!E) $("lhRes").textContent = "O motor de cálculo não carregou; recarregue a página.";
  else {
    let calcular = function() {
      const c = cid(), m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(inD.value), min = +inH.value;
      $("lhHoraV").textContent = `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
      if (!m || +m[1] < 1900 || +m[1] > 2099) {
        $("lhRes").textContent = "Escolha um dia entre 1900 e 2099.";
        return;
      }
      const [a, me, di] = [+m[1], +m[2], +m[3]], o = E.observador(c.lat, c.lon, c.alt), t = instanteLocal(a, me, di, min, c.fuso), meia = instanteLocal(a, me, di, 0, c.fuso);
      const il = E.iluminacao("lua", t), lib = E.libracao(t), v = E.vistaDaLua(t, o), pz = E.posicao("lua", t, o), np = E.nascerPor("lua", meia, o);
      const elong = il.crescendo ? 180 - il.angulo_de_fase_graus : 180 + il.angulo_de_fase_graus, h = v.altura_graus;
      ultimaVista = { polo: v.polo_graus, lado: v.lado_iluminado_graus, fase: il.angulo_de_fase_graus, lib };
      marcar();
      $("lhNome").textContent = nomeDaFase(elong);
      $("lhRes").textContent = `${Math.round(il.fracao * 100)}% iluminada, ${il.crescendo ? "crescendo" : "minguando"}. Em ${c.nome}, ${h > 0 ? `a ${Math.round(h)}° de altura, para o ${rumo(pz.azimute_graus)}` : "abaixo do horizonte nesta hora"}.`;
      const hh = (d) => d ? fmt({ hour: "2-digit", minute: "2-digit" }, d, c.fuso) : "não neste dia", km = pz.distancia_ua * 1495978707e-1;
      $("lhNasce").textContent = hh(np.nascer);
      $("lhPoe").textContent = hh(np.por);
      $("lhDist").textContent = `${n0(lib.distancia_km / 1e3)} mil km`;
      $("lhTam").textContent = `${(2 * Math.asin(1737.4 / km) / RAD * 60).toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} minutos de arco`;
      $("lua").dataset.altura = h.toFixed(2);
      $("lua").dataset.lado = v.lado_iluminado_graus.toFixed(2);
      const ch = sel.value + inD.value;
      if (ch !== chave) {
        chave = ch;
        mes(c, a, me, di, meia);
      }
    }, mes = function(c, a, me, di, meia) {
      const S = "http://www.w3.org/2000/svg";
      $("lhMes").replaceChildren(...Array.from({ length: 30 }, (_, i) => {
        const b = new Date(Date.UTC(a, me - 1, di + i)), t = instanteLocal(b.getUTCFullYear(), b.getUTCMonth() + 1, b.getUTCDate(), 1260, c.fuso), il = E.iluminacao("lua", t);
        const d = document.createElement("div"), s = document.createElementNS(S, "svg"), f = document.createElementNS(S, "circle"), p = document.createElementNS(S, "path"), x = document.createElement("span");
        s.setAttribute("viewBox", "-12 -12 24 24");
        f.setAttribute("r", "10");
        f.setAttribute("class", "lh-f");
        p.setAttribute("class", "lh-i");
        p.setAttribute("d", iluminada(il.crescendo ? 180 - il.angulo_de_fase_graus : 180 + il.angulo_de_fase_graus, 10, "sul"));
        x.textContent = `${b.getUTCDate()}/${b.getUTCMonth() + 1}`;
        s.append(f, p);
        d.append(s, x);
        return d;
      }));
      $("lhFases").replaceChildren(...E.fases(meia, 4).map((f) => {
        const li = document.createElement("li");
        li.textContent = `${NOME[f.fase]}: ${fmt({ weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }, f.data, c.fuso)}`;
        return li;
      }));
    };
    let chave = "";
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      const k = document.createElement("canvas");
      k.width = img.naturalWidth;
      k.height = img.naturalHeight;
      const q = k.getContext("2d", { willReadFrequently: true });
      q.drawImage(img, 0, 0);
      mapa = q.getImageData(0, 0, k.width, k.height);
      esperando = false;
      marcar();
    };
    const semFoto = () => {
      esperando = false;
      marcar();
    };
    img.onerror = semFoto;
    setTimeout(() => {
      if (!mapa) semFoto();
    }, 1500);
    img.src = tela.dataset.textura;
    agora();
    for (const e of [sel, inD]) e.addEventListener("change", calcular);
    inH.addEventListener("input", calcular);
    $("lhAgora").addEventListener("click", () => {
      agora();
      calcular();
    });
    calcular();
  }
}
