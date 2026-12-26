export function deslocamentoMin(fuso, instante) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: fuso, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(instante).filter((x) => x.type !== "literal").map((x) => [x.type, +x.value]));
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(instante.getTime() / 1e3) * 1e3) / 6e4);
}
export function instanteLocal(ano, mes, dia, minutos, fuso) {
  const base = Date.UTC(ano, mes - 1, dia, 0, minutos);
  let t = base - deslocamentoMin(fuso, new Date(base)) * 6e4;
  t = base - deslocamentoMin(fuso, new Date(t)) * 6e4;
  return new Date(t);
}
export const nomeUTC = (min) => "UTC" + (min < 0 ? "−" : "+") + Math.floor(Math.abs(min) / 60) + (Math.abs(min) % 60 ? ":" + String(Math.abs(min) % 60).padStart(2, "0") : "");
