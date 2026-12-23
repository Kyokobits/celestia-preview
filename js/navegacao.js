/* Celestia: navegação principal e busca global (etapa 2.2).
   Carregado com defer em todas as páginas, depois do celestia.js na página inicial.
   - Na página inicial, o menu do celular (#mBtn) e o seletor de nível (#lvB/#lvA) continuam com o celestia.js
     aprovado (456d7cd), sem nenhuma mudança; nas outras páginas, este arquivo cuida dos dois.
   - Os grupos chegam no HTML como links para o mapa do site (funcionam sem JavaScript) e viram botões que abrem
     os painéis (melhoria progressiva).
   - A busca usa um índice estático (busca.json), baixado só quando a busca abre; nada sai do aparelho e nada é
     guardado. Os resultados são montados só com textContent (nada de innerHTML com dado vindo de arquivo). */
(function () {
  'use strict';
  var nav = document.querySelector('nav.top.nv');
  if (!nav) return;
  var naInicial = nav.getAttribute('data-pagina') === 'inicio';
  var mBtn = document.getElementById('mBtn');
  var avisos = document.getElementById('avisos');
  function avisar(t) { if (avisos) { avisos.textContent = ''; setTimeout(function () { avisos.textContent = t; }, 30); } }

  // ---------- páginas sem o celestia.js: menu do celular e nível dos textos ----------
  if (!naInicial) {
    var abrirGaveta = function (o) { nav.classList.toggle('open', o); mBtn.setAttribute('aria-expanded', o ? 'true' : 'false'); mBtn.setAttribute('aria-label', o ? 'Fechar menu' : 'Abrir menu'); };
    mBtn.addEventListener('click', function () { abrirGaveta(!nav.classList.contains('open')); });
    document.getElementById('navLinks').addEventListener('click', function (e) { if (e.target.closest('a')) abrirGaveta(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') abrirGaveta(false); });
    document.addEventListener('click', function (e) { if (!nav.contains(e.target)) abrirGaveta(false); });
    var setLv = function (l) {
      document.body.setAttribute('data-lv', l);
      if (l === 'c') return; // Modo Criança: a pílula e o resto ficam com o js/crianca.js
      document.getElementById('lvB').setAttribute('aria-pressed', l === 'b' ? 'true' : 'false');
      document.getElementById('lvA').setAttribute('aria-pressed', l === 'a' ? 'true' : 'false');
      try { localStorage.setItem('celestia-lv', l); } catch (e) { /* sem armazenamento: o nível vale só nesta visita */ }
    };
    document.getElementById('lvB').addEventListener('click', function () { setLv('b'); });
    document.getElementById('lvA').addEventListener('click', function () { setLv('a'); });
    try { var s = localStorage.getItem('celestia-lv'); if (s === 'a' || s === 'b' || s === 'c') setLv(s); } catch (e) { /* idem */ }
  }

  // ---------- chegada pela âncora (../#secao, vindo das páginas novas) ----------
  // Quem rola até a seção é o próprio navegador. Numa máquina lenta, às vezes ele não rola (visto no GitHub Actions: a
  // página ficou no topo). Depois do carregamento, se a seção não estiver à vista e o visitante não tiver mexido na
  // página, ela é trazida para a tela, como o navegador faria (com a mesma rolagem e o mesmo respeito a movimento reduzido).
  // Só numa chegada nova: ao recarregar ou ao voltar, o navegador devolve o visitante ao ponto onde ele estava.
  var navegacao = window.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  if (naInicial && /^#[a-z][a-z0-9-]*$/.test(location.hash) && (!navegacao || navegacao.type === 'navigate')) {
    var alvo = document.getElementById(location.hash.slice(1)), mexeu = false;
    var parar = function () { mexeu = true; };
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (t) { addEventListener(t, parar, { passive: true, once: true }); });
    var conferir = function () {
      if (!alvo || mexeu) return;
      var t = alvo.getBoundingClientRect().top;
      if (t < 0 || t > innerHeight / 2) alvo.scrollIntoView({ block: 'start' });
    };
    if (document.readyState === 'complete') setTimeout(conferir, 0);
    else addEventListener('load', function () { setTimeout(conferir, 0); });
  }

  // ---------- grupos: link para o mapa do site → botão que abre o painel ----------
  var botoes = [].slice.call(nav.querySelectorAll('a.nv-b[data-painel]')).map(function (a) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = a.className;
    b.setAttribute('aria-controls', a.getAttribute('data-painel'));
    b.setAttribute('aria-expanded', a.hasAttribute('data-aberto') ? 'true' : 'false');
    if (a.hasAttribute('data-grupo')) b.setAttribute('data-grupo', a.getAttribute('data-grupo'));
    while (a.firstChild) b.appendChild(a.firstChild);
    a.parentNode.replaceChild(b, a);
    return b;
  });
  var grupos = botoes.filter(function (b) { return b.hasAttribute('data-grupo'); });
  function painel(b) { return document.getElementById(b.getAttribute('aria-controls')); }
  function abrir(b, o) { b.setAttribute('aria-expanded', o ? 'true' : 'false'); painel(b).hidden = !o; }
  function fecharGrupos(exceto) { grupos.forEach(function (b) { if (b !== exceto) abrir(b, false); }); }
  botoes.forEach(function (b) {
    b.addEventListener('click', function () {
      var o = b.getAttribute('aria-expanded') !== 'true';
      if (b.hasAttribute('data-grupo')) fecharGrupos(b);
      abrir(b, o);
    });
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('.nv-p a')) fecharGrupos(); });
  document.addEventListener('click', function (e) { if (!nav.contains(e.target)) fecharGrupos(); });

  // ---------- busca global ----------
  var bus = document.getElementById('nvBuscador');
  var campo = document.getElementById('nvCampo');
  var lista = document.getElementById('nvRes');
  var pre = bus.getAttribute('data-raiz');
  var indice = null, carregando = null, filtro = '', ativo = 0, gatilho = null;
  // Atalho: ⌘K no Mac (e no iPad/iPhone com teclado), Ctrl+K nos outros sistemas
  var mac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || ''); // só para o rótulo do atalho; nada é enviado
  [].forEach.call(document.querySelectorAll('[data-abre-busca]'), function (b) {
    b.hidden = false; // sem JavaScript a busca não funciona: os botões só aparecem com ele
    if (mac && b.classList.contains('nv-busca')) { b.setAttribute('aria-keyshortcuts', 'Meta+K'); b.querySelector('kbd').textContent = '⌘ K'; }
  });
  function sem(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function url(r) {
    if (r.u.charAt(0) === '#') return naInicial ? r.u : (pre || './') + r.u;
    return pre + r.u;
  }
  function el(tag, cls, texto) { var e = document.createElement(tag); if (cls) e.className = cls; if (texto) e.textContent = texto; return e; }
  function mostrar() {
    if (!indice) return;
    var q = sem(campo.value.trim());
    var r = indice.filter(function (x) { return (!filtro || x.tipo === filtro) && (q ? sem(x.t + ' ' + (x.p || '')).indexOf(q) >= 0 : (filtro || x.tipo === 'Na página inicial')); });
    if (q) r.sort(function (a, b) { return (sem(b.t).indexOf(q) === 0) - (sem(a.t).indexOf(q) === 0); });
    r = r.slice(0, 9);
    lista.textContent = '';
    ativo = 0;
    if (!r.length) { lista.appendChild(el('li', 'nv-vazio', 'Nada encontrado. Tente outra palavra ou use o menu.')); avisar('Nenhum resultado'); return; }
    r.forEach(function (x, i) {
      var a = el('a', i === 0 ? 'nv-ativo' : '');
      a.href = url(x);
      var img = el('img'); img.src = pre + x.f; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.width = 44; img.height = 44;
      var d = el('div'); d.appendChild(el('b', '', x.t)); d.appendChild(el('small', '', x.tipo + ' · ' + x.onde));
      a.appendChild(img); a.appendChild(d);
      var li = el('li'); li.appendChild(a); lista.appendChild(li);
    });
    avisar(r.length + (r.length === 1 ? ' resultado' : ' resultados'));
  }
  function visivel(e) { return !!(e && e !== document.body && e.getClientRects().length); }
  function abrirBusca(origem) {
    if (!bus.hidden) { campo.focus(); return; } // já aberta (atalho repetido): não troca quem abriu
    var g = origem || document.activeElement;
    var grupoAberto = grupos.filter(function (b) { return b.getAttribute('aria-expanded') === 'true'; })[0];
    fecharGrupos();
    if (nav.classList.contains('open')) mBtn.click();
    // quem abriu pode ter sumido (link de um painel ou da gaveta que acabou de fechar): o foco volta ao botão do
    // grupo, ou ao primeiro botão visível que abre a busca, ou ao do menu
    if (!visivel(g)) g = [grupoAberto].concat([].slice.call(document.querySelectorAll('[data-abre-busca]')), [mBtn]).filter(visivel)[0] || null;
    gatilho = g;
    bus.hidden = false;
    campo.value = '';
    campo.focus();
    if (indice) mostrar();
    else if (!carregando) carregando = fetch(pre + 'busca.json').then(function (x) { if (!x.ok) throw new Error(x.status); return x.json(); })
      .then(function (j) { indice = Array.isArray(j) ? j.filter(valido) : []; mostrar(); })
      .catch(function () { carregando = null; lista.textContent = ''; lista.appendChild(el('li', 'nv-vazio', 'A busca não carregou. Use o menu ou o mapa do site.')); });
  }
  // Só entram no índice entradas com o formato esperado e endereços do próprio site
  function valido(x) {
    return x && typeof x.t === 'string' && typeof x.tipo === 'string' && typeof x.onde === 'string' && typeof x.u === 'string' && typeof x.f === 'string'
      && /^(#[a-z0-9-]+|[a-z0-9-]+\/(#[a-z0-9-]+)?|[a-z0-9-]+\.html)$/.test(x.u) && /^img\/(m\/[pq]|p)_[a-z0-9_]+\.jpg(\?v=[\w.-]+)?$/.test(x.f);
  }
  function fecharBusca() { if (bus.hidden) return; bus.hidden = true; if (gatilho && gatilho.focus) gatilho.focus(); }
  [].forEach.call(document.querySelectorAll('[data-abre-busca]'), function (b) { b.addEventListener('click', function () { abrirBusca(b.classList.contains('nv-busca-g') ? mBtn : b); }); });
  document.getElementById('nvFechar').addEventListener('click', fecharBusca);
  campo.addEventListener('input', mostrar);
  bus.querySelector('.nv-filtros').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    filtro = b.getAttribute('data-f');
    [].forEach.call(this.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    mostrar();
  });
  bus.addEventListener('click', function (e) { if (e.target === bus) fecharBusca(); else if (e.target.closest('.nv-res a')) { bus.hidden = true; } });
  bus.addEventListener('keydown', function (e) {
    var links = lista.querySelectorAll('a');
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && links.length) {
      e.preventDefault();
      links[ativo].classList.remove('nv-ativo');
      ativo = (ativo + (e.key === 'ArrowDown' ? 1 : links.length - 1)) % links.length;
      links[ativo].classList.add('nv-ativo');
      links[ativo].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && e.target === campo && links.length) {
      e.preventDefault(); links[ativo].click();
    } else if (e.key === 'Tab') {
      // diálogo modal: o foco circula só dentro dele. O próprio script move o foco porque, no Safari, o Tab
      // normalmente pula os links (preferência do sistema) e escaparia do diálogo.
      var f = [].slice.call(bus.querySelectorAll('input,button,a[href]'));
      var i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
  document.addEventListener('keydown', function (e) {
    if ((mac ? e.metaKey : e.ctrlKey) && !e.altKey && !e.shiftKey && (e.key || '').toLowerCase() === 'k') { e.preventDefault(); abrirBusca(); return; }
    if (e.key === 'Escape') {
      if (!bus.hidden) { fecharBusca(); return; }
      var aberto = grupos.filter(function (b) { return b.getAttribute('aria-expanded') === 'true'; })[0];
      if (aberto) { fecharGrupos(); aberto.focus(); }
    }
  });

  // ---------- Modo Criança (etapa 2.3) ----------
  // Opcional. Os arquivos do modo (css/crianca.css, js/crianca-textos.js e js/crianca.js) só são baixados quando o
  // visitante liga o modo (página /criancas/) ou já o tinha ligado antes (celestia-lv = "c"). Para quem não usa o modo,
  // a página é exatamente a mesma. O ?v= dos três vem do cabeçalho gerado (data-crianca).
  var carregouCrianca = false;
  function carregarCrianca() {
    if (carregouCrianca) { if (window.CelestiaCrianca) window.CelestiaCrianca.ligar(); return; }
    carregouCrianca = true;
    var v = '?v=' + (nav.getAttribute('data-crianca') || '0');
    var css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = pre + 'css/crianca.css' + v;
    document.head.appendChild(css);
    ['js/crianca-textos.js', 'js/crianca.js'].forEach(function (f) {
      var js = document.createElement('script');
      js.src = pre + f + v; js.async = false; // nesta ordem: primeiro os textos, depois a camada
      document.body.appendChild(js);
    });
  }
  function ligarCrianca() {
    document.body.setAttribute('data-lv', 'c');
    try { localStorage.setItem('celestia-lv', 'c'); } catch (e) { /* sem armazenamento: o modo vale só nesta visita */ }
    carregarCrianca();
    avisar('Modo Criança ligado');
  }
  [].forEach.call(document.querySelectorAll('[data-liga-crianca]'), function (b) {
    b.hidden = false; // sem JavaScript o modo não funciona: os botões só aparecem com ele
    b.addEventListener('click', ligarCrianca);
  });
  var nivelSalvo = null;
  try { nivelSalvo = localStorage.getItem('celestia-lv'); } catch (e) { /* idem */ }
  if (nivelSalvo === 'c') { document.body.setAttribute('data-lv', 'c'); carregarCrianca(); }
}());
