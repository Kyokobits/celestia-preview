/* Celestia: atividades da página /criancas/ (etapa 2.3). Carregado só nesta página.
   - Tudo acontece no aparelho: nada é enviado. A única coisa guardada são os desafios marcados (chave
     celestia-desafios, só com ids conhecidos), declarada na política de privacidade.
   - Os números (distância ao Sol, diâmetro, gravidade) vêm dos atributos data-* que o gerador escreve a partir de
     site/data/ (os mesmos dados da página inicial). A conta do peso é a mesma da calculadora da página inicial.
   - Teclado e leitor de tela: setas em cada cartão, botões de verdade, resultados em regiões role="status".
   Textos montados só com textContent. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var corpos = [].map.call(document.querySelectorAll('#mcCorpos li'), function (li) {
    return { id: li.getAttribute('data-id'), nome: li.getAttribute('data-nome'), d: parseFloat(li.getAttribute('data-diametro')),
      g: li.getAttribute('data-g') === '' ? null : parseFloat(li.getAttribute('data-g')), foto: li.getAttribute('data-foto'), mini: li.getAttribute('data-mini') };
  });
  var porId = {};
  corpos.forEach(function (c) { porId[c.id] = c; });
  var mostrar = function (el) { if (el) el.hidden = false; };
  var embaralhar = function (l) { for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; };
  var mil = function (n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  [].forEach.call(document.querySelectorAll('.mc-semjs'), function (e) { e.hidden = true; });

  // ---------- Modo Criança: botão da abertura mostra o estado ----------
  var liga = document.querySelector('.mc-liga');
  if (liga) {
    var desliga = document.createElement('button');
    desliga.type = 'button';
    desliga.className = 'btn mc-desliga';
    desliga.textContent = 'Voltar ao modo Iniciante';
    desliga.hidden = true;
    liga.parentNode.insertBefore(desliga, liga.nextSibling);
    desliga.addEventListener('click', function () { var b = $('lvB'); if (b) b.click(); liga.focus(); });
    var estado = function () {
      var c = document.body.getAttribute('data-lv') === 'c';
      liga.textContent = c ? 'Modo Criança ligado' : 'Ligar o Modo Criança';
      liga.classList.toggle('mc-ligado', c);
      desliga.hidden = !c;
    };
    new MutationObserver(estado).observe(document.body, { attributes: true, attributeFilter: ['data-lv'] });
    estado();
  }

  // ---------- 1. planetas em ordem ----------
  var ordem = $('mcOrdem'), resO = $('mcOrdemRes');
  if (ordem) {
    var cartas = function () { return [].slice.call(ordem.children); };
    var limpar = function () { cartas().forEach(function (li) { li.classList.remove('mc-certo', 'mc-errado'); var m = li.querySelector('.mc-marca'); if (m) m.parentNode.removeChild(m); }); };
    var nome = function (li) { return li.querySelector('.mc-carta-nome').textContent; };
    var mover = function (li, passo) {
      var l = cartas(), i = l.indexOf(li), j = i + passo;
      if (j < 0 || j >= l.length) return;
      limpar();
      if (passo < 0) ordem.insertBefore(li, l[j]); else ordem.insertBefore(li, l[j].nextSibling);
      resO.textContent = nome(li) + ' agora está na posição ' + (j + 1) + ' de ' + l.length + '.';
    };
    [].forEach.call(ordem.querySelectorAll('.mc-setas, .mc-alca'), mostrar);
    mostrar(ordem.parentNode.querySelector('.mc-botoes'));
    ordem.addEventListener('click', function (e) {
      var b = e.target.closest('[data-mover]');
      if (!b) return;
      var li = b.closest('li');
      mover(li, parseInt(b.getAttribute('data-mover'), 10));
      b.focus();
    });
    // arrastar: mouse em qualquer parte do cartão; toque só pela alça (para o resto do cartão continuar rolando a página)
    var arrastando = null;
    ordem.addEventListener('pointerdown', function (e) {
      var li = e.target.closest('.mc-carta');
      if (!li || e.target.closest('button')) return;
      if (e.pointerType !== 'mouse' && !e.target.closest('.mc-alca')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      arrastando = li;
      limpar();
      li.classList.add('mc-arrastando');
    });
    // movimento e soltura no documento inteiro: mudar o cartão de lugar no DOM desfaz a captura do ponteiro, e a criança
    // pode soltar fora da lista (sem isso, o cartão ficava preso no estado de arrasto)
    document.addEventListener('pointermove', function (e) {
      if (!arrastando) return;
      var l = cartas().filter(function (x) { return x !== arrastando; });
      var antes = null;
      for (var i = 0; i < l.length; i++) { var r = l[i].getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) { antes = l[i]; break; } }
      if (antes !== arrastando.nextSibling) ordem.insertBefore(arrastando, antes);
    });
    var soltar = function () {
      if (!arrastando) return;
      arrastando.classList.remove('mc-arrastando');
      resO.textContent = nome(arrastando) + ' agora está na posição ' + (cartas().indexOf(arrastando) + 1) + ' de ' + cartas().length + '.';
      arrastando = null;
    };
    document.addEventListener('pointerup', soltar);
    document.addEventListener('pointercancel', soltar);
    $('mcConferir').addEventListener('click', function () {
      limpar();
      var l = cartas(), certa = l.slice().sort(function (a, b) { return parseFloat(a.getAttribute('data-ua')) - parseFloat(b.getAttribute('data-ua')); });
      var acertos = 0;
      l.forEach(function (li, i) {
        var ok = li === certa[i];
        if (ok) acertos++;
        li.classList.add(ok ? 'mc-certo' : 'mc-errado');
        var m = document.createElement('span');
        m.className = 'mc-marca';
        m.textContent = ok ? 'no lugar certo' : 'ainda não';
        li.appendChild(m);
      });
      resO.textContent = acertos === l.length
        ? 'Parabéns! Os ' + l.length + ' planetas estão na ordem certa, do mais perto ao mais longe do Sol.'
        : acertos + ' de ' + l.length + ' estão no lugar certo. Mude os outros e confira de novo.';
    });
    $('mcEmbaralhar').addEventListener('click', function () {
      limpar();
      embaralhar(cartas()).forEach(function (li) { ordem.appendChild(li); });
      resO.textContent = 'Os planetas foram embaralhados.';
    });
    embaralhar(cartas()).forEach(function (li) { ordem.appendChild(li); });
  }

  // ---------- 2. qual é maior? ----------
  var duelo = $('mcDuelo');
  if (duelo && corpos.length > 1) {
    var RODADAS = 5, rodada = 0, acertos2 = 0, par = null, usados = {};
    var opcoes = [].slice.call(duelo.querySelectorAll('.mc-opcao'));
    var resM = $('mcMaiorRes'), prox = $('mcProxima');
    var comparacao = function (g, p) {
      var r = g.d / p.d;
      if (r < 1.15) return g.nome + ' é só um pouquinho maior que ' + p.nome + ', de um lado ao outro.';
      if (r < 1.95) return g.nome + ' é maior que ' + p.nome + ', mas não chega ao dobro, de um lado ao outro.';
      return g.nome + ' é cerca de ' + mil(r) + ' vezes maior que ' + p.nome + ', de um lado ao outro.';
    };
    var novaRodada = function () {
      if (rodada >= RODADAS) { rodada = 0; acertos2 = 0; usados = {}; }
      rodada++;
      var a, b, chave, tentativas = 0;
      do {
        a = corpos[Math.floor(Math.random() * corpos.length)];
        b = corpos[Math.floor(Math.random() * corpos.length)];
        chave = [a.id, b.id].sort().join();
      } while ((a === b || usados[chave]) && ++tentativas < 100);
      usados[chave] = 1;
      par = [a, b];
      opcoes.forEach(function (o, i) {
        var c = par[i];
        o.disabled = false;
        o.classList.remove('mc-certo', 'mc-errado');
        o.querySelector('img').src = c.foto;
        o.querySelector('span').textContent = c.nome;
      });
      $('mcRodada').textContent = 'Rodada ' + rodada + ' de ' + RODADAS;
      resM.textContent = '';
      prox.hidden = true;
    };
    opcoes.forEach(function (o, i) {
      o.addEventListener('click', function () {
        if (o.disabled) return;
        var g = par[0].d >= par[1].d ? 0 : 1, ok = i === g;
        if (ok) acertos2++;
        opcoes.forEach(function (x, k) { x.disabled = true; x.classList.add(k === g ? 'mc-certo' : 'mc-errado'); });
        var fim = rodada >= RODADAS;
        resM.textContent = (ok ? 'Isso! ' : 'Quase! ') + comparacao(par[g], par[1 - g]) +
          (fim ? ' Fim: você acertou ' + acertos2 + ' de ' + RODADAS + '.' : '');
        prox.textContent = fim ? 'Jogar de novo' : 'Próxima rodada';
        prox.hidden = false;
        prox.focus();
      });
    });
    prox.addEventListener('click', function () { novaRodada(); opcoes[0].focus(); });
    mostrar(duelo);
    novaRodada();
  }

  // ---------- 3. seu peso em outros mundos (mesma conta da calculadora da página inicial) ----------
  var campo = $('mcPeso'), lista = $('mcPesos');
  if (campo && lista) {
    var comPeso = corpos.filter(function (c) { return c.g; });
    var desenhar = function () {
      var v = parseFloat(campo.value) || 0;
      lista.textContent = '';
      comPeso.forEach(function (c) {
        var li = document.createElement('li');
        var img = document.createElement('img');
        img.src = c.mini; img.alt = ''; img.width = 48; img.height = 48; img.decoding = 'async';
        var n = document.createElement('span'); n.className = 'mc-peso-nome'; n.textContent = c.nome;
        var kg = document.createElement('b'); kg.textContent = (v * c.g).toFixed(1).replace('.', ',') + ' kg';
        li.appendChild(img); li.appendChild(n); li.appendChild(kg);
        lista.appendChild(li);
      });
    };
    campo.addEventListener('input', desenhar);
    desenhar();
  }

  // ---------- 4. desafios do céu (marcados só neste aparelho) ----------
  var caixas = [].slice.call(document.querySelectorAll('[data-desafio]'));
  var conhecidos = caixas.map(function (c) { return c.getAttribute('data-desafio'); });
  var marcados = [];
  try {
    var salvo = JSON.parse(localStorage.getItem('celestia-desafios') || '[]');
    if (Array.isArray(salvo)) marcados = salvo.filter(function (id) { return conhecidos.indexOf(id) >= 0; });
  } catch (e) { marcados = []; }
  caixas.forEach(function (c) {
    mostrar(c.closest('label'));
    c.checked = marcados.indexOf(c.getAttribute('data-desafio')) >= 0;
    c.addEventListener('change', function () {
      var ids = caixas.filter(function (x) { return x.checked; }).map(function (x) { return x.getAttribute('data-desafio'); });
      try { if (ids.length) localStorage.setItem('celestia-desafios', JSON.stringify(ids)); else localStorage.removeItem('celestia-desafios'); } catch (e) { /* sem armazenamento: vale só nesta visita */ }
    });
  });

  // ---------- 5. folha para imprimir ----------
  var imp = $('mcImprimir');
  if (imp) { mostrar(imp); imp.addEventListener('click', function () { window.print(); }); }
}());
