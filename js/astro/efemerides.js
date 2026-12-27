(function(raiz, fabrica) {
  "use strict";
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("../../vendor/astronomy-engine-2.1.19/astronomy.browser.min.js"));
  else raiz.CelestiaEfemerides = fabrica(raiz.Astronomy);
})(typeof self !== "undefined" ? self : this, function(A) {
  "use strict";
  if (!A || typeof A.Equator !== "function") throw new Error("Celestia: o Astronomy Engine não foi carregado antes do efemerides.js");
  A.SetDeltaTFunction(A.DeltaT_JplHorizons);
  var FAIXA = { inicio: new Date(Date.UTC(1900, 0, 1)), fim: new Date(Date.UTC(2100, 11, 31, 23, 59, 59)) };
  var CORPOS = { sol: "Sun", lua: "Moon", mercurio: "Mercury", venus: "Venus", marte: "Mars", jupiter: "Jupiter", saturno: "Saturn", urano: "Uranus", netuno: "Neptune" };
  var PLANETAS = ["mercurio", "venus", "terra", "marte", "jupiter", "saturno", "urano", "netuno"];
  var CORPO_TERRA = { terra: "Earth" };
  var FASES = ["nova", "quarto_crescente", "cheia", "quarto_minguante"];
  var ECLIPSE = { total: "total", annular: "anular", partial: "parcial", penumbral: "penumbral" };
  var VERSAO = "Astronomy Engine 2.1.19";
  var MODELOS = {
    posicao: { modelo: VERSAO + " (VSOP87 e NOVAS C 3.1; Lua: teoria de Chapront)", referencia: "NASA/JPL Horizons (DE441)", tolerancia: "60″ (1 minuto de arco) em ascensão reta/declinação e em azimute/altura; distância 0,05%" },
    iluminacao: { modelo: VERSAO, referencia: "NASA/JPL Horizons (fração iluminada)", tolerancia: "0,005 na fração iluminada" },
    heliocentrica: { modelo: VERSAO + " (VSOP87)", referencia: "NASA/JPL Horizons (vetores, DE441)", tolerancia: "60″ na direção vista do Sol e 0,05% na distância" },
    heliocentricaEcliptica: { modelo: VERSAO + " (VSOP87, girado para a eclíptica J2000)", referencia: "NASA/JPL Horizons (vetores na eclíptica J2000, 20 datas de 1901 a 2091)", tolerancia: "60″ (1′) em longitude e latitude eclípticas; 0,05% na distância" },
    luaGeocentricaEcliptica: { modelo: VERSAO + " (teoria de Chapront, girada para a eclíptica J2000)", referencia: "NASA/JPL Horizons (vetores da Lua em relação ao centro da Terra, eclíptica J2000, 20 datas)", tolerancia: "60″ em longitude e latitude; 0,05% na distância" },
    luasGalileanas: { modelo: VERSAO + " (teoria L1.2 de Lieske)", referencia: "NASA/JPL Horizons (vetores em relação a Júpiter)", tolerancia: "1% da distância a Júpiter na posição de cada lua" },
    luasGalileanasNoCeu: { modelo: VERSAO + " (L1.2 de Lieske e VSOP87; corrigido do tempo de luz)", referencia: "NASA/JPL Horizons (posições astrométricas de Júpiter e das luas vistas do centro da Terra)", tolerancia: "2% da separação entre a lua e Júpiter, ou 1″, o que for maior" },
    nascerPor: { modelo: VERSAO + " (borda superior, refração padrão)", referencia: "U.S. Naval Observatory (API v4)", tolerancia: "60 s (o USNO arredonda ao minuto)" },
    fases: { modelo: VERSAO, referencia: "U.S. Naval Observatory (API v4)", tolerancia: "150 s (1′ de longitude da Lua ≈ 2 min, mais o arredondamento do USNO)" },
    estacoes: { modelo: VERSAO, referencia: "U.S. Naval Observatory (API v4)", tolerancia: "120 s" },
    libracao: { modelo: VERSAO + " (libração óptica, Meeus)", referencia: "NASA/JPL Horizons (quantidade 14: ponto sub-observador da Lua visto do centro da Terra, 20 datas de 1901 a 2091)", tolerancia: "0,05° (3′) em longitude e latitude" },
    separacao: { modelo: VERSAO + " (vetores geocêntricos aparentes: tempo de luz e aberração)", referencia: "NASA/JPL Horizons (ascensão reta e declinação aparentes vistas do centro da Terra, de 10 em 10 minutos, em 9 encontros de 1961 a 2040)", tolerancia: "60″ (1′) na separação" },
    conjuncoes: { modelo: VERSAO + " (mínimos da separação, amostrada a cada dia ou a cada hora com a Lua e refinada por seção áurea)", referencia: "NASA/JPL Horizons (idem; mínimo da separação interpolado)", tolerancia: "60″ (1′) na separação mínima (critério da ficha CE5)" },
    oposicao: { modelo: VERSAO + " (SearchRelativeLongitude: longitudes heliocêntricas da Terra e do planeta iguais)", referencia: "NASA/JPL Horizons (longitudes eclípticas aparentes da data do planeta e do Sol vistas do centro da Terra, de hora em hora, 6 oposições de 1956 a 2035)", tolerancia: "diferença de longitude a até 60″ (1′) de 180° no instante calculado" },
    longitudeSolar: { modelo: VERSAO + " (vetor geocêntrico aparente do Sol girado para a eclíptica J2000)", referencia: "NASA/JPL Horizons (vetores do Sol vistos do centro da Terra, eclíptica J2000, LT+S, 20 datas de 1901 a 2096)", tolerancia: "60″ (1′)" },
    instanteLongitudeSolar: { modelo: VERSAO + " (bissecção da longitude solar J2000 até 1 s)", referencia: "idem; e as datas dos máximos do IMO Meteor Shower Calendar 2026 (26 chuvas, dia em UT)", tolerancia: "a longitude no instante encontrado a até 60″ do pedido; o dia UT igual ao da IMO" },
    horizonteJ2000: { modelo: VERSAO + " (Rotation_EQJ_HOR: precessão, nutação e rotação da Terra; sem aberração nem refração)", referencia: "NASA/JPL Horizons (Netuno visto de 3 capitais em 8 datas de 1902 a 2098: direção astrométrica J2000 × azimute e altura aparentes sem atmosfera)", tolerancia: "60″ (1′) na altura e no azimute (× cos da altura)" },
    matrizHorizonteJ2000: { modelo: VERSAO + " (a mesma rotação da horizonteJ2000, para muitas direções de uma vez)", referencia: "a mesma da horizonteJ2000", tolerancia: "60″ (1′) na altura e no azimute (× cos da altura)" },
    constelacao: { modelo: VERSAO + " (limites oficiais de 1930 em coordenadas de 1875, tabela de N. Roman, 1987)", referencia: 'IAU Catalog of Star Names (coluna "Con", 451 estrelas)', tolerancia: "a mesma sigla em todas as estrelas" },
    eclipseSolarLocal: { modelo: VERSAO + " (SearchLocalSolarEclipse: raio do Sol de 695.700 km e da Lua de 1.737,4 km)", referencia: "NASA/JPL Horizons (separação e diâmetros aparentes do Sol e da Lua vistos da capital, de minuto em minuto, em 14 casos de 1947 a 2099)", tolerancia: "60 s no começo, no máximo e no fim; 0,01 na fração do disco coberta; mesmo tipo" },
    solELua: { modelo: VERSAO + " (direções aparentes vistas do lugar)", referencia: "a mesma da eclipseSolarLocal", tolerancia: "20″ na separação entre os centros e 2″ nos raios" },
    fasesEclipseLunar: { modelo: VERSAO + " (SearchLunarEclipse para o máximo; sombra da Terra pela regra de Danjon, a dos catálogos da NASA: raio = 1,01 × paralaxe da Lua ∓ raio do Sol + paralaxe do Sol)", referencia: "NASA, catálogos de Fred Espenak (duração das fases parcial e total)", tolerancia: "2 min na duração (o catálogo arredonda ao minuto)" },
    vistaDaLua: { modelo: VERSAO + " (polo norte da Lua pelo modelo da IAU; direções aparentes vistas do lugar)", referencia: "NASA/JPL Horizons (ângulo do polo, direção do Sol e ângulo horário da Lua em 3 capitais e 8 datas de 1902 a 2098)", tolerancia: "0,5° nos dois ângulos" },
    eclipses: { modelo: VERSAO, referencia: "NASA, catálogos de Fred Espenak (instante do máximo, em TD)", tolerancia: "60 s no instante do máximo; tipo igual (híbrido = total no máximo)" }
  };
  function data(d, nome) {
    if (!(d instanceof Date) || !isFinite(d.getTime())) throw new TypeError((nome || "data") + ": precisa ser uma data válida");
    if (d < FAIXA.inicio || d > FAIXA.fim) throw new RangeError((nome || "data") + " fora da faixa conferida (1900 a 2100)");
    return d;
  }
  function corpo(c) {
    if (!Object.prototype.hasOwnProperty.call(CORPOS, c)) throw new TypeError("corpo desconhecido: " + c);
    return CORPOS[c];
  }
  function numero(v, min, max, nome) {
    if (typeof v !== "number" || !isFinite(v) || v < min || v > max) throw new RangeError(nome + " fora do intervalo (" + min + " a " + max + ")");
    return v;
  }
  function observador(latitude, longitude, altitudeM) {
    var o = new A.Observer(numero(latitude, -90, 90, "latitude"), numero(longitude, -180, 180, "longitude"), numero(altitudeM || 0, -500, 9e3, "altitude"));
    return o;
  }
  function obs(o) {
    if (!(o instanceof A.Observer)) throw new TypeError("use CelestiaEfemerides.observador(latitude, longitude, altitude)");
    return o;
  }
  function posicao(c, d, o) {
    var t = data(d), b = corpo(c), ob = obs(o);
    var eq = A.Equator(b, t, ob, true, true);
    var hz = A.Horizon(t, ob, eq.ra, eq.dec);
    var hr = A.Horizon(t, ob, eq.ra, eq.dec, "normal");
    return {
      ascensao_reta_horas: eq.ra,
      declinacao_graus: eq.dec,
      distancia_ua: eq.dist,
      // refração padrão do Astronomy Engine: ~0,48° no horizonte; abaixo dele não tem sentido físico e o motor a faz cair
      // de forma contínua até 0 em −90° (sem saltos numa curva de altura). "Acima do horizonte" = altura_com_refracao > 0
      azimute_graus: hz.azimuth,
      altura_graus: hz.altitude,
      altura_com_refracao_graus: hr.altitude
    };
  }
  function iluminacao(c, d) {
    var t = data(d), b = corpo(c);
    if (b === "Sun") throw new TypeError("o Sol não tem fase");
    var i = A.Illumination(b, t);
    var r = { fracao: i.phase_fraction, angulo_de_fase_graus: i.phase_angle };
    if (b === "Moon") {
      var lon = A.MoonPhase(t);
      r.elongacao_graus = lon;
      r.crescendo = lon < 180;
    }
    return r;
  }
  function heliocentrica(c, d) {
    var t = data(d);
    var b = c === "terra" ? CORPO_TERRA.terra : corpo(c);
    if (b === "Sun" || b === "Moon") throw new TypeError("heliocentrica: só os oito planetas");
    var v = A.HelioVector(b, t);
    return { x: v.x, y: v.y, z: v.z };
  }
  function heliocentricaEcliptica(c, d) {
    var q = heliocentrica(c, d), m = A.Rotation_EQJ_ECL().rot;
    var x = m[0][0] * q.x + m[1][0] * q.y + m[2][0] * q.z, y = m[0][1] * q.x + m[1][1] * q.y + m[2][1] * q.z, z = m[0][2] * q.x + m[1][2] * q.y + m[2][2] * q.z;
    var r = Math.hypot(x, y, z);
    return { x, y, z, longitude: (Math.atan2(y, x) * 180 / Math.PI + 360) % 360, latitude: Math.asin(z / r) * 180 / Math.PI, distancia_ua: r };
  }
  function luaGeocentricaEcliptica(d) {
    var q = A.GeoMoon(A.MakeTime(data(d))), m = A.Rotation_EQJ_ECL().rot;
    var x = m[0][0] * q.x + m[1][0] * q.y + m[2][0] * q.z, y = m[0][1] * q.x + m[1][1] * q.y + m[2][1] * q.z, z = m[0][2] * q.x + m[1][2] * q.y + m[2][2] * q.z;
    var r = Math.hypot(x, y, z);
    return { x, y, z, longitude: (Math.atan2(y, x) * 180 / Math.PI + 360) % 360, latitude: Math.asin(z / r) * 180 / Math.PI, distancia_km: r * 1495978707e-1 };
  }
  function libracao(d) {
    var L = A.Libration(A.MakeTime(data(d)));
    return { longitude: (L.elon % 360 + 540) % 360 - 180, latitude: L.elat, distancia_km: L.dist_km, diametro_graus: L.diam_deg };
  }
  function luasGalileanasNoCeu(d) {
    var t = A.MakeTime(data(d)), RJ = 71492 / 1495978707e-1;
    var terra = A.HelioVector(A.Body.Earth, t), tl = t, g;
    for (var i = 0; i < 2; i++) {
      var j = A.HelioVector(A.Body.Jupiter, tl);
      g = { x: j.x - terra.x, y: j.y - terra.y, z: j.z - terra.z };
      tl = t.AddDays(-Math.hypot(g.x, g.y, g.z) / A.C_AUDAY);
    }
    var dist = Math.hypot(g.x, g.y, g.z), n = { x: g.x / dist, y: g.y / dist, z: g.z / dist };
    var h = Math.hypot(n.x, n.y), e = { x: -n.y / h, y: n.x / h, z: 0 };
    var no = { x: n.y * e.z - n.z * e.y, y: n.z * e.x - n.x * e.z, z: n.x * e.y - n.y * e.x };
    var m = A.JupiterMoons(tl), seg = 180 / Math.PI * 3600 / dist, r = {};
    var proj = function(s) {
      var le = s.x * e.x + s.y * e.y + s.z * e.z, nn = s.x * no.x + s.y * no.y + s.z * no.z, pr = s.x * n.x + s.y * n.y + s.z * n.z;
      return { leste_seg: le * seg, norte_seg: nn * seg, leste_rj: le / RJ, norte_rj: nn / RJ, atras: pr > 0 };
    };
    r.io = proj(m.io);
    r.europa = proj(m.europa);
    r.ganimedes = proj(m.ganymede);
    r.calisto = proj(m.callisto);
    r.distancia_ua = dist;
    r.raio_jupiter_seg = RJ * seg;
    return r;
  }
  function luasGalileanas(d) {
    var m = A.JupiterMoons(data(d));
    var p = function(s) {
      return { x: s.x, y: s.y, z: s.z };
    };
    return { io: p(m.io), europa: p(m.europa), ganimedes: p(m.ganymede), calisto: p(m.callisto) };
  }
  function nascerPor(c, inicio, o) {
    var t = data(inicio, "inicio"), b = corpo(c), ob = obs(o);
    data(new Date(t.getTime() + 864e5), "inicio + 24 h");
    var n = A.SearchRiseSet(b, ob, 1, t, 1), p = A.SearchRiseSet(b, ob, -1, t, 1);
    return { nascer: n ? n.date : null, por: p ? p.date : null };
  }
  function fases(d, quantas) {
    var n = numero(quantas === void 0 ? 4 : quantas, 1, 60, "quantas"), q = A.SearchMoonQuarter(data(d)), r = [];
    for (var i = 0; i < n && q.time.date <= FAIXA.fim; i++) {
      r.push({ fase: FASES[q.quarter], data: q.time.date });
      q = A.NextMoonQuarter(q);
    }
    return r;
  }
  function estacoes(ano) {
    numero(ano, 1900, 2100, "ano");
    if (ano % 1 !== 0) throw new RangeError("ano: precisa ser inteiro");
    var s = A.Seasons(ano);
    return { equinocio_marco: s.mar_equinox.date, solsticio_junho: s.jun_solstice.date, equinocio_setembro: s.sep_equinox.date, solsticio_dezembro: s.dec_solstice.date };
  }
  function eclipsesSolares(d, quantos) {
    var n = numero(quantos === void 0 ? 1 : quantos, 1, 30, "quantos"), e = A.SearchGlobalSolarEclipse(data(d)), r = [];
    for (var i = 0; i < n && e.peak.date <= FAIXA.fim; i++) {
      r.push({ maximo: e.peak.date, tipo: ECLIPSE[e.kind] });
      e = A.NextGlobalSolarEclipse(e.peak);
    }
    return r;
  }
  function eclipsesLunares(d, quantos) {
    var n = numero(quantos === void 0 ? 1 : quantos, 1, 30, "quantos"), e = A.SearchLunarEclipse(data(d)), r = [];
    for (var i = 0; i < n && e.peak.date <= FAIXA.fim; i++) {
      r.push({ maximo: e.peak.date, tipo: ECLIPSE[e.kind] });
      e = A.NextLunarEclipse(e.peak);
    }
    return r;
  }
  function separacao(c1, c2, d) {
    var t = A.MakeTime(data(d)), a = corpo(c1), b = corpo(c2);
    if (a === b) throw new TypeError("separacao: dois astros diferentes");
    return A.AngleBetween(A.GeoVector(a, t, true), A.GeoVector(b, t, true));
  }
  function conjuncoes(c1, c2, ini, fim) {
    var t0 = +data(ini, "ini"), t1 = +data(fim, "fim");
    if (t1 <= t0 || t1 - t0 > 400 * 864e5) throw new RangeError("conjuncoes: intervalo de até 400 dias");
    var passo = corpo(c1) === "Moon" || corpo(c2) === "Moon" ? 36e5 : 864e5, r = [];
    var sep = function(t) {
      return separacao(c1, c2, new Date(t));
    };
    var a = t0, sa = sep(a), b = Math.min(t0 + passo, t1), sb = sep(b);
    while (b < t1) {
      var c = Math.min(b + passo, t1), sc = sep(c);
      if (sb < sa && sb <= sc) {
        var lo = a, hi = c, g = (Math.sqrt(5) - 1) / 2, x1 = hi - g * (hi - lo), x2 = lo + g * (hi - lo), f1 = sep(x1), f2 = sep(x2);
        while (hi - lo > 1e3) {
          if (f1 < f2) {
            hi = x2;
            x2 = x1;
            f2 = f1;
            x1 = hi - g * (hi - lo);
            f1 = sep(x1);
          } else {
            lo = x1;
            x1 = x2;
            f1 = f2;
            x2 = lo + g * (hi - lo);
            f2 = sep(x2);
          }
        }
        var tm = (lo + hi) / 2;
        r.push({ data: new Date(Math.round(tm)), separacao_graus: sep(tm) });
      }
      a = b;
      sa = sb;
      b = c;
      sb = sc;
    }
    return r;
  }
  function oposicao(c, d) {
    var b = corpo(c);
    if (["Mars", "Jupiter", "Saturn", "Uranus", "Neptune"].indexOf(b) < 0) throw new TypeError("oposicao: só Marte, Júpiter, Saturno, Urano e Netuno");
    var t = A.SearchRelativeLongitude(b, 0, A.MakeTime(data(d)));
    return data(t.date, "oposição");
  }
  function longitudeSolar(d) {
    var v = A.RotateVector(A.Rotation_EQJ_ECL(), A.GeoVector("Sun", A.MakeTime(data(d)), true));
    var l = Math.atan2(v.y, v.x) * 180 / Math.PI;
    return l < 0 ? l + 360 : l;
  }
  function instanteLongitudeSolar(lambda, d) {
    if (!(isFinite(lambda) && lambda >= 0 && lambda < 360)) throw new RangeError("instanteLongitudeSolar: 0 ≤ λ < 360");
    var t0 = +data(d), falta = function(t) {
      return ((lambda - longitudeSolar(new Date(t))) % 360 + 360) % 360;
    };
    var est = t0 + falta(t0) / 0.9856 * 864e5, lo = Math.max(t0, est - 4 * 864e5), hi = est + 4 * 864e5;
    if (falta(lo) > 180) lo = t0;
    for (var i = 0; i < 60 && hi - lo > 1e3; i++) {
      var m = (lo + hi) / 2;
      if (falta(m) < 180 && falta(m) > 0) lo = m;
      else hi = m;
    }
    return data(new Date(Math.round((lo + hi) / 2)), "longitude solar");
  }
  function horizonteJ2000(raHoras, decGraus, d, o) {
    if (!(isFinite(raHoras) && isFinite(decGraus) && Math.abs(decGraus) <= 90)) throw new RangeError("horizonteJ2000: coordenadas inválidas");
    var t = A.MakeTime(data(d)), ob = obs(o);
    var v = A.RotateVector(A.Rotation_EQJ_HOR(t, ob), A.VectorFromSphere(new A.Spherical(decGraus, raHoras * 15, 1), t));
    var h = A.HorizonFromVector(v, null);
    return { altura_graus: h.lat, azimute_graus: h.lon };
  }
  function matrizHorizonteJ2000(d, o) {
    var r = A.Rotation_EQJ_HOR(A.MakeTime(data(d)), obs(o)).rot;
    return [[r[0][0], r[1][0], r[2][0]], [-r[0][1], -r[1][1], -r[2][1]], [r[0][2], r[1][2], r[2][2]]];
  }
  function constelacao(raHoras, decGraus) {
    if (!(isFinite(raHoras) && isFinite(decGraus) && Math.abs(decGraus) <= 90)) throw new RangeError("constelacao: coordenadas inválidas");
    return A.Constellation(raHoras, decGraus).symbol;
  }
  function eclipseSolarLocal(d, o) {
    var e = A.SearchLocalSolarEclipse(data(d), obs(o));
    if (e.partial_end.time.date > FAIXA.fim) return null;
    var p = function(x) {
      return x ? { data: x.time.date, altura_graus: x.altitude } : null;
    };
    return { tipo: ECLIPSE[e.kind], coberto: e.obscuration, inicio: p(e.partial_begin), centro_inicio: p(e.total_begin), maximo: p(e.peak), centro_fim: p(e.total_end), fim: p(e.partial_end) };
  }
  function noCeu(v, t, ob) {
    var h = A.RotateVector(A.Rotation_EQD_HOR(t, ob), v), r = Math.sqrt(h.x * h.x + h.y * h.y + h.z * h.z);
    return [h.x / r, h.y / r, h.z / r];
  }
  function esc3(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }
  function moldura(m) {
    var c = [-m[2] * m[0], -m[2] * m[1], 1 - m[2] * m[2]], r = Math.sqrt(esc3(c, c)) || 1;
    c = [c[0] / r, c[1] / r, c[2] / r];
    return { cima: c, direita: [m[1] * c[2] - m[2] * c[1], m[2] * c[0] - m[0] * c[2], m[0] * c[1] - m[1] * c[0]] };
  }
  function vetorDoLugar(c, t, ob) {
    return A.Equator(corpo(c), t, ob, true, true).vec;
  }
  function solELua(d, o) {
    var t = A.MakeTime(data(d)), ob = obs(o), vs = vetorDoLugar("sol", t, ob), vl = vetorDoLugar("lua", t, ob);
    var raio = function(v, km) {
      return Math.asin(km / (Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) * A.KM_PER_AU)) * 180 / Math.PI;
    };
    var s = noCeu(vs, t, ob), l = noCeu(vl, t, ob), m = moldura(s), dx = esc3(l, m.direita) * 180 / Math.PI, dy = esc3(l, m.cima) * 180 / Math.PI;
    var sep = A.AngleBetween(vs, vl), rs = raio(vs, 695700), rl = raio(vl, 1737.4);
    return { separacao_graus: sep, raio_sol_graus: rs, raio_lua_graus: rl, direita_graus: dx, cima_graus: dy, coberto: discoCoberto(rs, rl, sep) };
  }
  function discoCoberto(a, b, s) {
    if (s >= a + b) return 0;
    if (s <= Math.abs(a - b)) return b >= a ? 1 : b * b / (a * a);
    var x = (s * s + a * a - b * b) / (2 * s), y = s - x;
    return (a * a * Math.acos(x / a) - x * Math.sqrt(a * a - x * x) + b * b * Math.acos(y / b) - y * Math.sqrt(b * b - y * y)) / (Math.PI * a * a);
  }
  function fasesEclipseLunar(d) {
    var m = A.SearchLunarEclipse(data(d)).peak, GRAUS = 180 / Math.PI;
    var folga = function(k) {
      return function(min) {
        var t = m.AddDays(min / 1440), l = A.GeoVector(A.Body.Moon, t, true), s = A.GeoVector(A.Body.Sun, t, true);
        var tam = function(v, km) {
          return Math.asin(km / (Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) * A.KM_PER_AU)) * GRAUS;
        };
        var pl = tam(l, 6378.137), ps = tam(s, 6378.137), rs = tam(s, 695700), rl = tam(l, 1737.4), umbra = 1.01 * pl - rs + ps;
        return 180 - A.AngleBetween(l, s) - (k === "penumbra" ? 1.01 * pl + rs + ps + rl : k === "parcial" ? umbra + rl : umbra - rl);
      };
    };
    var fase = function(k) {
      var g = folga(k);
      if (g(0) >= 0) return null;
      var lim = function(sinal) {
        var a = 0, b = 240;
        while (b - a > 1 / 120) {
          var x = (a + b) / 2;
          if (g(sinal * x) < 0) a = x;
          else b = x;
        }
        return new Date(+m.date + sinal * a * 6e4);
      };
      return { inicio: lim(-1), fim: lim(1) };
    };
    var r = { tipo: null, maximo: m.date, penumbra: fase("penumbra"), parcial: fase("parcial"), total: fase("total") };
    if (!r.penumbra || r.penumbra.fim > FAIXA.fim) return null;
    r.tipo = r.total ? "total" : r.parcial ? "parcial" : "penumbral";
    return r;
  }
  function vistaDaLua(d, o) {
    var t = A.MakeTime(data(d)), ob = obs(o), l = noCeu(vetorDoLugar("lua", t, ob), t, ob), s = noCeu(vetorDoLugar("sol", t, ob), t, ob), m = moldura(l);
    var p = noCeu(A.RotateVector(A.Rotation_EQJ_EQD(t), A.RotationAxis(A.Body.Moon, t).north), t, ob);
    var ang = function(v) {
      return (Math.atan2(-esc3(v, m.direita), esc3(v, m.cima)) * 180 / Math.PI + 360) % 360;
    };
    return { polo_graus: ang(p), lado_iluminado_graus: ang(s), altura_graus: posicao("lua", d, o).altura_com_refracao_graus };
  }
  function deTempoTerrestre(diaJuliano) {
    return A.AstroTime.FromTerrestrialTime(numero(diaJuliano, 2415020, 2488070, "dia juliano") - 2451545).date;
  }
  Object.keys(MODELOS).forEach(function(k) {
    Object.freeze(MODELOS[k]);
  });
  Object.freeze(MODELOS);
  var api = {
    VERSAO,
    FAIXA: Object.freeze({ inicio: FAIXA.inicio.toISOString(), fim: FAIXA.fim.toISOString() }),
    CORPOS: Object.keys(CORPOS),
    PLANETAS: PLANETAS.slice(),
    MODELOS,
    observador,
    posicao,
    iluminacao,
    heliocentrica,
    heliocentricaEcliptica,
    luaGeocentricaEcliptica,
    libracao,
    luasGalileanas,
    luasGalileanasNoCeu,
    nascerPor,
    fases,
    estacoes,
    eclipsesSolares,
    eclipsesLunares,
    separacao,
    conjuncoes,
    oposicao,
    longitudeSolar,
    instanteLongitudeSolar,
    horizonteJ2000,
    matrizHorizonteJ2000,
    constelacao,
    eclipseSolarLocal,
    solELua,
    fasesEclipseLunar,
    vistaDaLua,
    deTempoTerrestre
  };
  return Object.freeze(api);
});
