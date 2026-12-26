const E = window.CelestiaEfemerides;
const $ = (id) => document.getElementById(id);
const sec = $("maquina");
const INI = Date.parse(E.FAIXA.inicio), FIM = Date.parse(E.FAIXA.fim);
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const PL = [
  ["mercurio", "Mercúrio", 0.38, "mercury", 87.969],
  ["venus", "Vênus", 0.6, "venus", 224.701],
  ["terra", "Terra", 0.62, "earth", 365.256],
  ["marte", "Marte", 0.45, "mars", 686.98],
  ["jupiter", "Júpiter", 1.7, "jupiter", 4332.59],
  ["saturno", "Saturno", 1.45, "saturn", 10759.22],
  ["urano", "Urano", 1, "uranus", 30685.4],
  ["netuno", "Netuno", 0.98, "neptune", 60189]
];
const UA_KM = 1495978707e-1, C_KM_S = 299792.458, DIA = 864e5;
const fmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short" });
const n = (v, c) => v.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
const avisar = (t2) => {
  const a = $("avisos");
  if (a) {
    a.textContent = "";
    setTimeout(() => {
      a.textContent = t2;
    }, 30);
  }
};
const limitar = (x) => Math.min(FIM, Math.max(INI, x));
let t = limitar(Date.now()), tocando = false, sentido = 1;
let cena = null;
function calcular(ms) {
  const d = new Date(ms), pos = {};
  for (const [id] of PL) pos[id] = E.heliocentricaEcliptica(id, d);
  return { d, pos, lua: E.luaGeocentricaEcliptica(d), ilu: E.iluminacao("lua", d) };
}
function luz(ua) {
  const min = ua * UA_KM / C_KM_S / 60;
  if (min < 60) return n(min, min < 10 ? 1 : 0) + " min";
  const h = Math.floor(min / 60), m = Math.round(min - h * 60);
  return m === 60 ? `${h + 1} h` : `${h} h ${m} min`;
}
const tab = $("mtTab"), saidaData = $("mtData"), capData = $("mtCapData"), ir = $("mtIr");
let ultTabela = 0;
function mostrar(forcar) {
  const c = calcular(t);
  const txt = fmt.format(c.d);
  saidaData.textContent = txt;
  sec.dataset.instante = c.d.toISOString();
  const agora = performance.now();
  if (forcar || agora - ultTabela > 200) {
    ultTabela = agora;
    capData.textContent = txt;
    const T = c.pos.terra;
    for (const [id] of PL) {
      const p = c.pos[id], cel = tab.querySelector(`tr[data-astro="${id}"]`).cells;
      const dT = Math.hypot(p.x - T.x, p.y - T.y, p.z - T.z);
      cel[1].textContent = n(p.distancia_ua, 2) + " UA";
      cel[2].textContent = id === "terra" ? "—" : n(dT, 2) + " UA";
      cel[3].textContent = id === "terra" ? "—" : luz(dT);
      cel[4].textContent = n(p.longitude, 1) + "°";
    }
    $("mtLua").textContent = `Lua: a ${n(Math.round(c.lua.distancia_km / 100) * 100, 0)} km da Terra, ${n(c.ilu.fracao * 100, 0)}% iluminada, em fase ${c.ilu.crescendo ? "crescente" : "minguante"}.`;
    if (document.activeElement !== ir) {
      const d = c.d;
      ir.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }
  }
  if (cena) cena.posicionar(c);
}
function irPara(ms, anunciar) {
  const novo = limitar(ms);
  const bateu = novo !== ms;
  t = novo;
  mostrar(true);
  if (bateu) avisar("A máquina do tempo vai só de 1900 a 2100, a faixa conferida com as referências oficiais.");
  else if (anunciar) avisar("Data na cena: " + fmt.format(new Date(t)));
  return bateu;
}
for (const b of sec.querySelectorAll("[data-passo]")) b.addEventListener("click", () => {
  const p = b.dataset.passo, d = new Date(t), s = p[0] === "-" ? -1 : 1;
  if (p.endsWith("m")) d.setMonth(d.getMonth() + s);
  else d.setDate(d.getDate() + s);
  irPara(d.getTime(), true);
});
$("mtHoje").addEventListener("click", () => irPara(Date.now(), true));
ir.addEventListener("change", () => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ir.value);
  if (m) irPara(new Date(+m[1], +m[2] - 1, +m[3], 12, 0).getTime(), true);
});
const btTocar = $("mtTocar"), btSentido = $("mtSentido"), selVel = $("mtVel");
let ultQuadro = 0;
function passo(agora) {
  if (!tocando) return;
  const dt = Math.min(0.1, (agora - ultQuadro) / 1e3);
  ultQuadro = agora;
  if (irPara(t + sentido * +selVel.value * dt, false)) {
    parar();
    return;
  }
  requestAnimationFrame(passo);
}
function parar() {
  tocando = false;
  btTocar.setAttribute("aria-pressed", "false");
  btTocar.textContent = "Tocar";
  mostrar(true);
}
btTocar.addEventListener("click", () => {
  if (tocando) {
    parar();
    avisar("Parado em " + fmt.format(new Date(t)));
    return;
  }
  tocando = true;
  btTocar.setAttribute("aria-pressed", "true");
  btTocar.textContent = "Pausar";
  ultQuadro = performance.now();
  requestAnimationFrame(passo);
});
btSentido.addEventListener("click", () => {
  sentido = -sentido;
  btSentido.setAttribute("aria-pressed", sentido < 0 ? "true" : "false");
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && tocando) parar();
});
mostrar(true);
const caixa = $("mtCena"), alvo = $("mt3d");
function semCena() {
  caixa.classList.add("no3d");
  $("mtSem3d").hidden = false;
  alvo.removeAttribute("tabindex");
}
function temWebGL2() {
  try {
    return !!(window.WebGL2RenderingContext && document.createElement("canvas").getContext("webgl2"));
  } catch (e) {
    return false;
  }
}
if (!temWebGL2()) semCena();
else {
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    montar().then(() => mostrar(true)).catch((e) => {
      console.error("Celestia (máquina do tempo):", e);
      semCena();
    });
  }, { rootMargin: "150% 0px" });
  io.observe(alvo);
}
async function montar() {
  const T = await import(new URL(alvo.dataset.three, document.baseURI).href);
  const base = alvo.dataset.texturas, v = alvo.dataset.v ? "?v=" + alvo.dataset.v : "";
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
  let pr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pr);
  renderer.setSize(alvo.clientWidth, alvo.clientHeight, false);
  renderer.domElement.setAttribute("aria-hidden", "true");
  alvo.appendChild(renderer.domElement);
  const scene = new T.Scene();
  scene.background = new T.Color(131847);
  const camera = new T.PerspectiveCamera(45, alvo.clientWidth / alvo.clientHeight, 0.1, 3e3);
  const VISTA = new T.Vector3(0, 58, 74);
  camera.position.copy(VISTA);
  const controls = new T.OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: !RM, dampingFactor: 0.08, enablePan: false, minDistance: 2.5, maxDistance: 300 });
  let s = 7;
  const sorte = () => (s = s * 16807 % 2147483647) / 2147483647;
  const est = new Float32Array(2400 * 3);
  for (let i = 0; i < est.length; i += 3) {
    const u = sorte() * 2 - 1, a = sorte() * Math.PI * 2, r = Math.sqrt(1 - u * u);
    est[i] = 1200 * r * Math.cos(a);
    est[i + 1] = 1200 * u;
    est[i + 2] = 1200 * r * Math.sin(a);
  }
  const gEst = new T.BufferGeometry();
  gEst.setAttribute("position", new T.BufferAttribute(est, 3));
  scene.add(new T.Points(gEst, new T.PointsMaterial({ color: 10134453, size: 1.5, sizeAttenuation: false, transparent: true, opacity: 0.75 })));
  const carregador = new T.TextureLoader();
  const tex = (arq) => {
    const x = carregador.load(base + arq + v);
    x.colorSpace = T.SRGBColorSpace;
    x.anisotropy = 4;
    return x;
  };
  const sol = new T.Mesh(new T.SphereGeometry(2.6, 48, 32), new T.MeshBasicMaterial({ map: tex("m/t_sun.jpg") }));
  scene.add(sol);
  const tela = document.createElement("canvas");
  tela.width = tela.height = 128;
  const g2 = tela.getContext("2d"), grad = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,220,150,.75)");
  grad.addColorStop(0.35, "rgba(255,170,80,.22)");
  grad.addColorStop(1, "rgba(255,150,60,0)");
  g2.fillStyle = grad;
  g2.fillRect(0, 0, 128, 128);
  const brilho = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(tela), blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
  brilho.scale.set(13, 13, 1);
  scene.add(brilho);
  scene.add(new T.PointLight(16777215, 2.4, 0, 0));
  scene.add(new T.AmbientLight(16777215, 0.07));
  const vis = (p) => {
    const r = Math.hypot(p.x, p.y, p.z), k = 9 * Math.sqrt(r) / r;
    return new T.Vector3(p.x * k, p.z * k, -p.y * k);
  };
  const objs = {};
  for (const [id, , raio, txt] of PL) {
    const m = new T.Mesh(new T.SphereGeometry(raio, 48, 32), new T.MeshStandardMaterial({ map: tex(`m/t_${txt}.jpg`), roughness: 0.95, metalness: 0 }));
    scene.add(m);
    objs[id] = m;
  }
  {
    const r1 = 1.45 * 1.24, r2 = 1.45 * 2.3, g = new T.RingGeometry(r1, r2, 128, 1), p = g.attributes.position, uv = g.attributes.uv, w = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      w.fromBufferAttribute(p, i);
      uv.setXY(i, (w.length() - r1) / (r2 - r1), 0.5);
    }
    const anel = new T.Mesh(g, new T.MeshStandardMaterial({ map: tex("t_ring.png"), side: T.DoubleSide, transparent: true, roughness: 1, metalness: 0, depthWrite: false }));
    anel.rotation.x = -Math.PI / 2 + 26.7 * Math.PI / 180;
    objs.saturno.add(anel);
  }
  const lua = new T.Mesh(new T.SphereGeometry(0.2, 32, 16), new T.MeshStandardMaterial({ map: tex("m/t_moon.jpg"), roughness: 1, metalness: 0 }));
  scene.add(lua);
  const linhas = {};
  let centroOrbitas = null;
  const matOrb = new T.LineBasicMaterial({ color: 10934527, transparent: true, opacity: 0.22 });
  function orbitas() {
    centroOrbitas = t;
    for (const [id, , , , per] of PL) {
      const P = per * DIA, ini = Math.min(Math.max(t - P / 2, INI), FIM - P), pts = [];
      for (let i = 0; i <= 240; i++) pts.push(vis(E.heliocentricaEcliptica(id, new Date(ini + P * i / 240))));
      if (linhas[id]) {
        linhas[id].geometry.dispose();
        scene.remove(linhas[id]);
      }
      linhas[id] = new T.Line(new T.BufferGeometry().setFromPoints(pts), matOrb);
      scene.add(linhas[id]);
    }
  }
  orbitas();
  const caixaRot = $("mtRotulos"), rot = {};
  for (const [id, nome] of [["sol", "Sol"], ...PL.map((p) => [p[0], p[1]]), ["lua", "Lua"]]) {
    const e = document.createElement("span");
    e.className = "mt-rot";
    e.textContent = nome;
    caixaRot.appendChild(e);
    rot[id] = e;
  }
  const tamanho = { sol: 2.6, lua: 0.2 };
  for (const [id, , r] of PL) tamanho[id] = r;
  const pos3 = { sol: new T.Vector3() };
  const q = new T.Vector3();
  function rotulos() {
    const w = alvo.clientWidth, h = alvo.clientHeight;
    for (const id in rot) {
      const p = pos3[id];
      if (!p) continue;
      q.copy(p);
      q.y += tamanho[id] * 1.25;
      q.project(camera);
      const e = rot[id];
      if (q.z > 1 || Math.abs(q.x) > 1.1 || Math.abs(q.y) > 1.1 || id === "lua" && camera.position.distanceTo(p) > 40) {
        e.style.display = "none";
        continue;
      }
      e.style.display = "";
      e.style.transform = `translate(${((q.x + 1) / 2 * w).toFixed(1)}px,${((1 - q.y) / 2 * h).toFixed(1)}px) translate(-50%,-100%)`;
    }
  }
  const selSeguir = $("mtSeguir");
  let seguir = "sol";
  const antes = new T.Vector3();
  selSeguir.addEventListener("change", () => {
    seguir = selSeguir.value;
    const p = pos3[seguir] || pos3.sol;
    if (seguir === "sol") {
      controls.target.set(0, 0, 0);
      camera.position.copy(VISTA);
    } else {
      const dir = camera.position.clone().sub(controls.target).normalize();
      controls.target.copy(p);
      camera.position.copy(p).addScaledVector(dir, tamanho[seguir] * 7 + 4);
    }
    controls.update();
    desenhar();
    avisar(seguir === "sol" ? "Vista geral do Sistema Solar" : "Acompanhando " + selSeguir.selectedOptions[0].textContent);
  });
  function posicionar(c) {
    for (const [id] of PL) {
      const p = vis(c.pos[id]);
      objs[id].position.copy(p);
      pos3[id] = objs[id].position;
    }
    const L = c.lua, r = Math.hypot(L.x, L.y, L.z);
    lua.position.copy(objs.terra.position).add(new T.Vector3(L.x / r, L.z / r, -L.y / r).multiplyScalar(1.25));
    pos3.lua = lua.position;
    if (Math.abs(t - centroOrbitas) > 15 * 365.25 * DIA) orbitas();
    if (seguir !== "sol") {
      const p = pos3[seguir];
      antes.copy(controls.target);
      controls.target.copy(p);
      camera.position.add(p.clone().sub(antes));
    }
    desenhar();
  }
  const esf = new T.Spherical(), off = new T.Vector3();
  alvo.addEventListener("keydown", (e) => {
    const k = e.key;
    let usado = true;
    off.copy(camera.position).sub(controls.target);
    esf.setFromVector3(off);
    if (k === "ArrowLeft") esf.theta -= 0.09;
    else if (k === "ArrowRight") esf.theta += 0.09;
    else if (k === "ArrowUp") esf.phi = Math.max(0.05, esf.phi - 0.09);
    else if (k === "ArrowDown") esf.phi = Math.min(Math.PI - 0.05, esf.phi + 0.09);
    else if (k === "+" || k === "=") esf.radius = Math.max(controls.minDistance, esf.radius * 0.85);
    else if (k === "-" || k === "_") esf.radius = Math.min(controls.maxDistance, esf.radius / 0.85);
    else if (k === "Home") {
      selSeguir.value = "sol";
      selSeguir.dispatchEvent(new Event("change"));
      e.preventDefault();
      return;
    } else usado = false;
    if (!usado) return;
    e.preventDefault();
    camera.position.copy(controls.target).add(off.setFromSpherical(esf));
    controls.update();
    desenhar();
  });
  let visivel = false, pedido = 0, amostras = [], ult = 0;
  function quadro(agora) {
    pedido = 0;
    if (!visivel || document.hidden) return;
    const mexeu = controls.update();
    renderer.render(scene, camera);
    rotulos();
    if (ult) {
      amostras.push(agora - ult);
      if (amostras.length === 60) {
        const m = amostras.reduce((a, b) => a + b) / 60;
        amostras = [];
        if (m > 24 && pr > 1) {
          pr = Math.max(1, pr - 0.5);
          renderer.setPixelRatio(pr);
          renderer.setSize(alvo.clientWidth, alvo.clientHeight, false);
        }
      }
    }
    ult = agora;
    if (mexeu || tocando) desenhar();
    else ult = 0;
  }
  function desenhar() {
    if (!pedido) pedido = requestAnimationFrame(quadro);
  }
  controls.addEventListener("change", desenhar);
  new IntersectionObserver((es) => {
    visivel = es.some((e) => e.isIntersecting);
    if (visivel) desenhar();
  }).observe(alvo);
  document.addEventListener("visibilitychange", desenhar);
  new ResizeObserver(() => {
    const w = alvo.clientWidth, h = alvo.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    desenhar();
  }).observe(alvo);
  renderer.domElement.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    semCena();
  });
  carregador.manager.onLoad = desenhar;
  cena = { posicionar };
  caixa.dataset.cena = "pronta";
}
