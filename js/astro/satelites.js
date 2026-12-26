import { twoline2satrec, json2satrec } from "../../vendor/satellite-js-7.2.0/io.js";
import { sgp4, propagate, gstime } from "../../vendor/satellite-js-7.2.0/propagation.js";
import { eciToGeodetic, degreesLat, degreesLong } from "../../vendor/satellite-js-7.2.0/transforms.js";
export const VERSAO = "satellite.js 7.2.0";
export const MODELO = Object.freeze({
  modelo: VERSAO + " (SGP4/SDP4, revisão de Vallado et al., 2006)",
  referencia: "Vetores de verificação de Vallado et al., AIAA 2006-6753 (CelesTrak)",
  tolerancia: "0,001 km na posição e 1e-6 km/s na velocidade (sistema TEME)"
});
function somaOk(linha) {
  let s = 0;
  for (let i = 0; i < 68; i++) {
    const c = linha[i];
    if (c >= "0" && c <= "9") s += +c;
    else if (c === "-") s += 1;
  }
  return s % 10 === +linha[68];
}
function verificado(rec) {
  if (!rec || rec.error) throw new Error("elementos orbitais inválidos (erro " + (rec ? rec.error : "?") + ")");
  if (!Number.isFinite(rec.jdsatepoch)) throw new Error("elementos orbitais inválidos (época)");
  return rec;
}
export function lerTLE(linha1, linha2) {
  const ok = (l, n) => typeof l === "string" && l.length === 69 && l[0] === n && /^[0-9A-Z .+-]+$/.test(l) && somaOk(l);
  if (!ok(linha1, "1") || !ok(linha2, "2")) throw new Error("TLE inválido (formato ou soma de verificação)");
  if (linha1.slice(2, 7) !== linha2.slice(2, 7)) throw new Error("TLE inválido: as duas linhas são de satélites diferentes");
  return verificado(twoline2satrec(linha1, linha2));
}
export function lerOMM(omm) {
  const num = ["MEAN_MOTION", "ECCENTRICITY", "INCLINATION", "RA_OF_ASC_NODE", "ARG_OF_PERICENTER", "MEAN_ANOMALY", "BSTAR", "MEAN_MOTION_DOT", "MEAN_MOTION_DDOT"];
  if (!omm || typeof omm !== "object" || typeof omm.EPOCH !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?$/.test(omm.EPOCH)) throw new Error("OMM inválido: EPOCH");
  const ep = /* @__PURE__ */ new Date(omm.EPOCH.slice(0, 19) + "Z");
  if (!isFinite(ep.getTime()) || ep.toISOString().slice(0, 19) !== omm.EPOCH.slice(0, 19)) throw new Error("OMM inválido: EPOCH");
  for (const k of num) if (typeof omm[k] !== "number" || !isFinite(omm[k])) throw new Error("OMM inválido: " + k);
  if (!Number.isInteger(omm.NORAD_CAT_ID)) throw new Error("OMM inválido: NORAD_CAT_ID");
  return verificado(json2satrec(omm));
}
export function estadoTEME(rec, minutos) {
  const o = sgp4(rec, minutos);
  if (!o || !o.position) throw new Error("a propagação falhou (órbita decaída ou elementos inválidos)");
  return { r: [o.position.x, o.position.y, o.position.z], v: [o.velocity.x, o.velocity.y, o.velocity.z] };
}
export function pontoAbaixo(rec, data) {
  if (!(data instanceof Date) || !isFinite(data.getTime())) throw new TypeError("data inválida");
  const o = propagate(rec, data);
  if (!o || !o.position) throw new Error("a propagação falhou (órbita decaída ou elementos inválidos)");
  const g = eciToGeodetic(o.position, gstime(data));
  return { latitude_graus: degreesLat(g.latitude), longitude_graus: degreesLong(g.longitude), altitude_km: g.height };
}
export function idadeDias(rec, data) {
  if (!(data instanceof Date) || !isFinite(data.getTime())) throw new TypeError("data inválida");
  return data.getTime() / 864e5 + 24405875e-1 - rec.jdsatepoch;
}
