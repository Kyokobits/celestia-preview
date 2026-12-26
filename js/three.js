import * as N from "../vendor/three-r188/nucleo-N2BFD2Q5.js";
const T = Object.assign({}, N);
T.carregarNaves = () => import("../vendor/three-r188/naves-SJO5FHRZ.js").then((m) => Object.assign(T, m));
window.THREE = T;
