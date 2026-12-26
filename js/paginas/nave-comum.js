export const rigWebb = (T, root) => {
  root.updateMatrixWorld(true);
  const by = {};
  root.traverse((o) => {
    const k = o.name.replace(/^James_Webb_Space_Telescope/, "");
    if (k && !by[k]) by[k] = o;
  });
  const L = ["poly_p2_l1", "poly_p2_l1_bot", "poly_p2_l2", "poly_p2_l2_bot", "poly_p2_l3", "poly_p2_l4", "poly_p2_l5"];
  const need = ["slrpnl2", "slrpnl3", "slrpnl4", "slrpnl5", "hga", "fwd_shield", "aft_shield", "aft_flap_assy", "mirror_asm_tranZ", "batwings", "joint1", "toparm1_rotY", "toparm2_rotY", "wing1", "wing2", "deprad_side1_1_rotX", "deprad_side2_1_rotX"].concat(L);
  for (let s = 1; s < 3; s++) for (let k = 2; k < 6; k++) need.push("mboom" + s + "_boom" + k + "_trany");
  if (need.some((k) => !by[k])) return null;
  const P = {};
  need.forEach((k) => {
    const o = by[k];
    P[k] = { o, A: o.parent.matrixWorld.clone().invert(), B: o.matrixWorld.clone() };
    o.matrixAutoUpdate = false;
  });
  const V = (x, y, z) => new T.Vector3(x, y, z), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), D = Math.PI / 180;
  const W = new T.Matrix4(), Q = new T.Matrix4();
  const id = () => W.identity();
  const rot = (p, ax, a) => {
    W.multiply(Q.makeTranslation(p.x, p.y, p.z)).multiply(Q.makeRotationAxis(ax, a)).multiply(Q.makeTranslation(-p.x, -p.y, -p.z));
  };
  const mov = (x, y, z) => {
    W.premultiply(Q.makeTranslation(x, y, z));
  };
  const put = (k) => {
    const it = P[k];
    it.o.matrix.copy(it.A).multiply(W).multiply(it.B);
    it.o.matrixWorldNeedsUpdate = true;
  };
  const cl = (x) => x < 0 ? 0 : x > 1 ? 1 : x, ez = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(2 - 2 * t, 2) / 2;
  const S = [
    [1.4, "Dobrado, do jeito que saiu no foguete em 25/12/2021"],
    [2.2, "25/12: o painel solar se abre, meia hora depois do lançamento"],
    [1.3, "26/12: a antena principal se solta"],
    [3.2, "28/12: as paletes do escudo solar descem"],
    [1.8, "29/12: a torre se estende e afasta os espelhos do corpo da nave"],
    [1.4, "30/12: a aba traseira do escudo se abre"],
    [3.2, "31/12 e 1/1: os braços laterais puxam o escudo para os lados"],
    [2.6, "3 e 4/1: as cinco camadas do escudo são esticadas"],
    [2.6, "5/1: o tripé do espelho secundário se abre"],
    [1.4, "6/1: o radiador se abre"],
    [3.2, "7 e 8/1: as duas asas do espelho principal se abrem e travam"],
    [1.6, "Pronto: o Webb está aberto, como está no espaço hoje"]
  ];
  const tot = S.reduce((a, s) => a + s[0], 0), ST = [];
  let acc = 0;
  S.forEach((s) => {
    ST.push([acc / tot, (acc + s[0]) / tot]);
    acc += s[0];
  });
  const pr = (t, i) => cl((t - ST[i][0]) / (ST[i][1] - ST[i][0]));
  const B = V(1.21, 3.46, 0), TP = V(1.2, 10.2, 0), S2 = V(8.27, 6.74, 0), K0 = V(4.48, 8.57, 0);
  const a1 = K0.distanceTo(TP), a2 = K0.distanceTo(S2), ang = (v) => Math.atan2(v.y, v.x);
  const r0 = ang(K0.clone().sub(TP)), q0 = ang(K0.clone().sub(S2));
  const ik = (ph) => {
    const s2 = S2.clone().sub(B).applyAxisAngle(Z, ph).add(B), dv = s2.clone().sub(TP), d = Math.min(dv.length(), a1 + a2 - 1e-6);
    const gm = Math.acos(Math.max(-1, Math.min(1, (a1 * a1 + d * d - a2 * a2) / (2 * a1 * d)))), th = ang(dv);
    const kA = V(TP.x + a1 * Math.cos(th + gm), TP.y + a1 * Math.sin(th + gm), 0), kB = V(TP.x + a1 * Math.cos(th - gm), TP.y + a1 * Math.sin(th - gm), 0), K = kA;
    return [ang(K.clone().sub(TP)) - r0, ang(K.clone().sub(s2)) - q0 - ph];
  };
  const ik0 = ik(0);
  const layY = [3.11, 3.11, 3.32, 3.32, 3.53, 3.65, 3.75], C = V(-0.24, 3.44, 0.01);
  const set = (t) => {
    let f, g;
    f = 1 - ez(pr(t, 1));
    [["slrpnl2", -2.5, 0.78, 1], ["slrpnl3", -3.605, 1.18, -1], ["slrpnl4", -4.715, 1.58, 1], ["slrpnl5", -5.82, 1.98, -1]].forEach(([k, x, y, s]) => {
      id();
      rot(V(x, y, 0), Z, s * 174 * D * f);
      put(k);
    });
    f = 1 - ez(pr(t, 2));
    id();
    rot(V(-1.33, 0.62, 1.51), X, 90 * D * f);
    put("hga");
    const pp = pr(t, 3);
    f = 1 - ez(cl(pp * 1.7));
    id();
    rot(V(3.3, 1.1, 0), Z, 88 * D * f);
    put("fwd_shield");
    f = 1 - ez(cl(pp * 1.7 - 0.7));
    id();
    rot(V(-1.45, 1.15, 0), Z, -88 * D * f);
    mov(-5 * f, 0, 0);
    put("aft_shield");
    f = 1 - ez(pr(t, 4));
    id();
    mov(0, -1.2 * f, 0);
    put("mirror_asm_tranZ");
    put("batwings");
    f = 1 - ez(pr(t, 5));
    id();
    rot(V(-10.49, 4.43, 0), Z, 150 * D * f);
    put("aft_flap_assy");
    const pb = pr(t, 6), b1 = ez(cl(pb * 1.7)), b2 = ez(cl(pb * 1.7 - 0.7));
    [[1, b1, 1], [2, b2, -1]].forEach(([s, b, sg]) => {
      for (let k = 2; k < 6; k++) {
        id();
        mov(0, 0, sg * 1 * (1 - b));
        put("mboom" + s + "_boom" + k + "_trany");
      }
    });
    const show = ez(cl((pp - 0.85) / 0.15)), eb = (b1 + b2) / 2, et = ez(pr(t, 7));
    const sz = 0.06 * show + 0.94 * eb, sy = 0.25 + 0.75 * et, m = 0.12 + 0.88 * et;
    L.forEach((k, i2) => {
      const o = P[k].o;
      o.visible = sz > 4e-3;
      id();
      mov(0, -1.5 * (1 - et) + (layY[i2] - 3.53) * (m - 1), 0);
      W.multiply(Q.makeTranslation(C.x, C.y, C.z)).multiply(Q.makeScale(1, sy, Math.max(sz, 4e-3))).multiply(Q.makeTranslation(-C.x, -C.y, -C.z));
      put(k);
    });
    const ph = 60 * D * (1 - ez(pr(t, 8)));
    id();
    rot(B, Z, ph);
    put("joint1");
    const [al, be] = ik(ph);
    id();
    rot(TP, Z, al - ik0[0]);
    put("toparm1_rotY");
    id();
    rot(S2, Z, be - ik0[1]);
    put("toparm2_rotY");
    f = 1 - ez(pr(t, 9));
    id();
    rot(V(0, 1.5, 1.415), X, -90 * D * f);
    put("deprad_side1_1_rotX");
    id();
    rot(V(0, 1.5, -1.415), X, 90 * D * f);
    put("deprad_side2_1_rotX");
    const pw = pr(t, 10);
    f = 1 - ez(cl(pw * 1.7));
    id();
    rot(V(0.9, 0, -1.55), Y, 90 * D * f);
    put("wing1");
    f = 1 - ez(cl(pw * 1.7 - 0.7));
    id();
    rot(V(0.9, 0, 1.55), Y, -90 * D * f);
    put("wing2");
    let i = S.length - 1;
    while (i > 0 && t < ST[i][0]) i--;
    return S[i][1];
  };
  return { set, tot };
};
export const PAL = [
  [/omnimirror/, "#d7dbe0", 1, 0.25],
  [/mirror_blinn/, "#d9a93c", 1, 0.22],
  [/sacells/, "#1d2b5a", 0.5, 0.3],
  [/gold/, "#cf9e3e", 1, 0.32],
  [/shld_pink|pinkmli|pnkmli|pmli/, "#c79fd0", 0.75, 0.3],
  [/shld_silv/, "#bdb3d9", 0.85, 0.25],
  [/silver|smli/, "#c6c8d2", 0.85, 0.3],
  [/blk|black|graphite|carbonfiber|straylgt|tower/, "#1c1e25", 0.25, 0.6],
  [/sc_ring/, "#9aa6bc", 0.7, 0.35],
  [/alu/, "#8f99a8", 0.8, 0.4],
  [/whitepaint|lambert1/, "#e6e6e2", 0, 0.6],
  [/voyagerdisk(emblem)?$/, "#d8ab45", 1, 0.3],
  [/voyagerdishgold|voyagerdetailgold|bronze|midtriangle/, "#c8963a", 1, 0.38],
  [/voyagerdishrods/, "#d0d0cc", 0.6, 0.4],
  [/voyagerdish$/, "#f2f1ec", 0, 0.55],
  [/voyagersilver/, "#cfd2d6", 0.95, 0.28],
  [/voyagerwhite/, "#ecebe6", 0, 0.55],
  [/voyagergrey/, "#2b2b2f", 0.4, 0.55],
  [/voyagerbase|voyagerring/, "#5e5a55", 0.6, 0.45],
  [/default/, "#bfbfbf", 0.3, 0.5]
];
export const salaDasNaves = (T) => class extends T.Scene {
  constructor() {
    super();
    const g = new T.BoxGeometry();
    g.deleteAttribute("uv");
    const pl = new T.PointLight(16777215, 5, 28, 2);
    pl.position.set(0.418, 16.199, 0.3);
    this.add(pl);
    const pr = (m, p, s, r) => {
      const o = new T.Mesh(g, m);
      o.position.set(...p);
      if (r) o.rotation.set(0, r, 0);
      o.scale.set(...s);
      this.add(o);
    };
    pr(new T.MeshStandardMaterial({ side: T.BackSide }), [-0.757, 13.219, 0.717], [31.713, 28.305, 28.591]);
    const bm = new T.MeshStandardMaterial();
    [[[-10.906, 2.009, 1.846], -0.195, [2.328, 7.905, 4.651]], [[-5.607, -0.754, -0.758], 0.994, [1.97, 1.534, 3.955]], [[6.167, 0.857, 7.803], 0.561, [3.927, 6.285, 3.687]], [[-2.017, 0.018, 6.124], 0.333, [2.002, 4.566, 2.064]], [[2.291, -0.756, -2.621], -0.286, [1.546, 1.552, 1.496]], [[-2.193, -0.369, -5.547], 0.516, [3.875, 3.487, 2.986]]].forEach(([p, r, s]) => pr(bm, p, s, r));
    [[50, [-16.116, 14.37, 8.208], [0.1, 2.428, 2.739]], [50, [-16.109, 18.021, -8.207], [0.1, 2.425, 2.751]], [17, [14.904, 12.198, -1.832], [0.15, 4.265, 6.331]], [43, [-0.462, 8.89, 14.52], [4.38, 5.441, 0.088]], [20, [3.235, 11.486, -12.541], [2.5, 2, 0.1]], [100, [0, 20, 0], [1, 0.1, 1]]].forEach(([i, p, s]) => {
      const mb = new T.MeshBasicMaterial();
      mb.color.setScalar(i);
      pr(mb, p, s);
    });
  }
};
