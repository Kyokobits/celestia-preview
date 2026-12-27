(function() {
  "use strict";
  var ID = /^[a-z0-9-]{1,40}$/;
  var LISTAS = ["exploradas", "favoritos", "certas", "ceu", "vistas"];
  function vazio() {
    return { v: 1, exploradas: [], favoritos: [], certas: [], ceu: [], vistas: [], avisos: true, ultima: null };
  }
  function validar(x, D2) {
    if (!x || typeof x !== "object" || Array.isArray(x) || x.v !== 1 || typeof x.avisos !== "boolean") return null;
    var chaves = Object.keys(x).sort().join(), certo = Object.keys(vazio()).sort().join();
    if (chaves !== certo) return null;
    var conhece = { exploradas: D2.paginas, favoritos: D2.paginas, certas: D2.quiz, ceu: D2.ceu, vistas: D2.nomes }, e = vazio(), i;
    for (i = 0; i < LISTAS.length; i++) {
      var l = x[LISTAS[i]];
      if (!Array.isArray(l) || l.length > 400 || !l.every(function(s) {
        return typeof s === "string" && ID.test(s);
      })) return null;
      e[LISTAS[i]] = l.filter(function(s, j) {
        return Object.prototype.hasOwnProperty.call(conhece[LISTAS[i]], s) && l.indexOf(s) === j;
      });
    }
    e.avisos = x.avisos;
    var u = x.ultima;
    if (u !== null) {
      if (typeof u !== "object" || Array.isArray(u) || Object.keys(u).sort().join() !== "p,s" || typeof u.p !== "string" || typeof u.s !== "string") return null;
      if (!ID.test(u.p) || !(u.s === "" || ID.test(u.s))) return null;
      if (u.p === "inicio" || Object.prototype.hasOwnProperty.call(D2.paginas, u.p)) e.ultima = { p: u.p, s: u.s };
    }
    return e;
  }
  function progresso(regra, e, D2) {
    var n = 0;
    if (regra.tipo === "paginas") n = e.exploradas.filter(function(p) {
      return D2.areas[D2.paginas[p].g] && (!regra.grupo || D2.paginas[p].g === regra.grupo);
    }).length;
    else if (regra.tipo === "quiz") n = e.certas.length;
    else if (regra.tipo === "ceu") n = e.ceu.length;
    else if (regra.tipo === "temas") {
      var temas = Object.keys(D2.areas), soma = 0;
      temas.forEach(function(t) {
        soma += Math.min(regra.n, e.certas.filter(function(q) {
          return D2.quiz[q] === t;
        }).length);
      });
      return [soma, regra.n * temas.length];
    }
    return [Math.min(n, regra.n), regra.n];
  }
  function conquistadas(e, D2) {
    return D2.medalhas.filter(function(m) {
      var p = progresso(m.regra, e, D2);
      return p[0] >= p[1];
    }).map(function(m) {
      return m.id;
    });
  }
  var D = window.CELESTIA_JORNADA, nav = document.querySelector("nav.top.nv");
  if (!D || D.versao !== 1 || !nav || window.CelestiaJornada) return;
  D.nomes = {};
  D.medalhas.forEach(function(m) {
    D.nomes[m.id] = m.nome;
  });
  var E = vazio(), ativa = false, ouvintes = [];
  function ler() {
    try {
      return validar(JSON.parse(localStorage.getItem("celestia-jornada")), D);
    } catch (e) {
      return null;
    }
  }
  function gravar() {
    try {
      localStorage.setItem("celestia-jornada", JSON.stringify(E));
      return true;
    } catch (e) {
      return false;
    }
  }
  function avisarOuvintes() {
    ouvintes.forEach(function(f) {
      f(E, ativa);
    });
  }
  function mudar(fn) {
    if (ativa) {
      var g = ler();
      if (g) E = g;
      else {
        ativa = false;
        E = vazio();
      }
    }
    fn(E);
    var novas = conquistadas(E, D).filter(function(id) {
      return E.vistas.indexOf(id) < 0;
    });
    if (ativa) {
      novas.forEach(function(id) {
        E.vistas.push(id);
      });
      gravar();
    }
    avisarOuvintes();
    if (ativa && novas.length && E.avisos) anunciar(novas);
  }
  function juntar(lista, id) {
    if (lista.indexOf(id) < 0) lista.push(id);
  }
  function ligar() {
    if (ativa) return true;
    E.vistas = conquistadas(E, D);
    ativa = gravar();
    if (!ativa) E.vistas = [];
    avisarOuvintes();
    return ativa;
  }
  function apagar() {
    try {
      localStorage.removeItem("celestia-jornada");
    } catch (e) {
    }
    ativa = false;
    E = vazio();
    avisarOuvintes();
  }
  function carregar(texto) {
    var x = null;
    try {
      x = texto.length <= 6e4 ? validar(JSON.parse(texto), D) : null;
    } catch (e) {
      x = null;
    }
    if (!x) return false;
    E = x;
    E.vistas = conquistadas(E, D);
    ativa = gravar();
    avisarOuvintes();
    return ativa;
  }
  var guardado = ler();
  if (guardado) {
    E = guardado;
    ativa = true;
  }
  addEventListener("storage", function(e) {
    if (e.key !== "celestia-jornada" && e.key !== null) return;
    var g = ler();
    ativa = !!g;
    E = g || vazio();
    avisarOuvintes();
  });
  var pagina = nav.getAttribute("data-pagina"), pre = document.getElementById("nvBuscador").getAttribute("data-raiz");
  var aviso = null, relogio = 0;
  function fechar() {
    clearTimeout(relogio);
    if (aviso) {
      aviso.parentNode.removeChild(aviso);
      aviso = null;
    }
  }
  function anunciar(ids) {
    if (pagina === "inicio" || pagina === "jornada") return;
    fechar();
    var t = (ids.length > 1 ? "Medalhas novas: " : "Medalha nova: ") + ids.map(function(i) {
      return D.nomes[i];
    }).join(", ");
    aviso = document.createElement("div");
    aviso.className = "jo-aviso";
    var p = document.createElement("p");
    p.textContent = t;
    var a = document.createElement("a");
    a.href = pre + D.paginas.jornada.u + "#medalhas";
    a.textContent = "Ver";
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", "Fechar aviso");
    b.textContent = "×";
    b.addEventListener("click", fechar);
    aviso.appendChild(p);
    aviso.appendChild(a);
    aviso.appendChild(b);
    document.body.appendChild(aviso);
    var falar = document.getElementById("avisos");
    if (falar) falar.textContent = t;
    var contar = function() {
      clearTimeout(relogio);
      relogio = setTimeout(function() {
        if (aviso && (aviso.matches(":hover") || aviso.contains(document.activeElement))) contar();
        else fechar();
      }, 8e3);
    };
    contar();
  }
  function secaoAtual() {
    var s = [].filter.call(document.querySelectorAll("main section[id], section[id]"), function(x) {
      return ID.test(x.id) && x.getClientRects().length && x.getBoundingClientRect().top <= innerHeight * 0.45;
    });
    return s.length ? s[s.length - 1].id : "";
  }
  var conteudo = document.getElementById("conteudo") || document.querySelector("main");
  var conhecida = Object.prototype.hasOwnProperty.call(D.paginas, pagina), daArea = conhecida && D.areas[D.paginas[pagina].g];
  if (daArea && conteudo) {
    var usou = function(e) {
      if (!e.isTrusted || !ativa || E.exploradas.indexOf(pagina) >= 0) return;
      if (e.type === "click" && !(e.target.closest && e.target.closest('button,summary,select,input,canvas,svg,a[href^="#"]'))) return;
      if (e.target.closest && e.target.closest(".jo-fav")) return;
      mudar(function(x) {
        juntar(x.exploradas, pagina);
      });
    };
    ["click", "input", "change"].forEach(function(t) {
      conteudo.addEventListener(t, usou);
    });
  }
  if (pagina === "inicio" || daArea) {
    var parada = function() {
      if (ativa) {
        var s = secaoAtual();
        mudar(function(x) {
          x.ultima = { p: pagina, s };
        });
      }
    };
    addEventListener("pagehide", parada);
    document.addEventListener("visibilitychange", function() {
      if (document.visibilityState === "hidden") parada();
    });
  }
  var hero = daArea && document.querySelector(".pg-hero");
  if (hero) {
    var fav = document.createElement("button");
    fav.type = "button";
    fav.className = "jo-fav";
    fav.addEventListener("click", function() {
      mudar(function(x) {
        var i = x.favoritos.indexOf(pagina);
        if (i < 0) x.favoritos.push(pagina);
        else x.favoritos.splice(i, 1);
      });
    });
    var estrela = function() {
      var s = E.favoritos.indexOf(pagina) >= 0;
      fav.hidden = !ativa;
      fav.setAttribute("aria-pressed", s ? "true" : "false");
      fav.textContent = (s ? "★" : "☆") + " Favorito";
    };
    ouvintes.push(estrela);
    estrela();
    hero.appendChild(fav);
  }
  window.CelestiaJornada = {
    dados: D,
    estado: function() {
      return E;
    },
    ativa: function() {
      return ativa;
    },
    mudar,
    juntar,
    ligar,
    apagar,
    carregar,
    texto: function() {
      return JSON.stringify(E, null, 1);
    },
    progresso: function(m) {
      return progresso(m.regra, E, D);
    },
    conquistadas: function() {
      return conquistadas(E, D);
    },
    aoMudar: function(f) {
      ouvintes.push(f);
      f(E, ativa);
    }
  };
  document.dispatchEvent(new Event("celestia-jornada"));
})();
