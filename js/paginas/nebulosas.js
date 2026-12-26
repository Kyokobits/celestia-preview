export const C_KMS = 299792.458, LARGURA_AL = 6, EXPLOSAO = 1054, HOJE = 2026;
export function tipo(estrela, lugar) {
  if (lugar === "frente") return "escura";
  return { quente: "emissao", morna: "reflexao", nenhuma: "apagada" }[estrela];
}
export const largura = (ano) => LARGURA_AL * (ano - EXPLOSAO) / (HOJE - EXPLOSAO);
export const velocidadeMedia = () => LARGURA_AL / 2 / (HOJE - EXPLOSAO) * C_KMS;
const $ = (id) => document.getElementById(id), nf = (x, n = 0) => x.toLocaleString("pt-BR", { maximumFractionDigits: n });
if ($("luz")) {
  const TXT = {
    emissao: "Nebulosa de emissão: o ultravioleta da estrela quente faz o próprio gás brilhar, e o hidrogênio dá o tom avermelhado.",
    reflexao: "Nebulosa de reflexão: a poeira espalha a luz da estrela, principalmente a azul, como a neblina em volta de um poste.",
    escura: "Nebulosa escura: a poeira densa está entre nós e as estrelas e esconde a luz visível delas.",
    apagada: "Sem estrela por perto, a nuvem quase não brilha: na luz visível, dá para passar por ela sem notar."
  };
  const ver = () => {
    const e = document.querySelector('input[name="nbEstrela"]:checked').value, l = document.querySelector('input[name="nbLugar"]:checked').value, t = tipo(e, l);
    $("luz").dataset.tipo = t;
    $("nbCena").setAttribute("class", `up-neb up-neb-${t} up-neb-e-${e}`);
    $("nbRes").textContent = TXT[t];
    $("nbDesc").textContent = TXT[t];
  };
  for (const i of document.querySelectorAll('input[name="nbEstrela"],input[name="nbLugar"]')) i.addEventListener("change", ver);
  ver();
}
if ($("caranguejo")) {
  const i = $("nbAno"), ver = () => {
    const a = +i.value, L = largura(a), n = a - EXPLOSAO;
    $("nbAnoV").textContent = a;
    i.setAttribute("aria-valuetext", `ano ${a}`);
    $("nbCirc").setAttribute("r", (L / 2 * 60).toFixed(1));
    $("nbTam").textContent = n === 0 ? "Em 1054, a luz da explosão chega à Terra." : `Em ${a}, ${n} ${n === 1 ? "ano" : "anos"} depois: cerca de ${nf(L, L < 1 ? 2 : 1)} ${L < 1.95 ? "ano-luz" : "anos-luz"} de largura, crescendo em média ${nf(Number(velocidadeMedia().toPrecision(2)))} km/s para cada lado.`;
    $("nbCarD").textContent = $("nbTam").textContent;
    $("caranguejo").dataset.largura = L.toFixed(3);
  };
  i.addEventListener("input", ver);
  ver();
}
