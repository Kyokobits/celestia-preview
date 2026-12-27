import { rigWebb, PAL, salaDasNaves } from "./nave-comum.js?v=3b9cf74fd5";
const $ = (id) => document.getElementById(id);
function temWebGL2() {
  try {
    return !!(window.WebGL2RenderingContext && document.createElement("canvas").getContext("webgl2"));
  } catch (e) {
    return false;
  }
}
export function prepararNave({ comAbertura = false, aoAbrir = () => {
} } = {}) {
  const alvo = $("nv3d"), caixa = $("nvCena"), msg = $("nvMsg");
  const api = { desenhar: () => {
  } };
  const falhar = (texto) => {
    caixa.classList.add("no3d");
    $("nvSem3d").hidden = false;
    if (texto) $("nvSem3d").textContent = texto;
    $("nvZoom").hidden = true;
    msg.textContent = "";
    alvo.removeAttribute("tabindex");
  };
  if (!window.WebGL2RenderingContext) {
    falhar();
    return api;
  }
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    if (!temWebGL2()) {
      falhar();
      return;
    }
    montar(api, alvo, msg, comAbertura, aoAbrir).catch((e) => {
      console.error("Celestia (nave 3D):", e);
      falhar("Não deu para carregar o modelo 3D agora. O resto da página funciona normalmente.");
    });
  }, { threshold: 0.15 });
  io.observe(alvo);
  return api;
}
async function montar(api, alvo, msg, comAbertura, aoAbrir) {
  const url = (u) => new URL(u, document.baseURI).href;
  msg.textContent = "Carregando o modelo 3D…";
  const [N, C] = await Promise.all([import(url(alvo.dataset.three)), import(url(alvo.dataset.naves))]);
  const T = Object.assign({}, N, { PointLight: class extends N.PointLight {
    constructor(cor, i) {
      super(cor, i * Math.PI * 0.1, 0, 0);
    }
  } });
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "low-power" });
  try {
    let pr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pr);
    renderer.domElement.setAttribute("aria-hidden", "true");
    const scene = new T.Scene();
    scene.background = new T.Color(131847);
    const camera = new T.PerspectiveCamera(38, 1, 0.01, 500);
    const VISTA = new T.Vector3(3.1, 1.8, 4.7);
    camera.position.copy(VISTA);
    scene.add(new T.HemisphereLight(14674175, 1711398, 0.5 * Math.PI));
    const d1 = new T.DirectionalLight(16777215, 1.3 * Math.PI);
    d1.position.set(6, 7, 8);
    scene.add(d1);
    const d2 = new T.DirectionalLight(10467583, 0.55 * Math.PI);
    d2.position.set(-7, -2, -6);
    scene.add(d2);
    const pm = new T.PMREMGenerator(renderer), Sala = salaDasNaves(T);
    scene.environment = pm.fromScene(new Sala(), 0.04).texture;
    pm.dispose();
    const ld = new C.GLTFLoader(), dr = new C.DRACOLoader();
    dr.setDecoderPath(url(alvo.dataset.draco));
    ld.setDRACOLoader(dr);
    const g = await ld.loadAsync(url(alvo.dataset.modelo), (e) => {
      if (e.total) msg.textContent = "Carregando o modelo 3D… " + Math.min(100, Math.round(e.loaded / e.total * 100)) + "%";
    });
    dr.dispose();
    const rig = comAbertura ? rigWebb(T, g.scene) : null;
    const feitos = {};
    const cor = (m) => {
      const n = (m && m.name || "").toLowerCase();
      if (feitos[n]) return feitos[n];
      const p = PAL.find((x) => x[0].test(n));
      if (!p) {
        m.side = T.DoubleSide;
        return feitos[n] = m;
      }
      return feitos[n] = new T.MeshStandardMaterial({ name: m.name, color: new T.Color(p[1]), metalness: p[2], roughness: p[3], side: T.DoubleSide, envMapIntensity: 0.9 });
    };
    g.scene.traverse((x) => {
      if (x.isMesh) x.material = Array.isArray(x.material) ? x.material.map(cor) : cor(x.material);
    });
    const grupo = new T.Group(), cx = new T.Box3().setFromObject(g.scene), tam = cx.getSize(new T.Vector3()), meio = cx.getCenter(new T.Vector3());
    grupo.add(g.scene);
    g.scene.position.sub(meio);
    grupo.scale.setScalar(4.6 / (Math.max(tam.x, tam.y, tam.z) || 1));
    scene.add(grupo);
    alvo.appendChild(renderer.domElement);
    const controls = new T.OrbitControls(camera, renderer.domElement);
    Object.assign(controls, { enableDamping: false, enablePan: false, enableZoom: false, minDistance: 2.6, maxDistance: 18 });
    renderer.domElement.style.touchAction = "pan-y";
    let visivel = false, pedido = 0, lentos = 0;
    const quadro = () => {
      pedido = 0;
      if (!visivel || document.hidden) return;
      const t0 = performance.now();
      renderer.render(scene, camera);
      if (performance.now() - t0 > 40 && pr > 1 && ++lentos > 8) {
        pr = 1;
        renderer.setPixelRatio(pr);
        tamanho();
      }
    };
    const desenhar = () => {
      if (!pedido) pedido = requestAnimationFrame(quadro);
    };
    const tamanho = () => {
      const w = alvo.clientWidth, h = alvo.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w < h ? 62 : 38;
      camera.updateProjectionMatrix();
      desenhar();
    };
    new ResizeObserver(tamanho).observe(alvo);
    new IntersectionObserver((es) => {
      visivel = es[es.length - 1].isIntersecting;
      if (visivel) desenhar();
    }).observe(alvo);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) desenhar();
    });
    controls.addEventListener("change", desenhar);
    const esf = new T.Spherical(), off = new T.Vector3();
    const mover = (f) => {
      off.copy(camera.position);
      esf.setFromVector3(off);
      f(esf);
      esf.phi = Math.min(Math.PI - 0.05, Math.max(0.05, esf.phi));
      esf.radius = Math.min(18, Math.max(2.6, esf.radius));
      camera.position.setFromSpherical(esf);
      controls.update();
      alvo.dataset.vista = [esf.theta, esf.phi, esf.radius].map((x) => x.toFixed(2)).join(" ");
      desenhar();
    };
    const inicio = () => {
      camera.position.copy(VISTA);
      controls.update();
      delete alvo.dataset.vista;
      desenhar();
    };
    const TECLAS = { ArrowLeft: (e) => {
      e.theta -= 0.12;
    }, ArrowRight: (e) => {
      e.theta += 0.12;
    }, ArrowUp: (e) => {
      e.phi -= 0.12;
    }, ArrowDown: (e) => {
      e.phi += 0.12;
    }, "+": (e) => {
      e.radius *= 0.85;
    }, "=": (e) => {
      e.radius *= 0.85;
    }, "-": (e) => {
      e.radius /= 0.85;
    }, _: (e) => {
      e.radius /= 0.85;
    } };
    alvo.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Home") {
        e.preventDefault();
        inicio();
      } else if (Object.prototype.hasOwnProperty.call(TECLAS, e.key)) {
        e.preventDefault();
        mover(TECLAS[e.key]);
      }
    });
    const zoom = $("nvZoom");
    zoom.hidden = false;
    zoom.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const z = +b.dataset.z;
      if (z > 0) mover(TECLAS["+"]);
      else if (z < 0) mover(TECLAS["-"]);
      else inicio();
    });
    msg.textContent = "";
    api.desenhar = desenhar;
    if (rig) aoAbrir(rig);
    alvo.dataset.pronto = "1";
    tamanho();
  } catch (e) {
    renderer.dispose();
    renderer.domElement.remove();
    throw e;
  }
}
