/* Celestia: motor de cálculo astronômico (etapa M1). Camada fina e própria sobre o Astronomy Engine 2.1.19 (MIT,
   vendor/astronomy-engine-2.1.19/): expõe SÓ o que as páginas do céu e do laboratório vão usar, em português, com
   datas JavaScript (UTC) e unidades no nome. Nenhuma página carrega este arquivo ainda (as etapas SS, LB e CE o usarão).

   Regras (docs/MOTOR_CALCULO.md):
   - Tudo o que sai daqui é cálculo (selo "calc", P1): nada é dado observado nem previsão oficial.
   - Cada função tem modelo, referência oficial e tolerância conferida por teste (MODELOS, abaixo). Função nova só entra
     com referência oficial e teste (testes/calculo-dados.spec.js), nunca "porque parece certo".
   - Datas só dentro da FAIXA testada (1900–2100); fora dela, RangeError (a máquina do tempo limita as datas). Os resultados
     também: listas param no fim da faixa e o nascer/pôr exige as 24 h de busca dentro dela.
   - ΔT (diferença entre o Tempo Terrestre e o tempo da rotação da Terra): o modelo do JPL Horizons
     (Astronomy.DeltaT_JplHorizons), que concorda com as referências dos testes. O padrão do Astronomy Engine
     (Espenak–Meeus) diverge do valor atual em alguns segundos e chega a 79″ na Lua em 2099. Para datas futuras, o ΔT
     não é conhecido: a incerteza aparece como alguns segundos nos horários e está registrada na documentação.

   Uso no navegador: <script src="vendor/astronomy-engine-2.1.19/astronomy.browser.min.js"> e depois este arquivo
   → window.CelestiaEfemerides. No Node (testes): require('site/js/astro/efemerides.js'). */
(function (raiz, fabrica) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('../../vendor/astronomy-engine-2.1.19/astronomy.browser.min.js'));
  else raiz.CelestiaEfemerides = fabrica(raiz.Astronomy);
}(typeof self !== 'undefined' ? self : this, function (A) {
  'use strict';
  if (!A || typeof A.Equator !== 'function') throw new Error('Celestia: o Astronomy Engine não foi carregado antes do efemerides.js');
  A.SetDeltaTFunction(A.DeltaT_JplHorizons);

  var FAIXA = { inicio: new Date(Date.UTC(1900, 0, 1)), fim: new Date(Date.UTC(2100, 11, 31, 23, 59, 59)) };
  var CORPOS = { sol: 'Sun', lua: 'Moon', mercurio: 'Mercury', venus: 'Venus', marte: 'Mars', jupiter: 'Jupiter', saturno: 'Saturn', urano: 'Uranus', netuno: 'Neptune' };
  var PLANETAS = ['mercurio', 'venus', 'terra', 'marte', 'jupiter', 'saturno', 'urano', 'netuno'];
  var CORPO_TERRA = { terra: 'Earth' };
  var FASES = ['nova', 'quarto_crescente', 'cheia', 'quarto_minguante'];
  var ECLIPSE = { total: 'total', annular: 'anular', partial: 'parcial', penumbral: 'penumbral' };
  var VERSAO = 'Astronomy Engine 2.1.19';

  // Modelo, referência e tolerância de cada função (a mesma tolerância que o teste cobra). Medidas: docs/MOTOR_CALCULO.md.
  var MODELOS = {
    posicao: { modelo: VERSAO + ' (VSOP87 e NOVAS C 3.1; Lua: teoria de Chapront)', referencia: 'NASA/JPL Horizons (DE441)', tolerancia: '60″ (1 minuto de arco) em ascensão reta/declinação e em azimute/altura; distância 0,05%' },
    iluminacao: { modelo: VERSAO, referencia: 'NASA/JPL Horizons (fração iluminada)', tolerancia: '0,005 na fração iluminada' },
    heliocentrica: { modelo: VERSAO + ' (VSOP87)', referencia: 'NASA/JPL Horizons (vetores, DE441)', tolerancia: '60″ na direção vista do Sol e 0,05% na distância' },
    luasGalileanas: { modelo: VERSAO + ' (teoria L1.2 de Lieske)', referencia: 'NASA/JPL Horizons (vetores em relação a Júpiter)', tolerancia: '1% da distância a Júpiter na posição de cada lua' },
    nascerPor: { modelo: VERSAO + ' (borda superior, refração padrão)', referencia: 'U.S. Naval Observatory (API v4)', tolerancia: '60 s (o USNO arredonda ao minuto)' },
    fases: { modelo: VERSAO, referencia: 'U.S. Naval Observatory (API v4)', tolerancia: '150 s (1′ de longitude da Lua ≈ 2 min, mais o arredondamento do USNO)' },
    estacoes: { modelo: VERSAO, referencia: 'U.S. Naval Observatory (API v4)', tolerancia: '120 s' },
    eclipses: { modelo: VERSAO, referencia: 'NASA, catálogos de Fred Espenak (instante do máximo, em TD)', tolerancia: '60 s no instante do máximo; tipo igual (híbrido = total no máximo)' },
  };

  function data(d, nome) {
    if (!(d instanceof Date) || !isFinite(d.getTime())) throw new TypeError((nome || 'data') + ': precisa ser uma data válida');
    if (d < FAIXA.inicio || d > FAIXA.fim) throw new RangeError((nome || 'data') + ' fora da faixa conferida (1900 a 2100)');
    return d;
  }
  function corpo(c) {
    if (!Object.prototype.hasOwnProperty.call(CORPOS, c)) throw new TypeError('corpo desconhecido: ' + c);
    return CORPOS[c];
  }
  function numero(v, min, max, nome) {
    if (typeof v !== 'number' || !isFinite(v) || v < min || v > max) throw new RangeError(nome + ' fora do intervalo (' + min + ' a ' + max + ')');
    return v;
  }

  /** Lugar de observação. latitude e longitude em graus (sul e oeste negativos); altitude em metros. */
  function observador(latitude, longitude, altitudeM) {
    var o = new A.Observer(numero(latitude, -90, 90, 'latitude'), numero(longitude, -180, 180, 'longitude'), numero(altitudeM || 0, -500, 9000, 'altitude'));
    return o;
  }
  function obs(o) {
    if (!(o instanceof A.Observer)) throw new TypeError('use CelestiaEfemerides.observador(latitude, longitude, altitude)');
    return o;
  }

  /** Onde o astro está no céu do observador: coordenadas aparentes do equador da data e horizontais (sem e com refração). */
  function posicao(c, d, o) {
    var t = data(d), b = corpo(c), ob = obs(o);
    var eq = A.Equator(b, t, ob, true, true);
    var hz = A.Horizon(t, ob, eq.ra, eq.dec);
    var hr = A.Horizon(t, ob, eq.ra, eq.dec, 'normal');
    return {
      ascensao_reta_horas: eq.ra, declinacao_graus: eq.dec, distancia_ua: eq.dist,
      // refração padrão do Astronomy Engine: ~0,48° no horizonte; abaixo dele não tem sentido físico e o motor a faz cair
      // de forma contínua até 0 em −90° (sem saltos numa curva de altura). "Acima do horizonte" = altura_com_refracao > 0
      azimute_graus: hz.azimuth, altura_graus: hz.altitude, altura_com_refracao_graus: hr.altitude,
    };
  }

  /** Fração iluminada do disco (0 a 1) e ângulo de fase, vistos do centro da Terra. Lua: também se está crescendo. */
  function iluminacao(c, d) {
    var t = data(d), b = corpo(c);
    if (b === 'Sun') throw new TypeError('o Sol não tem fase');
    var i = A.Illumination(b, t);
    var r = { fracao: i.phase_fraction, angulo_de_fase_graus: i.phase_angle };
    if (b === 'Moon') { var lon = A.MoonPhase(t); r.elongacao_graus = lon; r.crescendo = lon < 180; }
    return r;
  }

  /** Posição em relação ao Sol, em UA, eixos do equador J2000 (para a máquina do tempo do Sistema Solar). */
  function heliocentrica(c, d) {
    var t = data(d);
    var b = c === 'terra' ? CORPO_TERRA.terra : corpo(c);
    if (b === 'Sun' || b === 'Moon') throw new TypeError('heliocentrica: só os oito planetas');
    var v = A.HelioVector(b, t);
    return { x: v.x, y: v.y, z: v.z };
  }

  /** Io, Europa, Ganimedes e Calisto em relação ao centro de Júpiter, em UA, eixos do equador J2000. */
  function luasGalileanas(d) {
    var m = A.JupiterMoons(data(d));
    var p = function (s) { return { x: s.x, y: s.y, z: s.z }; };
    return { io: p(m.io), europa: p(m.europa), ganimedes: p(m.ganymede), calisto: p(m.callisto) };
  }

  /** Primeiro nascer e primeiro pôr nas 24 h a partir de `inicio` (passe a meia-noite local). null = não acontece. */
  function nascerPor(c, inicio, o) {
    var t = data(inicio, 'inicio'), b = corpo(c), ob = obs(o);
    data(new Date(t.getTime() + 864e5), 'inicio + 24 h'); // a busca inteira dentro da faixa
    var n = A.SearchRiseSet(b, ob, +1, t, 1), p = A.SearchRiseSet(b, ob, -1, t, 1);
    return { nascer: n ? n.date : null, por: p ? p.date : null };
  }

  /** As próximas `quantas` fases principais da Lua a partir de `d`: [{fase, data}]. Nada depois do fim da FAIXA (a lista
     pode vir mais curta perto de 2100); o mesmo vale para os eclipses. */
  function fases(d, quantas) {
    var n = numero(quantas === undefined ? 4 : quantas, 1, 60, 'quantas'), q = A.SearchMoonQuarter(data(d)), r = [];
    for (var i = 0; i < n && q.time.date <= FAIXA.fim; i++) { r.push({ fase: FASES[q.quarter], data: q.time.date }); q = A.NextMoonQuarter(q); }
    return r;
  }

  /** Equinócios e solstícios do ano (instantes em UTC). No Brasil, o de março abre o outono e o de dezembro, o verão. */
  function estacoes(ano) {
    numero(ano, 1900, 2100, 'ano');
    if (ano % 1 !== 0) throw new RangeError('ano: precisa ser inteiro');
    var s = A.Seasons(ano);
    return { equinocio_marco: s.mar_equinox.date, solsticio_junho: s.jun_solstice.date, equinocio_setembro: s.sep_equinox.date, solsticio_dezembro: s.dec_solstice.date };
  }

  /** Os próximos `quantos` eclipses do Sol (visíveis em algum lugar da Terra) a partir de `d`. (Onde e quando são vistos de
     uma cidade: só com referência oficial, numa etapa futura.) */
  function eclipsesSolares(d, quantos) {
    var n = numero(quantos === undefined ? 1 : quantos, 1, 30, 'quantos'), e = A.SearchGlobalSolarEclipse(data(d)), r = [];
    for (var i = 0; i < n && e.peak.date <= FAIXA.fim; i++) {
      r.push({ maximo: e.peak.date, tipo: ECLIPSE[e.kind] });
      e = A.NextGlobalSolarEclipse(e.peak);
    }
    return r;
  }

  /** Os próximos `quantos` eclipses da Lua a partir de `d`. (Durações e faixa de visibilidade: só com referência oficial.) */
  function eclipsesLunares(d, quantos) {
    var n = numero(quantos === undefined ? 1 : quantos, 1, 30, 'quantos'), e = A.SearchLunarEclipse(data(d)), r = [];
    for (var i = 0; i < n && e.peak.date <= FAIXA.fim; i++) {
      r.push({ maximo: e.peak.date, tipo: ECLIPSE[e.kind] });
      e = A.NextLunarEclipse(e.peak);
    }
    return r;
  }

  /** Instante UTC (Date) que corresponde a um instante em Tempo Terrestre, dado como dia juliano (testes e conversões). */
  function deTempoTerrestre(diaJuliano) {
    return A.AstroTime.FromTerrestrialTime(numero(diaJuliano, 2415020, 2488070, 'dia juliano') - 2451545.0).date;
  }

  Object.keys(MODELOS).forEach(function (k) { Object.freeze(MODELOS[k]); });
  Object.freeze(MODELOS);
  var api = {
    VERSAO: VERSAO, FAIXA: Object.freeze({ inicio: FAIXA.inicio.toISOString(), fim: FAIXA.fim.toISOString() }), CORPOS: Object.keys(CORPOS), PLANETAS: PLANETAS.slice(), MODELOS: MODELOS,
    observador: observador, posicao: posicao, iluminacao: iluminacao, heliocentrica: heliocentrica,
    luasGalileanas: luasGalileanas, nascerPor: nascerPor, fases: fases, estacoes: estacoes,
    eclipsesSolares: eclipsesSolares, eclipsesLunares: eclipsesLunares, deTempoTerrestre: deTempoTerrestre,
  };
  return Object.freeze(api);
}));
