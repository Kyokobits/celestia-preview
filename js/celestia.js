(()=>{
const $=id=>document.getElementById(id);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt=n=>n.toLocaleString('pt-BR');
// avisos curtos para leitores de tela (região role=status do index.html): troca de etapa, de objeto, resposta de curiosidade.
// Melhor que anunciar painéis inteiros a cada clique.
const avisar=t=>{const a=$('avisos');if(!a)return;a.textContent='';setTimeout(()=>{a.textContent=t},60)};

// ---------- nivel ----------
const setLv=l=>{document.body.dataset.lv=l;$('lvB').setAttribute('aria-pressed',l==='b');$('lvA').setAttribute('aria-pressed',l==='a');try{localStorage.setItem('celestia-lv',l)}catch(e){}};
$('lvB').onclick=()=>setLv('b');$('lvA').onclick=()=>setLv('a');
try{const s=localStorage.getItem('celestia-lv');if(s==='a'||s==='b')setLv(s)}catch(e){}

// ---------- animações contínuas (WCAG 2.2.2: pausar o que se move sozinho) ----------
// Rotação automática dos astros e das naves, órbitas, disco do buraco negro, faixa de nomes e pulsos param com o botão
// "Pausar animações" da capa (a escolha fica guardada no aparelho) e já começam parados quando o sistema pede menos
// movimento (prefers-reduced-motion). PAR = parado; as cenas 3D registram em aoPausar o que fazer quando muda.
let PAR=RM;try{const s=localStorage.getItem('celestia-anim');if(s==='parado')PAR=true;else if(s==='ativo')PAR=false}catch(e){}
const aoPausar=[];
const setPar=(p,salvar)=>{PAR=p;document.body.classList.toggle('parado',p);const b=$('anim');if(b)b.textContent=p?'Retomar animações':'Pausar animações';
 aoPausar.forEach(f=>f(p));if(salvar)try{localStorage.setItem('celestia-anim',p?'parado':'ativo')}catch(e){}};
if($('anim'))$('anim').addEventListener('click',()=>setPar(!PAR,true));setPar(PAR);

// ---------- marquee ----------
const mq=['Sol','Mercúrio','Vênus','Terra','Lua','Marte','Júpiter','Saturno','Urano','Netuno','Via Láctea','Andrômeda','Sombrero','Quinteto de Stephan','Campo Profundo'];
const mqh=mq.map(x=>`<span>${x}<i>✦</i></span>`).join('');$('marq').innerHTML=mqh+mqh;

// ---------- menu do celular ----------
(()=>{const nav=document.querySelector('nav.top'),b=$('mBtn');
 const set=o=>{nav.classList.toggle('open',o);b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'Fechar menu':'Abrir menu')};
 b.addEventListener('click',()=>set(!nav.classList.contains('open')));
 $('navLinks').addEventListener('click',e=>{if(e.target.closest('a'))set(false)});
 addEventListener('keydown',e=>{if(e.key==='Escape')set(false)});
 document.addEventListener('click',e=>{if(!nav.contains(e.target))set(false)});
})();

// ---------- cursor e parallax ----------
const cur=$('cur');let cx=0,cy=0,tx=0,ty=0;
if(matchMedia('(pointer:fine)').matches&&!RM){$('topo').addEventListener('pointermove',e=>{const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;$('heroBg').style.setProperty('--px',(-x*24)+'px');$('heroBg').style.setProperty('--py',(-y*18)+'px')})}
if(false){
 addEventListener('pointermove',e=>{tx=e.clientX;ty=e.clientY;const t=e.target.closest&&e.target.closest('a,button,[data-lb],canvas,input,.mk');cur.classList.toggle('big',!!t&&!e.target.closest('canvas'))});
 (function f(){cx+=(tx-cx)*.2;cy+=(ty-cy)*.2;cur.style.transform=`translate(${cx}px,${cy}px) translate(-50%,-50%)`;requestAnimationFrame(f)})();
 $('topo').addEventListener('pointermove',e=>{const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;$('heroBg').style.setProperty('--px',(-x*24)+'px');$('heroBg').style.setProperty('--py',(-y*18)+'px')});
}else cur.style.display='none';

// ---------- dados: validação ----------
// Textos, números e fotos ficam em site/data/*.json (com fontes e revisão científica; ver docs/DADOS.md e
// docs/CIENCIA.md). ferramentas/gerar-dados.js junta as tabelas, sem os metadados, em js/dados.js (window.CELESTIA_DADOS).
// Antes de qualquer dado entrar no HTML, o pacote inteiro é conferido: versão, tabelas esperadas, campos obrigatórios,
// campo desconhecido, tipo e formato, texto sem < > " ` (entra em innerHTML e em atributos) e referências (foto,
// crédito, corpo) que existem. Qualquer problema reprova o pacote e o site mostra o aviso de conteúdo indisponível
// (semDados), sem quebrar o resto da página. O gerador e os testes usam este mesmo trecho (entre os comentários
// "dados: validação" e "dados: fim da validação"); por isso ele não depende da página (DOM).
const DV=(()=>{
 const txt=v=>typeof v==='string'&&v.length>0&&v.length<=1500&&!/[<>"`]/.test(v),
  id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(v),
  num=v=>typeof v==='number'&&isFinite(v),pos=v=>num(v)&&v>0,sim=v=>v===true,
  um=(...l)=>v=>l.includes(v),padrao=r=>v=>typeof v==='string'&&r.test(v),
  objeto=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
 // esq: campo -> regra; "campo?" = opcional. confere() anota cada problema com o caminho (tabela[i].campo).
 const confere=(v,esq,onde,erros)=>{if(!objeto(v)){erros.push(onde+': não é um objeto');return}
  const campos=Object.keys(esq).map(k=>k.replace(/\?$/,''));
  Object.keys(v).forEach(k=>{if(!campos.includes(k))erros.push(onde+'.'+k+': campo desconhecido')});
  Object.entries(esq).forEach(([k,r])=>{const op=k.endsWith('?'),c=k.replace(/\?$/,'');
   if(v[c]===undefined){if(!op)erros.push(onde+'.'+c+': campo obrigatório ausente');return}
   if(typeof r==='object'){Array.isArray(r)?(Array.isArray(v[c])&&v[c].length?v[c].forEach((x,i)=>confere(x,r[0],onde+'.'+c+'['+i+']',erros)):erros.push(onde+'.'+c+': lista vazia ou ausente')):confere(v[c],r,onde+'.'+c,erros)}
   else if(!r(v[c]))erros.push(onde+'.'+c+': valor fora do formato')})};
 const niveis=(req)=>({b:txt,[req?'a':'a?']:txt,'c?':txt});// c = modo Criança (etapa 2.3); sem c, o site usa b
 const ESQ={
  creditos:{id,texto:txt},
  fotos:{id,titulo:txt,descricao:niveis(0),credito:id,categoria:um('fotografia','imagem_processada','ilustracao','simulacao'),'inteira?':sim,
   largura:pos,proporcao:pos,'original?':padrao(/^assets\/[\w.-]+\.jpg$/)},
  corpos:{id,nome:txt,subtitulo:txt,foto:id,ficha:[{rotulo:txt,valor:txt}],texto:niveis(1),gravidade_terra:v=>v===null||pos(v),
   'animacao_3d?':{raio_cena:pos,distancia_cena:pos,periodo_orbital_anos:pos,inclinacao_eixo_graus:num,'aneis?':sim,'orbita_de?':id}},
  via_lactea:{id,nome:txt,tipo:txt,'classe?':um('sun','bh','snr','cl','star'),'centro?':sim,'longitude_graus?':num,'latitude_graus?':num,
   'distancia_mil_anos_luz?':v=>num(v)&&v>=0,distancia_texto:txt,texto:niveis(1),foto:id},
  galaxias:{id,nome:txt,distancia_anos_luz:pos,distancia_texto:txt,'classe?':um('glow','m87'),foto:id,'pesada?':sim,texto:niveis(1)},
  viagem:{id,titulo:txt,objeto_3d:id,foto:id,distancia_texto:txt,texto:niveis(1),link:padrao(/^#[a-z]+$/),'corpo?':id,rotulo_link:txt},
  ciclo_estelar:{id,caminho:um('comum','sol','grande'),nome:txt,exemplo:txt,foto:id,'etiqueta?':txt,texto:niveis(1)},
  escala:{id,nome:txt,tamanho_km:pos,tamanho_texto:txt,texto:niveis(0),'nome_com_artigo?':txt,
   visual:{tipo:um('svg','textura','foto'),nome:id,'centralizar?':sim,'brilho?':sim,'fracao?':v=>num(v)&&v>0&&v<=1}},
  curiosidades:{id,pergunta:txt,texto:niveis(0),foto:id},
  naves:{id,nome:txt,foto:id,modelo:padrao(/^models\/[\w-]+\.glb$/),distancia_texto:txt,texto:niveis(1)},
  capa:{id,nome:txt,cor:padrao(/^#[0-9a-fA-F]{6}$/),inclinacao_exibida_graus:num}
 };
 const TABELAS=Object.keys(ESQ),SVG=['pessoa','everest','orbita'],FOTOS_FIXAS=['m87','sgr','bh'];
 const validar=P=>{const erros=[];
  if(!objeto(P)||P.versao!==1||!objeto(P.tabelas))return{ok:false,erros:['pacote ausente ou de outra versão']};
  const T=P.tabelas;
  Object.keys(T).forEach(t=>{if(!TABELAS.includes(t))erros.push(t+': tabela desconhecida')});
  TABELAS.forEach(t=>{if(!Array.isArray(T[t])||!T[t].length){erros.push(t+': tabela ausente ou vazia');return}
   const vistos=new Set();T[t].forEach((x,i)=>{confere(x,ESQ[t],t+'['+i+']',erros);if(objeto(x)){if(vistos.has(x.id))erros.push(t+'['+i+'].id: repetido');vistos.add(x.id)}})});
  if(erros.length)return{ok:false,erros};
  // referências entre tabelas e o que o código espera encontrar
  const ids=t=>new Set(T[t].map(x=>x.id)),fotos=ids('fotos'),creditos=ids('creditos'),corpos=ids('corpos');
  const ref=(conj,v,onde)=>{if(!conj.has(v))erros.push(onde+': "'+v+'" não existe')};
  T.fotos.forEach((f,i)=>ref(creditos,f.credito,'fotos['+i+'].credito'));
  ['corpos','via_lactea','galaxias','viagem','ciclo_estelar','curiosidades','naves'].forEach(t=>T[t].forEach((x,i)=>ref(fotos,x.foto,t+'['+i+'].foto')));
  T.corpos.forEach((c,i)=>{if(c.animacao_3d&&c.animacao_3d.orbita_de)ref(corpos,c.animacao_3d.orbita_de,'corpos['+i+'].animacao_3d.orbita_de')});
  T.viagem.forEach((v,i)=>{if(v.corpo)ref(corpos,v.corpo,'viagem['+i+'].corpo')});
  T.escala.forEach((e,i)=>{const v=e.visual,o='escala['+i+'].visual';
   if(v.tipo==='foto'){ref(fotos,v.nome,o+'.nome');if(v.fracao==null)erros.push(o+'.fracao: obrigatória para foto')}
   else if(v.tipo==='svg'&&!SVG.includes(v.nome))erros.push(o+'.nome: desenho desconhecido')});
  FOTOS_FIXAS.forEach(k=>ref(fotos,k,'fotos (usada pela seção de buracos negros)'));
  T.capa.forEach((a,i)=>ref(fotos,a.id==='venusS'?'venus':a.id,'capa['+i+'] (foto da capa sem 3D)'));
  ['comum','sol','grande'].forEach(c=>{if(!T.ciclo_estelar.some(x=>x.caminho===c))erros.push('ciclo_estelar: caminho "'+c+'" vazio')});
  if(T.escala.length<2)erros.push('escala: são precisas ao menos 2 etapas');
  return{ok:!erros.length,erros}};
 // adapta as tabelas para as estruturas que o resto do código já usava (mesmos nomes e campos de antes da etapa 2.1)
 const adaptar=T=>{
  const CR=Object.fromEntries(T.creditos.map(c=>[c.id,c.texto])),TYC={fotografia:'f',imagem_processada:'c',ilustracao:'i',simulacao:'s'};
  const PH=T.fotos.map(f=>{const p={k:f.id,t:f.titulo,d:f.descricao.b,c:CR[f.credito],ty:TYC[f.categoria]};if(f.inteira)p.ct=1;p.w=f.largura;p.ar=f.proporcao;if(f.original)p.o=f.original;return p});
  const B=T.corpos.map(c=>{const b={id:c.id,n:c.nome,sub:c.subtitulo,ph:c.foto},a=c.animacao_3d;
   if(a){b.r=a.raio_cena;b.o=a.distancia_cena;b.p=a.periodo_orbital_anos;b.tilt=a.inclinacao_eixo_graus;if(a.aneis)b.ring=1;if(a.orbita_de)b.parent=a.orbita_de}
   b.f=c.ficha.map(x=>[x.rotulo,x.valor]);b.b=c.texto.b;b.a=c.texto.a;b.g=c.gravidade_terra;return b});
  const GM=T.via_lactea.map(m=>{const g={id:m.id,n:m.nome,k:m.tipo};if(m.classe)g.cls=m.classe;if(m.centro)g.center=1;
   if(m.longitude_graus!=null){g.l=m.longitude_graus;g.b=m.latitude_graus;g.d=m.distancia_mil_anos_luz}
   g.dist=m.distancia_texto;g.b1=m.texto.b;g.a=m.texto.a;g.ph=m.foto;return g});
  const BY=T.galaxias.map(s=>{const y={n:s.nome,ly:s.distancia_anos_luz,dist:s.distancia_texto};if(s.classe)y.cls=s.classe;y.ph=s.foto;if(s.pesada)y.heavy=1;y.b=s.texto.b;y.a=s.texto.a;return y});
  const VJ=T.viagem.map(v=>{const j={t:v.titulo,o:v.objeto_3d,ph:v.foto,d:v.distancia_texto,f:v.texto.b,fa:v.texto.a,go:v.link};if(v.corpo)j.sel=v.corpo;j.lab=v.rotulo_link;return j});
  const etapa=s=>{const e={n:s.nome,ex:s.exemplo,ph:s.foto};if(s.etiqueta)e.tag=s.etiqueta;e.b=s.texto.b;e.a=s.texto.a;return e},cam=c=>T.ciclo_estelar.filter(x=>x.caminho===c).map(etapa);
  const vis=v=>v.tipo==='svg'?Object.assign({v:v.nome},v.centralizar?{c:1}:{}):v.tipo==='textura'?Object.assign({t:v.nome},v.brilho?{glow:1}:{}):{p:v.nome,k:v.fracao};
  return{CR,PH,B,GM,BY,VJ,S0:cam('comum'),SP:{sol:cam('sol'),grande:cam('grande')},
   L:T.escala.map(e=>[e.nome,e.tamanho_km,e.tamanho_texto,e.texto.b,vis(e.visual)]),A:T.escala.filter(e=>e.nome_com_artigo).map(e=>e.nome_com_artigo),
   C:T.curiosidades.map(c=>[c.pergunta,c.texto.b,c.foto]),
   CF:T.naves.map(c=>({k:c.id,f:c.foto,n:c.nome,u:c.modelo,dist:c.distancia_texto,b:c.texto.b,a:c.texto.a})),
   ASTROS:T.capa.map(a=>[a.id,a.nome,a.cor,a.inclinacao_exibida_graus])}};
 const carregar=P=>{let r;try{r=validar(P)}catch(e){r={ok:false,erros:['erro ao validar: '+e.message]}}
  return r.ok?{ok:true,erros:[],dados:adaptar(P.tabelas)}:{ok:false,erros:r.erros}};
 return{validar,adaptar,carregar,TABELAS};
})();
// ---------- dados: fim da validação ----------

// sem dados (arquivo não chegou ou reprovou na validação): o resto da página continua (menu, níveis, textos fixos,
// rodapé); cada seção que dependia dos dados mostra o aviso, controles sem efeito ficam desativados e as cenas 3D,
// que também dependem deles, não são montadas.
const semDados=erros=>{document.body.classList.add('sem-dados');
 console.error('Celestia: dados indisponíveis ou fora do formato. '+(erros||[]).slice(0,5).join(' | '));
 const msg='Não foi possível carregar este conteúdo. Verifique a conexão e recarregue a página.';
 ['panel','galInfo','bcard','gallery','life','bhPh','flips','craftInfo','sViz','pesoBars','vjIms'].forEach(i=>{const e=$(i);if(!e)return;
  const p=document.createElement('p');p.className='sem-dados-aviso';p.textContent=msg;e.replaceChildren(p)});
 if($('vjT'))$('vjT').textContent='Viagem indisponível';if($('vjD'))$('vjD').textContent=msg;if($('vjGo'))$('vjGo').style.display='none';
 if($('craftMsg'))$('craftMsg').textContent=msg;if($('gHint'))$('gHint').textContent=msg;if($('gpick'))$('gpick').style.display='none';
 document.querySelectorAll('.stage3d').forEach(s=>{s.classList.add('no3d');const f=s.querySelector('.fallback');if(f)f.textContent=msg});
 ['sRange','peso','tilt'].forEach(i=>{if($(i))$(i).disabled=true});document.querySelectorAll('#massa button').forEach(b=>b.disabled=true);
 // a lista de créditos vem dos dados; a foto de fundo da capa (CSS) continua creditada na página de créditos
 if($('creds')){const li=document.createElement('li');li.textContent='Lista de créditos indisponível agora: veja a página "Créditos e licenças completos", logo abaixo.';$('creds').replaceChildren(li)}
 avisar(msg)};
const DADOS=DV.carregar(window.CELESTIA_DADOS);
if(!DADOS.ok){semDados(DADOS.erros);return}
const{CR,PH,B,GM,BY,VJ,S0,SP,L,A,C,CF,ASTROS}=DADOS.dados;

const TY={f:'Fotografia',c:'Imagem científica processada',i:'Ilustração artística',s:'Simulação por computador'};
const tyOf=k=>{const p=PH[phById[k]];return p&&TY[p.ty]||''};
const ctOf=k=>{const p=PH[phById[k]];return p&&p.ct?' ct':''};
const phById=Object.fromEntries(PH.map((p,i)=>[p.k,i]));
// IMGV: troque o valor quando substituir fotos; p.v força uma versão só para uma foto
const IMGV='20261218b';
const src=k=>{const p=PH[phById[k]];return(p&&p.f?p.f:'img/p_'+k+'.jpg')+'?v='+(p&&p.v||IMGV)};
// versões menores (img/m/, 800 px de largura, geradas por ferramentas/otimizar_imagens.py) para onde a foto aparece
// pequena; a tela cheia usa sempre o original. Foto trocada pelo midia.json (p.f) ou já pequena: usa o original.
const mini=k=>{const p=PH[phById[k]];return p&&!p.f&&p.w>800?'img/m/p_'+k+'.jpg?v='+(p.v||IMGV):src(k)};
// fonte(k, tamanho): o navegador escolhe entre a versão menor e o original conforme o tamanho exibido e a tela.
// A versão de 800 px é declarada como 560w de propósito (folga de qualidade): reduzir 800->725 px deixava as estrelas
// pontuais mais suaves que reduzir direto do original; assim ela só é usada quando a foto aparece com até 560 px reais.
const fonte=(k,tam)=>{const p=PH[phById[k]];return p&&!p.f&&p.w>800?`src="${mini(k)}" srcset="${mini(k)} 560w, ${src(k)} ${p.w}w" sizes="${tam}"`:`src="${src(k)}"`};
// perto(el, fn): roda fn uma vez, quando el chega a "margem" da tela (padrão: 1,5 tela antes). Usado para baixar
// imagens e montar cenas 3D só quando o visitante se aproxima. Sem IntersectionObserver, roda na hora.
const perto=(el,fn,margem='150% 0px')=>{if(!el)return;if(!('IntersectionObserver'in window)){fn();return}let feito=false;
 const ob=new IntersectionObserver(es=>{if(feito||!es.some(e=>e.isIntersecting))return;feito=true;ob.disconnect();fn()},{rootMargin:margem});ob.observe(el)};

// ---------- lightbox ----------
const lb=$('lb');let lbI=0;
const openLB=i=>{lbI=(i+PH.length)%PH.length;const p=PH[lbI];$('lbImg').src=src(p.k);$('lbImg').alt=p.t;$('lbT').textContent=p.t;$('lbD').textContent=p.d;$('lbC').textContent=(TY[p.ty]?TY[p.ty]+' · ':'')+'Crédito: '+p.c;
 const o=$('lbO');o.hidden=!p.o;if(p.o){o.href=p.o;o.download='celestia_'+p.k+'_original.jpg'}
 const f=$('lbF');f.hidden=!p.u;if(p.u)f.href=p.u;
 if(!lb.open){lbVolta=document.activeElement;lb.showModal()}};
// ao fechar, o foco volta para o que abriu a tela cheia (o diálogo modal já prende o foco enquanto está aberto)
let lbVolta=null;lb.addEventListener('close',()=>{if(lbVolta&&lbVolta.isConnected&&lbVolta.focus)lbVolta.focus({preventScroll:true});lbVolta=null});
$('lbX').onclick=()=>lb.close();$('lbP').onclick=()=>openLB(lbI-1);$('lbN').onclick=()=>openLB(lbI+1);
lb.addEventListener('keydown',e=>{if(e.key==='ArrowRight')openLB(lbI+1);if(e.key==='ArrowLeft')openLB(lbI-1)});
lb.addEventListener('click',e=>{if(e.target===lb||e.target.classList.contains('lbi'))lb.close()});
document.addEventListener('click',e=>{const t=e.target.closest('[data-lb]');if(t)openLB(phById[t.dataset.lb])});

// ---------- galeria ----------
// carrossel e tela cheia usam a MESMA lista (PH), na mesma ordem: toda foto que abre em tela cheia está no carrossel
const drawGallery=()=>{$('gallery').innerHTML=PH.map(p=>{const a=Math.min(1.9,Math.max(.72,p.ar||1));return`<button class="gi" data-lb="${p.k}" aria-haspopup="dialog" style="--ar:${a.toFixed(3)}"><div class="fr"><img ${fonte(p.k,`(max-width:${Math.round(420*a/.84)}px) 84vw, ${Math.round(420*a)}px`)} alt="" loading="lazy" decoding="async">${TY[p.ty]?`<span class="ty">${TY[p.ty]}</span>`:''}</div><h3>${p.t}</h3><p>Crédito: ${p.c}</p></button>`}).join('');
document.querySelectorAll('.gi').forEach(g=>{const f=g.querySelector('.fr');
 g.addEventListener('pointermove',e=>{if(RM)return;const r=f.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;f.style.setProperty('--ry',((x-.5)*14)+'deg');f.style.setProperty('--rx',((.5-y)*14)+'deg');f.style.setProperty('--gx',x*100+'%');f.style.setProperty('--gy',y*100+'%')});
 g.addEventListener('pointerleave',()=>{f.style.setProperty('--ry','0deg');f.style.setProperty('--rx','0deg')})});};
drawGallery();
const gal=$('gallery');const gstep=d=>gal.scrollBy({left:d*Math.min(400,gal.clientWidth*.8),behavior:RM?'auto':'smooth'});
$('gPrev').onclick=()=>gstep(-1);$('gNext').onclick=()=>gstep(1);

// ---------- lista de mídia (midia.json, mantida pelo script baixar_midia.py) ----------
// Segurança: o que vem do midia.json entra em HTML (innerHTML) e em links; item com campo fora do formato é ignorado
// (o site segue com os dados embutidos). Textos sem < > " `; arquivos só em img/ ou assets/; links só https.
const mTxt=v=>v==null||(typeof v==='string'&&!/[<>"`]/.test(v)),mArq=v=>v==null||(typeof v==='string'&&/^(img|assets)\/[\w\-\/.]+$/.test(v)&&!v.includes('..')),
 mOk=m=>m&&typeof m==='object'&&typeof m.chave==='string'&&/^[a-z0-9_]+$/.test(m.chave)&&mArq(m.arquivo)&&mArq(m.leve)&&mArq(m.original)&&
  (m.fonte_url==null||(typeof m.fonte_url==='string'&&/^https:\/\/[^\s<>"`]+$/.test(m.fonte_url)))&&mTxt(m.credito)&&mTxt(m.nome)&&mTxt(m.descricao);
fetch('midia.json').then(r=>r.ok?r.json():null).then(d=>{if(!d||!Array.isArray(d.midias))return;const troca={};let nova=0;
 d.midias.forEach(m=>{if(!mOk(m)||m.tipo!=='foto'||!m.arquivo||(m.status&&m.status!=='ok'))return;const i=phById[m.chave];
  if(i!=null){const p=PH[i],antes=src(m.chave),mAntes=mini(m.chave),agora=m.leve||m.arquivo;
   if(m.leve&&m.original)p.o=m.original;if(agora!==antes.split('?')[0]){p.f=agora;troca[antes]=troca[mAntes]=src(m.chave)}
   if(m.fonte_url&&m.credito)p.c=m.credito;if(m.fonte_url)p.u=m.fonte_url}
  else if(m.galeria){PH.push({k:m.chave,t:m.nome,d:m.descricao||'',c:m.credito||'NASA',f:m.leve||m.arquivo,o:m.leve?(m.original||m.arquivo):undefined,u:m.fonte_url});phById[m.chave]=PH.length-1;nova++}});
 document.querySelectorAll('img').forEach(im=>{const a=im.getAttribute('src');if(troca[a]){im.removeAttribute('srcset');im.src=troca[a]}});
 if(nova)drawGallery();
}).catch(()=>{});

// ---------- corpos do sistema solar ----------
// dados: site/data/corpos.json
const bIdx=Object.fromEntries(B.map((b,i)=>[b.id,i]));
let sel=0;
const panel=$('panel');
const drawPanel=()=>{const b=B[sel],p=PH[phById[b.ph]];
 panel.innerHTML=`<figure><div class="ph${ctOf(b.ph)}" data-lb="${b.ph}" role="button" tabindex="0" aria-haspopup="dialog" aria-label="Ver foto de ${b.n} em tela cheia"><img ${fonte(b.ph,'(max-width:980px) 92vw, 560px')} alt="${p.t}" loading="lazy" decoding="async"></div><figcaption class="cred" title="${p.d} Crédito: ${p.c}">${p.d} Crédito: ${p.c}</figcaption></figure>
 <div><h3>${b.n}</h3><p class="sub">${b.sub}</p></div>
 <dl class="facts">${b.f.map(x=>`<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('')}</dl>
 <p class="b">${b.b}</p><p class="a">${b.a}</p>
 <div class="pnav"><button id="pp">← ${B[(sel+B.length-1)%B.length].n}</button><button id="pn">${B[(sel+1)%B.length].n} →</button></div>`;
 $('pp').onclick=()=>{select((sel+B.length-1)%B.length);$('pp').focus()};$('pn').onclick=()=>{select((sel+1)%B.length);$('pn').focus()};
 panel.querySelector('.ph').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openLB(phById[b.ph])}});
 document.querySelectorAll('#chips .chip').forEach((c,i)=>c.setAttribute('aria-pressed',i===sel));
};
$('chips').innerHTML=B.map((b,i)=>`<button class="chip" data-i="${i}">${b.n}</button>`).join('');
$('chips').addEventListener('click',e=>{const c=e.target.closest('.chip');if(c)select(+c.dataset.i)});
let onSelect=()=>{};
function select(i){sel=i;drawPanel();onSelect(i);avisar(B[i].n+': '+B[i].sub)}
drawPanel();

// ---------- galaxia: marcadores e info ----------
const gInfo=$('galInfo');let gSel=0,onGal=()=>{};
const drawG=i=>{gSel=i;const m=GM[i];const p=m.ph?PH[phById[m.ph]]:null;
 gInfo.innerHTML=(p?`<figure style="margin:0"><div class="ph${ctOf(m.ph)}" data-lb="${m.ph}" role="button" tabindex="0" aria-haspopup="dialog" aria-label="Ver ${p.t} em tela cheia"><img ${fonte(m.ph,'(max-width:980px) 92vw, 560px')} alt="${p.t}" loading="lazy" decoding="async"></div><figcaption class="cred">${tyOf(m.ph)?tyOf(m.ph)+' · ':''}Crédito: ${p.c}</figcaption></figure>`:'')+
 `<div><p class="kind">${m.k}</p><h3>${m.n}</h3><p class="dist">${m.dist}</p></div><p class="b">${m.b1}</p><p class="a">${m.a}</p>`;
 document.querySelectorAll('.mk').forEach((k,j)=>k.classList.toggle('on',j===i));
 document.querySelectorAll('#galChips .chip').forEach((c,j)=>c.setAttribute('aria-pressed',j===i));
};
const selG=i=>{drawG(i);onGal(i);avisar(GM[i].n+', '+GM[i].k+', '+GM[i].dist)};
$('galMarks').innerHTML=GM.map((m,i)=>`<button class="mk ${m.cls||''}" data-i="${i}"><i></i><span>${m.n}</span><small class="sr">, ${m.k}, ${m.dist}</small><b class="cnt" aria-hidden="true"></b></button>`).join('');
$('galMarks').addEventListener('click',e=>{const k=e.target.closest('.mk');if(k)selG(+k.dataset.i)});
$('galChips').innerHTML=GM.map((m,i)=>`<button class="chip" data-i="${i}">${m.n}</button>`).join('');
$('galChips').addEventListener('click',e=>{const c=e.target.closest('.chip');if(c)selG(+c.dataset.i)});
drawG(2);
gInfo.addEventListener('keydown',e=>{const t=e.target.closest('[data-lb]');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openLB(phById[t.dataset.lb])}});

// ---------- alem da via lactea ----------
const lp=ly=>((Math.log10(ly)-6)/4*92+4);
$('ruler').innerHTML=[[1e6,'1 milhão'],[1e7,'10 milhões'],[1e8,'100 milhões'],[1e9,'1 bilhão'],[1e10,'10 bilhões']].map(t=>`<span class="tk" style="left:${lp(t[0])}%">${t[1]}</span>`).join('')+
 BY.map((s,i)=>`<button class="stop" data-i="${i}" style="left:${lp(s.ly)}%;${i===2?'bottom:70px':''}" aria-label="${s.n}, ${s.dist}"><span class="th ${s.cls||''}">${s.ph?`<img src="${mini(s.ph)}" alt="" loading="lazy" decoding="async">`:''}</span><b>${s.n}</b><span class="ln"></span></button>`).join('');
const drawBy=i=>{const s=BY[i];const p=s.ph?PH[phById[s.ph]]:null;
 $('bcard').innerHTML=(p?`<figure style="margin:0"><div class="ph${ctOf(s.ph)}" data-lb="${s.ph}" role="button" tabindex="0" aria-haspopup="dialog" aria-label="Ver ${p.t} em tela cheia"><img ${fonte(s.ph,'(max-width:980px) 92vw, 560px')} alt="${p.t}" loading="lazy" decoding="async"></div><figcaption class="cred">Crédito: ${p.c}</figcaption></figure>`:`<div class="ph empty" aria-hidden="true"><div class="th ${s.cls}" style="width:100%;height:100%"></div></div>`)+
 `<div><h3 style="font-size:44px;margin:0">${s.n}</h3><p class="dist">${s.dist}</p><p class="b">${s.b}</p><p class="a">${s.a}</p></div>`;
 document.querySelectorAll('.stop').forEach((k,j)=>k.classList.toggle('on',j===i))};
['pointerover','focusin','click'].forEach(ev=>$('ruler').addEventListener(ev,e=>{const k=e.target.closest('.stop');if(k)drawBy(+k.dataset.i)}));
drawBy(1);
$('bcard').addEventListener('keydown',e=>{const t=e.target.closest('[data-lb]');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openLB(phById[t.dataset.lb])}});

// ---------- viagem pelo scroll ----------
const VJS={p:0,gl:false};
(()=>{
 const sec=$('viagem'),n=VJ.length;sec.style.setProperty('--vn',n);
 // alternativa sem 3D: fotos com o fundo preto fundido ao céu (sem molduras retangulares)
 $('vjIms').innerHTML=VJ.map((v,i)=>`<figure class="vj-im" data-i="${i}"><img src="${src(v.ph)}" alt="${PH[phById[v.ph]].t}" loading="lazy" decoding="async"></figure>`).join('');
 $('vjRail').innerHTML=VJ.map((v,i)=>`<li><button type="button" data-i="${i}" aria-label="Ir para ${v.t}"><i></i><b>${v.t}</b></button></li>`).join('');
 const st=sec.querySelector('.vj-st');const bar=document.createElement('div');bar.className='vj-bar';st.appendChild(bar);
 const ims=[...sec.querySelectorAll('.vj-im')],rb=[...sec.querySelectorAll('.vj-rail button')],txt=sec.querySelector('.vj-txt');
 let cur=-1;
 const cred=i=>{const v=VJ[i];if(VJS.gl)return v.o==='galaxy'||v.o==='galaxies'?'Visualização ilustrativa feita no próprio site. Tamanhos e distâncias fora de escala.':'Textura: Solar System Scope (CC BY 4.0), baseada em dados da NASA. Tamanhos e distâncias fora de escala.';
  const p=PH[phById[v.ph]];return(tyOf(v.ph)||'Foto')+': '+p.t+'. Crédito: '+p.c};
 const show=i=>{if(i===cur)return;cur=i;const v=VJ[i];
  $('vjN').textContent=`Parada ${i+1} de ${n}`;$('vjT').textContent=v.t;$('vjD').textContent=v.d;$('vjF').textContent=v.f;$('vjFa').textContent=v.fa;
  const g=$('vjGo');g.textContent=v.lab+' →';g.href=v.go;g.dataset.sel=v.sel||'';
  $('vjC').textContent=cred(i);
  if(!RM){txt.classList.remove('pop');void txt.offsetWidth;txt.classList.add('pop')}
  ims.forEach((m,j)=>m.classList.toggle('on',j===i));
  rb.forEach((b,j)=>{b.classList.toggle('on',j===i);b.classList.toggle('done',j<i);b.setAttribute('aria-current',j===i?'step':'false')})};
 VJS.refresh=()=>{const i=cur;cur=-1;show(Math.max(0,i))};
 const span=()=>Math.max(1,sec.offsetHeight-innerHeight);
 let raf=0;
 const upd=()=>{raf=0;const r=sec.getBoundingClientRect();const p=Math.min(1,Math.max(0,-r.top/span()));VJS.p=p;
  const x=Math.min(n-.0001,p*n),i=Math.floor(x),t=x-i;show(i);
  bar.style.setProperty('--vp',(p*100).toFixed(1)+'%');
  $('vjHint').style.opacity=p>.02?0:1;
  if(!VJS.gl){if(!RM){const s=.8+.3*t;const mob=innerWidth<=860;ims[i].style.transform=mob?`translateX(50%) scale(${s})`:`translateY(-50%) scale(${s})`;
    const k=sec.querySelector('.vj-sky');k.style.setProperty('--sky',(p*-120).toFixed(1)+'px');k.style.setProperty('--skz',(1+t*.15).toFixed(3))}
   else ims[i].style.transform=''}};
 const req=()=>{if(!raf)raf=requestAnimationFrame(upd)};
 addEventListener('scroll',req,{passive:true});addEventListener('resize',req);req();// 1ª leitura no próximo quadro: não força um cálculo de layout extra no meio da montagem da página
 $('vjRail').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;
  scrollTo({top:sec.offsetTop+span()*(i+.3)/n,behavior:RM?'auto':'smooth'})});
 $('vjGo').addEventListener('click',e=>{const s=e.currentTarget.dataset.sel;if(s&&bIdx[s]!=null)select(bIdx[s])});
})();

// ---------- ciclo estelar ----------
const stCard=(s,i,tr)=>{const p=PH[phById[s.ph]],ty=tyOf(s.ph);
 return `<article class="st${tr?' tr':''}"><button class="orb${ctOf(s.ph)}" data-lb="${s.ph}" aria-haspopup="dialog" aria-label="${ty&&s.ph==='pulsar'?ty+': ':''}Ver ${p.t} em tela cheia"><img src="${mini(s.ph)}" alt="" loading="lazy" decoding="async">${ty&&s.ph==='pulsar'?`<span class="ty">${ty}</span>`:''}</button>
 <span class="num">${i+1}</span><h3>${s.n}</h3><p class="ex">Exemplo: ${s.ex}${s.tag?` · <em>${s.tag}</em>`:''}</p><p class="b">${s.b}</p><p class="a">${s.a}</p><p class="cred">${ty?ty+' · ':''}Crédito: ${p.c}</p></article>`};
let stPath='sol';
const drawLife=()=>{$('life').innerHTML=S0.map((s,i)=>stCard(s,i,1)).join('')+SP[stPath].map((s,i)=>stCard(s,i+2,0)).join('');
 $('life').dataset.path=stPath;document.querySelectorAll('#massa button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.p===stPath))};
$('massa').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.dataset.p===stPath)return;stPath=b.dataset.p;
 $('life').classList.add('swap');setTimeout(()=>{drawLife();$('life').classList.remove('swap')},RM?0:220);
 avisar((stPath==='sol'?'Estrelas como o Sol':'Estrelas de grande massa')+': '+S0.concat(SP[stPath]).map(x=>x.n).join(', ')+'.')});
drawLife();

// ---------- buraco negro ----------
$('bhPh').innerHTML=['m87','sgr','bh'].map(k=>{const p=PH[phById[k]];return `<figure><div class="bf" data-lb="${k}" role="button" tabindex="0" aria-haspopup="dialog" aria-label="Ver ${p.t} em tela cheia"><img src="${mini(k)}" alt="${p.t}" loading="lazy" decoding="async"></div><figcaption><b>${p.t}</b><span class="cred">Crédito: ${p.c}</span></figcaption></figure>`}).join('');
$('bhPh').addEventListener('keydown',e=>{const t=e.target.closest('[data-lb]');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openLB(phById[t.dataset.lb])}});
$('tilt').addEventListener('input',e=>$('bhv').style.setProperty('--tilt',e.target.value));

// ---------- escala ----------
const big=n=>{if(n<10)return n.toLocaleString('pt-BR',{maximumFractionDigits:1});if(n>=1e12)return(n/1e12).toLocaleString('pt-BR',{maximumFractionDigits:0})+' trilhões';if(n>=1e9)return(n/1e9).toLocaleString('pt-BR',{maximumFractionDigits:0})+' bilhões';if(n>=1e6)return(n/1e6).toLocaleString('pt-BR',{maximumFractionDigits:0})+' milhões';if(n>=1e3)return(n/1e3).toLocaleString('pt-BR',{maximumFractionDigits:0})+' mil';return n.toLocaleString('pt-BR',{maximumFractionDigits:0})};
const SVGV={
 pessoa:'<svg viewBox="0 0 40 100" preserveAspectRatio="xMidYMax meet"><circle cx="20" cy="9" r="8" fill="#cfe6ff"/><path d="M8 22q12-5 24 0l3 36h-6l-2-24-1 64h-7l-1-38-1 38h-7l-1-64-2 24H5z" fill="#cfe6ff"/></svg>',
 everest:'<svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMax meet"><path d="M0 100 38 62l14 8 30-46 14 14 12-26 30 40 16-6 46 54z" fill="#6f7f96"/><path d="M82 24l14 14 12-26 14 19-9-3-7 9-6-6-9 7z" fill="#eef4ff"/></svg>',
 orbita:(()=>{const a=[.39,.72,1,1.52,5.2,9.58,19.2,30.07];return'<svg viewBox="-101 -101 202 202">'+a.map((x,i)=>`<circle r="${(x/30.07*100).toFixed(2)}" fill="none" stroke="${i===7?'#a6d8ff':'rgba(255,255,255,.35)'}" stroke-width="${i===7?1.2:.6}"/>`).join('')+'<circle r="1.6" fill="#ffd27a"/></svg>'})()
};
// desenha o objeto com o tamanho (px) dado; o tamanho é sempre o maior lado (diâmetro ou altura)
let sPerto=false;// as imagens de fundo da escala só entram quando a seção se aproxima
const vis=(o,px)=>{const v=o[4];
 if(v.v)return`<span class="sv sv-${v.v}" style="width:${v.v==='everest'?px*2:v.v==='pessoa'?px*.4:px}px;height:${px}px">${SVGV[v.v]}</span>`;
 if(v.t)return`<span class="sph${v.glow?' glow':''}" style="width:${px}px;height:${px}px${sPerto?`;background-image:url(img/m/t_${v.t}.jpg)`:''}"></span>`;
 return`<span class="pim" style="width:${px}px;height:${px}px${sPerto?`;background-image:url(${mini(v.p)})`:''};background-size:${(100/v.k).toFixed(1)}%"></span>`};
const drawS=()=>{const i=+$('sRange').value;const o=L[i];$('sName').textContent=o[0];$('sSize').textContent=o[2];$('sText').textContent=o[3];
 const v=o[4],ph=v.p?PH[phById[v.p]]:null;
 $('sCred').textContent=v.t?'Textura: Solar System Scope (CC BY 4.0), dados da NASA':v.v==='orbita'?'Diagrama: órbitas dos planetas em escala; o Sol e os planetas não aparecem em escala.':ph?(tyOf(v.p)?tyOf(v.p)+' · ':'')+'Crédito: '+ph.c:'Silhueta ilustrativa';
 const D=v.v==='everest'?115:200;const vz=$('sViz');let h=`<div class="cur">${vis(o,D)}</div>`;
 if(i===0){$('sRatio').textContent='';vz.innerHTML=h;vz.setAttribute('aria-label',`${o[0]}, ${o[2]}.`);return}
 const ratio=o[1]/L[i-1][1],px=D/ratio;$('sRatio').textContent=`Cerca de ${big(ratio)} vezes maior que ${A[i-1]}`;
 const pos=v.c?'c':'bl';
 if(px>=10)h+=`<div class="prev ${pos}">${vis(L[i-1],px)}</div>`;
 else{const z=56/px;h+=`<div class="prev ${pos} tiny"><i style="width:${Math.max(px,1.2)}px;height:${Math.max(px,1.2)}px"></i></div><div class="lupa" aria-hidden="true"><div>${vis(L[i-1],56)}</div><small>${L[i-1][0]}: ampliação de ${big(Math.round(z))}×</small></div>`}
 vz.innerHTML=h;
 vz.setAttribute('aria-label',`${o[0]}, ${o[2]}. ${L[i-1][0]} aparece ${px<10?'como um ponto minúsculo':'menor, na mesma proporção'}.`)};
$('sRange').max=L.length-1;$('sRange').addEventListener('input',drawS);drawS();perto($('escala'),()=>{sPerto=true;drawS()});

// ---------- peso ----------
// leitura equivalente de uma balança regulada na Terra: massa × (g do astro ÷ g da Terra); a barra mais longa é a do
// maior g dos dados (nada fixo no código: muda sozinha se um valor de gravidade mudar)
const Wt=B.filter(b=>b.g).map(b=>({n:b.n,g:b.g})),gMax=Math.max(...Wt.map(w=>w.g));
const drawW=()=>{const v=parseFloat($('peso').value)||0;
 $('pesoBars').innerHTML=Wt.map(w=>`<div class="bar"><span>${w.n}</span><i style="width:${(w.g/gMax*100).toFixed(1)}%"></i><b>${(v*w.g).toFixed(1).replace('.',',')} kg</b></div>`).join('')};
$('peso').addEventListener('input',drawW);drawW();

// ---------- curiosidades ----------
$('flips').innerHTML=C.map((c,i)=>`<button class="flip" aria-pressed="false"><span class="in"><span class="f${c[2]?' img':''}"${c[2]?` data-bg="${mini(c[2])}"`:''}><strong>${c[0]}</strong><small>Toque para ver${c[2]?' · '+(PH[phById[c[2]]].ty==='i'?'Ilustração · ':'')+'Crédito: '+PH[phById[c[2]]].c:''}</small></span><span class="k" aria-hidden="true">${c[1]}</span></span></button>`).join('');
document.querySelectorAll('.flip').forEach(b=>b.addEventListener('click',()=>{const on=b.classList.toggle('on');b.setAttribute('aria-pressed',on);const k=b.querySelector('.k');k.setAttribute('aria-hidden',!on);if(on)avisar(k.textContent)}));
perto($('flips'),()=>document.querySelectorAll('#flips [data-bg]').forEach(f=>{f.style.backgroundImage=`url(${f.dataset.bg})`}));

// ---------- creditos ----------
$('creds').innerHTML=PH.map(p=>`<li><b>${p.t}:</b> ${p.c}${p.ty==='i'||p.ty==='s'?` <span class="cat">(${TY[p.ty].toLowerCase()})</span>`:''}</li>`).join('');

// ---------- capa: astros (com e sem 3D) ----------
// os botões dos astros já vêm escritos no index.html (reservam o espaço desde o primeiro quadro: sem salto na capa);
// se faltarem ou não baterem com ASTROS, são refeitos aqui
const botoesCapa=pick=>{const bs=pick.querySelectorAll('button');if(bs.length!==ASTROS.length||[...bs].some((b,i)=>b.textContent!==ASTROS[i][1]||b.dataset.i!==String(i)))pick.innerHTML=ASTROS.map((o,i)=>`<button data-i="${i}">${o[1]}</button>`).join('')};
// sem WebGL: foto oficial do astro escolhido no lugar do globo 3D; a dica de girar vira o crédito da foto
const capaSemGL=()=>{const box=$('heroGlobe'),pick=$('gpick'),dica=$('gHint');if(!box||!pick)return;
 box.classList.add('no3d');const img=document.createElement('img');img.className='gfoto';img.decoding='async';box.appendChild(img);
 const set=i=>{const k=ASTROS[i][0]==='venusS'?'venus':ASTROS[i][0],p=PH[phById[k]];if(!p)return;
  img.src=src(k);img.alt=p.t+'. '+p.d;if(dica){dica.textContent='Foto: '+p.c;dica.classList.add('gcred')}
  pick.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))};
 botoesCapa(pick);
 pick.addEventListener('click',e=>{const b=e.target.closest('button');if(b)set(+b.dataset.i)});
 set(5)};

// ---------- naves: dados e painel (com e sem 3D) ----------
const crInfo=i=>{const c=CF[i];$('craftInfo').innerHTML=`<h3>${c.n}</h3><p class="dist">${c.dist}</p><p class="b">${c.b}</p><p class="a">${c.a}</p>`;document.querySelectorAll('#craftPick .chip').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))};
// sem WebGL (ou sem o carregador de modelos): foto oficial da nave com legenda e crédito; mesmos botões e textos
const craftFotos=(i0=0)=>{const el=$('craft'),pick=$('craftPick');if(!el||!pick)return;
 el.classList.add('no3d','foto');el.removeAttribute('role');el.removeAttribute('aria-label');
 const msg=$('craftMsg');if(msg){msg.textContent='';msg.hidden=true}
 const fig=document.createElement('figure'),img=document.createElement('img'),cap=document.createElement('figcaption'),cred=$('craftCred');
 fig.className='cfoto';img.decoding='async';img.loading='lazy';fig.append(img,cap);el.prepend(fig);
 const ver=i=>{crInfo(i);const k=CF[i].f,p=PH[phById[k]];if(!p)return;
  img.src=src(k);img.alt=p.t;img.style.aspectRatio=p.ar;cap.textContent=p.d;if(cred)cred.textContent='Foto: '+p.c};
 pick.innerHTML=CF.map((c,i)=>`<button class="chip" data-i="${i}">${c.n}</button>`).join('');
 pick.addEventListener('click',e=>{const b=e.target.closest('.chip');if(b)ver(+b.dataset.i)});
 ver(i0)};

// =================== 3D ===================
// sem Three.js ou sem WebGL: as seções 3D mostram a alternativa estática
const glOK=(()=>{try{const c=document.createElement('canvas');return!!(window.WebGLRenderingContext&&(c.getContext('webgl2')||c.getContext('webgl')))}catch(e){return false}})();
if(!window.THREE||!THREE.OrbitControls||!glOK){document.querySelectorAll('.stage3d').forEach(s=>s.classList.add('no3d'));capaSemGL();craftFotos();return}
const T=THREE;
const loader=new T.TextureLoader();
// texturas: cada uma só é baixada quando uma cena pede (TX e TXm são preguiçosos). t.userData.ok = a imagem chegou;
// quando(lista, f) roda f quando todas chegarem (ou falharem: a cena segue, como antes)
const texA=(u,srgb=true)=>{let t;const ok=()=>{t.userData.ok=true;const f=t.userData.cb||[];t.userData.cb=null;f.forEach(g=>g())};
 t=loader.load(u,ok,undefined,ok);if(srgb)t.encoding=T.sRGBEncoding;t.anisotropy=4;return t};const tex=(n,srgb)=>texA('img/'+n,srgb);
const quando=(ts,f)=>{const falta=ts.filter(t=>t&&!t.userData.ok);if(!falta.length){f();return}let n=falta.length;falta.forEach(t=>(t.userData.cb=t.userData.cb||[]).push(()=>{if(--n===0)f()}))};
const preguica=(o,k,fn)=>{let v=null;Object.defineProperty(o,k,{get:()=>v||(v=fn()),set:x=>{v=x},enumerable:true})};
const TX={},TXm={};TX.venusS=null;
['sun','mercury','venus','earth','moon','mars','jupiter','saturn','uranus','neptune'].forEach(k=>{preguica(TX,k,()=>tex('t_'+k+'.jpg'));preguica(TXm,k,()=>tex('m/t_'+k+'.jpg'))});
preguica(TX,'ring',()=>tex('t_ring.png'));preguica(TX,'earthNight',()=>tex('t_earth_night.jpg'));preguica(TX,'clouds',()=>tex('t_earth_clouds.jpg',false));preguica(TX,'sky',()=>tex('t_sky.jpg'));
// versões 1024×512 (img/m/): usadas na cena do Sistema Solar, onde os planetas aparecem pequenos (4× menos memória de vídeo)
preguica(TXm,'earthNight',()=>tex('m/t_earth_night.jpg'));preguica(TXm,'clouds',()=>tex('m/t_earth_clouds.jpg',false));
const earthMat=(sun,day=TX.earth,night=TX.earthNight)=>new T.ShaderMaterial({uniforms:{day:{value:day},night:{value:night},sunPos:{value:sun}},
 vertexShader:'varying vec2 vUv;varying vec3 vN;varying vec3 vP;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:'uniform sampler2D day;uniform sampler2D night;uniform vec3 sunPos;varying vec2 vUv;varying vec3 vN;varying vec3 vP;void main(){vec3 L=normalize(sunPos-vP);float d=dot(normalize(vN),L);vec3 dc=texture2D(day,vUv).rgb;vec3 nc=texture2D(night,vUv).rgb;vec3 c=dc*(max(d,0.)*1.3+.035)+nc*vec3(1.,.82,.55)*smoothstep(.12,-.22,d)*1.6;gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}'});
const cloudMesh=(r,a=TX.clouds)=>new T.Mesh(new T.SphereGeometry(r*1.012,72,48),new T.MeshStandardMaterial({color:0xffffff,alphaMap:a,transparent:true,depthWrite:false,roughness:1,metalness:0,opacity:.95}));
const glowTex=(c1,c2)=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');const r=g.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,c1);r.addColorStop(.25,c2);r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,256,256);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t};
const dotTex=glowTex('rgba(255,255,255,1)','rgba(255,255,255,.5)');
const atmo=(color,pow=3)=>new T.ShaderMaterial({uniforms:{c:{value:new T.Color(color)},p:{value:pow}},vertexShader:'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;uniform float p;varying vec3 vN;void main(){float i=pow(clamp(.72-dot(vN,vec3(0.,0.,1.)),0.,1.),p);gl_FragColor=vec4(c,1.)*i;}',side:T.BackSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
// aparelho fraco (até 4 GB de memória ou até 4 núcleos, quando o navegador informa): resolução das cenas já começa limitada
const FRACO=(navigator.deviceMemory>0&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency>0&&navigator.hardwareConcurrency<=4);
// resolução adaptativa: se a cena visível passar de ~22 ms por quadro (abaixo de ~45 quadros/s) em média durante 1 s,
// a resolução cai 20%, até um piso. Só desce (sem oscilar); ignora o primeiro segundo depois de a cena aparecer
// (compilação de shaders e envio de texturas) e recomeça a contagem se a cena ficou parada (fora da tela, aba oculta).
const adapta=(r,rs,piso=Math.max(.75,r.getPixelRatio()*.5))=>{let ant=0,ini=0,n=0,soma=0;
 return()=>{const t=performance.now(),d=t-ant;ant=t;if(d>1000){ini=t;n=0;soma=0;return}if(t-ini<1000)return;n++;soma+=d;
  if(soma<1000)return;const media=soma/n;n=0;soma=0;const pr=r.getPixelRatio();if(media>22&&pr>piso){r.setPixelRatio(Math.max(piso,pr*.8));rs()}}};
const mkRenderer=el=>{const r=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});r.setPixelRatio(Math.min(devicePixelRatio,FRACO?1.25:2));r.outputEncoding=T.sRGBEncoding;el.prepend(r.domElement);return r};
const starfield=(n,r0,r1,size)=>{const g=new T.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*3);
 for(let i=0;i<n;i++){const u=Math.random()*2-1,th=Math.random()*Math.PI*2,r=r0+Math.random()*(r1-r0),s=Math.sqrt(1-u*u);p[i*3]=r*s*Math.cos(th);p[i*3+1]=r*u;p[i*3+2]=r*s*Math.sin(th);const w=.7+Math.random()*.3,tint=Math.random();c[i*3]=w*(tint<.2?.8:1);c[i*3+1]=w*(tint<.2?.9:1);c[i*3+2]=w*(tint>.85?.8:1)}
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));
 return new T.Points(g,new T.PointsMaterial({size,map:dotTex,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,sizeAttenuation:true}))};
const ringMesh=(rIn,rOut)=>{const g=new T.RingGeometry(rIn,rOut,160,1);const pos=g.attributes.position,uv=g.attributes.uv,v=new T.Vector3();
 for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);uv.setXY(i,(v.length()-rIn)/(rOut-rIn),.5)}
 const m=new T.Mesh(g,new T.MeshStandardMaterial({map:TX.ring,transparent:true,side:T.DoubleSide,depthWrite:false,roughness:1,metalness:0}));m.rotation.x=-Math.PI/2;return m};
// visibilidade
// cena fora da tela: além de não desenhar, o buffer de desenho encolhe para 1×1 (devolve a memória de vídeo do quadro);
// ao voltar (100 px antes de aparecer), o rs() da própria cena restaura o tamanho. Texturas e modelos ficam: voltar é instantâneo.
const visible=new Map(),telas=new Map();const dormir=(el,r,rs)=>telas.set(el,{r,rs});
const io=new IntersectionObserver(es=>es.forEach(e=>{visible.set(e.target,e.isIntersecting);const t=telas.get(e.target);if(t){if(e.isIntersecting)t.rs();else t.r.setSize(1,1,false)}}),{rootMargin:'100px'});
const sizeTo=(r,cam,el)=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};
// teclado nas cenas 3D (WCAG 2.1.1): o quadro recebe foco pelo Tab; setas giram, + e − aproximam e afastam, Home volta
// à vista inicial. O nome e as instruções são lidos pelo leitor de tela; o que a cena mostra também está nos botões e textos
// ao lado (listas de astros, painéis), que são a alternativa completa sem 3D.
const teclas3D=(alvo,nome,f,dica)=>{alvo.tabIndex=0;alvo.setAttribute('role','application');alvo.setAttribute('aria-label',nome);
 const d=document.createElement('span');d.className='sr';d.id=(alvo.id||alvo.parentNode.id)+'Teclas';
 d.textContent=dica||('Use as setas para girar'+(f.zoom?', as teclas + e − para aproximar ou afastar':'')+(f.inicio?' e Home para voltar à vista inicial':'')+'.');
 (alvo.tagName==='CANVAS'?alvo.parentNode:alvo).appendChild(d);alvo.setAttribute('aria-describedby',d.id);
 alvo.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;const k=e.key;
  if(k==='ArrowLeft')f.girar(-1,0);else if(k==='ArrowRight')f.girar(1,0);else if(k==='ArrowUp')f.girar(0,-1);else if(k==='ArrowDown')f.girar(0,1);
  else if(f.zoom&&(k==='+'||k==='='||k==='PageUp'))f.zoom(1);else if(f.zoom&&(k==='-'||k==='_'||k==='PageDown'))f.zoom(-1);
  else if(f.inicio&&k==='Home')f.inicio();else return;e.preventDefault()})};
// giro por teclado em cenas com OrbitControls: mesmo sentido de arrastar (direita = o objeto gira para a direita)
const giraOrbita=(cam,ctl)=>(dx,dy)=>{const o=cam.position.clone().sub(ctl.target),s=new T.Spherical().setFromVector3(o);
 s.theta-=dx*.26;s.phi=Math.max(Math.max(ctl.minPolarAngle,.05),Math.min(Math.min(ctl.maxPolarAngle,Math.PI-.05),s.phi-dy*.18));
 o.setFromSpherical(s);cam.position.copy(ctl.target).add(o);ctl.update()};

// ----- hero globe -----
// capa 3D: criada só depois de a página ser desenhada pela primeira vez. Com os scripts já no aparelho (cache) ou
// numa rede rápida, o navegador às vezes rodaria o JS antes do primeiro desenho, e a compilação dos shaders
// (até ~1 s em celular) atrasaria o aparecimento do texto da capa.
requestAnimationFrame(()=>setTimeout(()=>{const el=$('heroGlobe');io.observe(el);
 const r=mkRenderer(el),sc=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.1,100);cam.position.set(0,0,9.4);
 const ctl=new T.OrbitControls(cam,r.domElement);ctl.enableZoom=false;ctl.enablePan=false;ctl.enableDamping=true;ctl.autoRotate=!PAR;ctl.autoRotateSpeed=.8;ctl.rotateSpeed=.6;aoPausar.push(p=>ctl.autoRotate=!p);
 sc.add(new T.AmbientLight(0xffffff,.12));const dl=new T.DirectionalLight(0xffffff,1.35);dl.position.set(-5,2.5,4);sc.add(dl);
 const hold=new T.Group();sc.add(hold);
 const mesh=new T.Mesh(new T.SphereGeometry(2,96,64),new T.MeshStandardMaterial({roughness:1,metalness:0}));hold.add(mesh);
 const glow=new T.Mesh(new T.SphereGeometry(2.25,64,48),atmo('#a6d8ff',3.2));hold.add(glow);
 // só o astro escolhido é baixado; Terra (3 texturas), nuvens de Vênus e anel de Saturno são criados quando pedidos
 let ring=null,earthM=null,clouds=null,vc=null;hold.visible=false;
 const opts=ASTROS;
 const precisa=k=>k==='earth'?[TX.earth,TX.earthNight,TX.clouds]:k==='venusS'?[TX.venusS||(TX.venusS=texA('assets/celestia_2k_venus_surface.jpg')),TX.venus]:k==='saturn'?[TX.saturn,TX.ring]:[TX[k]];
 const aplicar=i=>{const o=opts[i];
  if(o[0]==='earth'&&!earthM){earthM=new T.Mesh(new T.SphereGeometry(2,96,64),earthMat(dl.position.clone().multiplyScalar(100)));earthM.visible=false;hold.add(earthM);clouds=cloudMesh(2);earthM.add(clouds)}
  if(o[0]==='venusS'&&!vc){vc=new T.Mesh(new T.SphereGeometry(2.03,72,48),new T.MeshStandardMaterial({map:TX.venus,transparent:true,opacity:.38,depthWrite:false,roughness:1,metalness:0}));vc.visible=false;hold.add(vc)}
  if(o[0]==='saturn'&&!ring){ring=ringMesh(2*1.24,2*2.27);ring.visible=false;hold.add(ring)}
  mesh.material.map=TX[o[0]];mesh.material.needsUpdate=true;if(vc)vc.visible=o[0]==='venusS';
  mesh.material.emissive=new T.Color(o[0]==='sun'?0xffffff:0x000000);mesh.material.emissiveMap=o[0]==='sun'?TX.sun:null;mesh.material.emissiveIntensity=o[0]==='sun'?1:0;
  glow.material.uniforms.c.value.set(o[2]);if(ring)ring.visible=o[0]==='saturn';if(earthM){earthM.visible=o[0]==='earth';earthM.rotation.y=mesh.rotation.y}mesh.visible=!(earthM&&earthM.visible);hold.rotation.z=-o[3]*Math.PI/180;hold.rotation.x=o[0]==='saturn'?.42:0;const s=o[0]==='saturn'?.5:1;hold.scale.setScalar(s);base=s;
  if(!hold.visible){hold.visible=true;if(!RM)hold.scale.setScalar(s*.86)}};// primeira aparição: cresce suavemente até o tamanho certo
 // o botão fica marcado na hora; o astro só troca quando as texturas chegaram (nada de esfera preta no meio)
 let pedido=-1;const set=i=>{pedido=i;document.querySelectorAll('#gpick button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));quando(precisa(opts[i][0]),()=>{if(pedido===i)aplicar(i)})};
 let base=1,hov=0;
 botoesCapa($('gpick'));
 teclas3D(r.domElement,'Planeta em 3D. Escolha o astro nos botões abaixo',{girar:giraOrbita(cam,ctl)});
 $('gpick').addEventListener('click',e=>{const b=e.target.closest('button');if(b)set(+b.dataset.i)});
 // passar o mouse ou o foco num botão já começa a baixar aquele astro (ganha alguns décimos de segundo)
 const antecipa=e=>{const b=e.target.closest&&e.target.closest('button');if(b)precisa(opts[+b.dataset.i][0])};$('gpick').addEventListener('pointerover',antecipa);$('gpick').addEventListener('focusin',antecipa);
 set(5);
 const ray=new T.Raycaster(),m=new T.Vector2();
 r.domElement.addEventListener('pointermove',e=>{const b=r.domElement.getBoundingClientRect();m.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(m,cam);hov=ray.intersectObject(earthM&&earthM.visible?earthM:mesh).length?1:0});
 r.domElement.addEventListener('pointerleave',()=>hov=0);
 const rs=()=>sizeTo(r,cam,el);dormir(el,r,rs);addEventListener('resize',rs);rs();
 const ad=adapta(r,rs);
 const loop=()=>{requestAnimationFrame(loop);if(visible.get(el)===false||document.hidden)return;ad();
  const t=base*(hov?1.08:1);const s=hold.scale.x+(t-hold.scale.x)*.08;hold.scale.setScalar(s);mesh.rotation.y+=PAR?0:.0015;if(earthM){earthM.rotation.y+=PAR?0:.0015;clouds.rotation.y+=PAR?0:.0004}if(vc)vc.rotation.y-=PAR?0:.0008;ctl.update();r.render(sc,cam)};loop();
},0));

// ----- viagem 3D -----
// Uma única cena: a câmera percorre um caminho com uma parada por objeto; a rolagem controla a posição.
const iniciarViagem=()=>{const el=$('vj3d'),sec=$('viagem');io.observe(el);
 const semCena=()=>{VJS.gl=false;sec.classList.remove('gl');VJS.refresh&&VJS.refresh()};
 let r;try{r=mkRenderer(el)}catch(e){semCena();return}if(!r.getContext()){semCena();return}
 r.setPixelRatio(Math.min(devicePixelRatio,innerWidth<860?1.25:1.5,FRACO?1:2));
 const sc=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.1,4000);
 sc.add(new T.AmbientLight(0xffffff,.1));const dl=new T.DirectionalLight(0xffffff,1.5);dl.position.set(-1,.45,.55);sc.add(dl);
 const N=VJ.length,GAP=70,objs=[];
 // posição de cada parada num caminho suave
 const P=VJ.map((v,i)=>new T.Vector3(Math.sin(i*1.9)*34,Math.cos(i*1.4)*14,-i*GAP-(i>=10?(i-9)*260:0)));
 // estrelas ao longo de todo o caminho: dão a sensação de deslocamento
 {const zmax=-P[N-1].z+400,cnt=innerWidth<860?2600:4200,g=new T.BufferGeometry(),pa=new Float32Array(cnt*3),ca=new Float32Array(cnt*3);
  for(let i=0;i<cnt;i++){pa[i*3]=(Math.random()*2-1)*260;pa[i*3+1]=(Math.random()*2-1)*170;pa[i*3+2]=80-Math.random()*zmax;const w=.55+Math.random()*.45,c=Math.random();ca[i*3]=w*(c<.15?.8:1);ca[i*3+1]=w*(c<.15?.9:1);ca[i*3+2]=w*(c>.88?.78:1)}
  g.setAttribute('position',new T.BufferAttribute(pa,3));g.setAttribute('color',new T.BufferAttribute(ca,3));
  const m=new T.PointsMaterial({size:1.1,map:dotTex,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <fog_vertex>','gl_PointSize=clamp(gl_PointSize,1.0,4.0);\n#include <fog_vertex>')};sc.add(new T.Points(g,m))}
 const tilt={earth:23.4,moon:6.7,sun:7.25,mercury:.03,venus:3,mars:25.2,jupiter:3.1,saturn:26.7,uranus:97.8,neptune:28.3};
 const rad={earth:3,moon:1.6,sun:7,mercury:1.4,venus:2.8,mars:2,jupiter:5.5,saturn:4.6,uranus:3.6,neptune:3.5};
 const galaxyPts=(R,n)=>{const g=new T.BufferGeometry(),pa=new Float32Array(n*3),ca=new Float32Array(n*3),gs=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
  const warm=[1,.82,.55],blue=[.62,.78,1],white=[.92,.95,1],pink=[1,.55,.7],b=Math.tan(13*Math.PI/180);
  for(let i=0;i<n;i++){let x,y,z,c;const q=i/n;
   if(q<.18){const rr=Math.abs(gs())*R*.07;const a=Math.random()*6.283;x=Math.cos(a)*rr*1.6;z=Math.sin(a)*rr;y=gs()*R*.02;c=warm}
   else if(q<.78){const arm=i%4,rr=R*.1+Math.pow(Math.random(),.8)*R*.88,th=Math.log(rr/(R*.1))/b+arm*Math.PI/2,sp=R*.025+rr*.05;x=Math.cos(th)*rr+gs()*sp;z=Math.sin(th)*rr+gs()*sp;y=gs()*R*.008;c=Math.random()<.06?pink:Math.random()<.5?blue:white}
   else{const rr=-Math.log(Math.random())*R*.28,a=Math.random()*6.283;x=Math.cos(a)*rr;z=Math.sin(a)*rr;y=gs()*R*.01;c=white}
   pa[i*3]=x;pa[i*3+1]=y;pa[i*3+2]=z;ca[i*3]=c[0];ca[i*3+1]=c[1];ca[i*3+2]=c[2]}
  g.setAttribute('position',new T.BufferAttribute(pa,3));g.setAttribute('color',new T.BufferAttribute(ca,3));
  const m=new T.PointsMaterial({size:R*.022,map:dotTex,vertexColors:true,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending});
  m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <fog_vertex>','gl_PointSize=clamp(gl_PointSize,1.6,5.0);\n#include <fog_vertex>')};
  const o=new T.Group();o.add(new T.Points(g,m));const core=new T.Sprite(new T.SpriteMaterial({map:glowTex('rgba(255,235,200,.9)','rgba(255,180,110,.3)'),blending:T.AdditiveBlending,depthWrite:false,transparent:true}));core.scale.set(R*.55,R*.55,1);o.add(core);return o};
 // textura simples de galáxia distante (espiral ou elíptica), desenhada uma vez
 const galTex=(spiral,hue)=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,`hsla(${hue},90%,92%,1)`);g.addColorStop(.18,`hsla(${hue},70%,75%,.55)`);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);
  if(spiral){x.globalCompositeOperation='lighter';for(let a=0;a<2;a++)for(let k=0;k<160;k++){const t=k/160*4.2,rr=6+t*12,th=t+a*Math.PI;x.fillStyle=`hsla(${hue+30},80%,80%,${.16*(1-k/160)})`;x.beginPath();x.arc(64+Math.cos(th)*rr,64+Math.sin(th)*rr,3.2-t*.4,0,7);x.fill()}}
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t};
 // no celular a Terra ocupa ~375 px renderizados: as texturas 1024×512 (512 px no hemisfério visível) bastam,
 // sem perda perceptível, e chegam 3–4× mais rápido; no computador, 2048×1024
 const TV=innerWidth<860?TXm:TX;
 // cada parada (geometria e texturas) só é montada quando a câmera se aproxima dela: a viagem abre rápido e baixa aos poucos
 VJ.forEach((v,i)=>{const hold=new T.Group();hold.position.copy(P[i]);hold.visible=false;sc.add(hold);
  const R0=v.o==='galaxy'?46:v.o==='galaxies'?60:(rad[v.o]||3),ext=v.o==='saturn'?R0*2.27:R0;
  const ob={hold,spin:null,R:R0,ext,o:v.o,tex:[],ok:false,montado:false,surge:0};
  ob.montar=()=>{if(ob.montado)return;ob.montado=true;let R=R0,spin=null;const usa=t=>{ob.tex.push(t);return t};
  if(v.o==='galaxy'){const gx=galaxyPts(R,innerWidth<860?9000:16000);gx.rotation.x=.95;gx.rotation.z=.3;hold.add(gx);spin=gx}
  else if(v.o==='galaxies'){const tx=[galTex(1,32),galTex(1,210),galTex(0,40),galTex(1,330)];
   for(let k=0;k<70;k++){const sp=new T.Sprite(new T.SpriteMaterial({map:tx[k%4],blending:T.AdditiveBlending,depthWrite:false,transparent:true,rotation:Math.random()*6.28,opacity:.6+Math.random()*.4}));
    const sz=2+Math.pow(Math.random(),3)*16;sp.scale.set(sz,sz*(.35+Math.random()*.65),1);sp.position.set((Math.random()*2-1)*R*1.5,(Math.random()*2-1)*R*.9,(Math.random()*2-1)*R);hold.add(sp)}}
  else{const tg=new T.Group();tg.rotation.z=-(tilt[v.o]||0)*Math.PI/180;hold.add(tg);let mesh;
   if(v.o==='sun'){mesh=new T.Mesh(new T.SphereGeometry(R,64,48),new T.MeshBasicMaterial({map:usa(TV.sun)}));const sg=new T.Sprite(new T.SpriteMaterial({map:glowTex('rgba(255,210,120,.9)','rgba(255,140,40,.35)'),blending:T.AdditiveBlending,depthWrite:false,transparent:true}));sg.scale.set(R*4.6,R*4.6,1);hold.add(sg)}
   else if(v.o==='earth'){mesh=new T.Mesh(new T.SphereGeometry(R,72,48),earthMat(dl.position.clone().multiplyScalar(1e4),usa(TV.earth),usa(TV.earthNight)));mesh.add(cloudMesh(R,usa(TV.clouds)))}
   else mesh=new T.Mesh(new T.SphereGeometry(R,64,40),new T.MeshStandardMaterial({map:usa(TV[v.o]),roughness:1,metalness:0}));
   tg.add(mesh);spin=mesh;
   if(v.o==='saturn'){usa(TX.ring);tg.add(ringMesh(R*1.24,R*2.27));hold.rotation.x=.38}
   if({earth:1,venus:1,uranus:1,neptune:1}[v.o])tg.add(new T.Mesh(new T.SphereGeometry(R*1.1,40,28),atmo({earth:'#7fc4ff',venus:'#ffe2a8',uranus:'#a8f0f5',neptune:'#6f9bff'}[v.o],3)))}
  ob.spin=spin;quando(ob.tex,()=>{ob.ok=true})};
  objs.push(ob)});
 objs[0].montar();
 // enquadramento: o objeto fica à direita do texto (paisagem) ou acima dele (retrato)
 const fr=(i,out)=>{const o=objs[i],asp=cam.aspect,tn=Math.tan(cam.fov*Math.PI/360),land=asp>=1;
  let d=land?Math.max(o.ext/(.3*tn*asp),o.ext/(.56*tn)):Math.max(o.ext/(.8*tn*asp),o.ext/(.36*tn));if(o.o==='galaxy'||o.o==='galaxies')d*=.62;d*=out;
  const tgt=o.hold.position.clone();if(land)tgt.x-=.36*d*tn*asp;else tgt.y-=.44*d*tn;
  const pos=tgt.clone().add(new T.Vector3(0,d*.12,d));return{pos,tgt}};
 const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,tmpA=new T.Vector3(),tmpB=new T.Vector3();
 const rs=()=>sizeTo(r,cam,el);dormir(el,r,rs);addEventListener('resize',rs);new ResizeObserver(rs).observe(el);rs();
 VJS.gl=true;sec.classList.add('gl');VJS.refresh&&VJS.refresh();
 const clock=new T.Clock();let sp=VJS.p;
 const ad=adapta(r,rs);
 const loop=()=>{requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05);if(visible.get(el)===false||document.hidden)return;ad();
  sp+=(VJS.p-sp)*(RM?1:Math.min(1,dt*6));// suaviza a rolagem
  const x=Math.min(N-.0001,sp*N),i=Math.floor(x),t=x-i;
  // segura na parada até 55% do trecho (com leve aproximação, ou afastamento nas galáxias) e então viaja até a próxima
  const isG=o=>o==='galaxy'||o==='galaxies',hold=.55;
  const outA=isG(objs[i].o)?1+.35*Math.min(1,t/hold):1-.06*Math.min(1,t/hold);
  const a=fr(i,outA);
  if(t<hold||i===N-1||RM){cam.position.copy(a.pos);tmpA.copy(a.tgt)}
  else{const k=ease((t-hold)/(1-hold)),b=fr(i+1,isG(objs[i+1].o)?1:1);cam.position.lerpVectors(a.pos,b.pos,k);cam.position.y+=Math.sin(k*Math.PI)*6;tmpA.lerpVectors(a.tgt,b.tgt,k)}
  cam.lookAt(tmpA);
  // galáxia e aglomerado de galáxias só aparecem perto das suas paradas (não ficam no fundo dos planetas)
  // só o objeto atual e, durante o voo, o próximo (o anterior some logo no começo do trecho): mantém o texto legível
  objs.forEach((o,j)=>{if(j===i||(j>=i-1&&j<=i+2&&objs[j-1]&&objs[j-1].ok))o.montar();// a atual na hora; as vizinhas uma de cada vez, quando a anterior ficou pronta (a rede vai primeiro para o que se vê)
   o.hold.visible=o.ok&&(j===i||(j===i+1&&t>hold-.12)||(j===i-1&&t<.12));
   if(o.hold.visible&&o.surge<1){o.surge=RM?1:Math.min(1,o.surge+dt*2.5);o.hold.scale.setScalar(.86+.14*ease(o.surge))}// surge suavemente quando a textura chega
   if(!o.hold.visible||!o.spin)return;if(o.o==='galaxy')o.spin.rotation.y+=PAR?0:dt*.03;else if(o.o!=='galaxies')o.spin.rotation.y+=PAR?0:dt*.12});
  r.render(sc,cam)};loop();
};
// a viagem fica logo abaixo da capa: é montada no primeiro movimento da página (ou quando aparece), não na abertura
// sinais de intenção (roda do mouse, toque, tecla) chegam antes da rolagem e dão alguns décimos de vantagem;
// a seção só conta como visível quando entra 15% na tela (encostar na borda, como no desktop, não basta)
{let feito=false;const ev=['scroll','wheel','touchstart','keydown'],vai=()=>{if(feito)return;feito=true;ev.forEach(n=>removeEventListener(n,vai));iniciarViagem()};
 VJS.gl=true;$('viagem').classList.add('gl');VJS.refresh&&VJS.refresh();
 ev.forEach(n=>addEventListener(n,vai,{passive:true}));perto($('viagem'),vai,'-15% 0px')}

// ----- sistema solar -----
perto($('solar'),()=>{const el=$('solar');io.observe(el);
 const r=mkRenderer(el),sc=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.05,2000);cam.position.set(0,55,95);
 const ctl=new T.OrbitControls(cam,r.domElement);ctl.enableZoom=false;ctl.enablePan=false;ctl.enableDamping=true;ctl.rotateSpeed=.5;ctl.maxPolarAngle=Math.PI*.49;ctl.minPolarAngle=.15;
 const sky=new T.Mesh(new T.SphereGeometry(900,64,32),new T.MeshBasicMaterial({map:TX.sky,side:T.BackSide,color:0xffffff,depthWrite:false}));sky.rotation.z=.5;sc.add(sky);
 sc.add(starfield(900,300,700,2));
 sc.add(new T.AmbientLight(0xffffff,.16));const pl=new T.PointLight(0xfff2e0,2.1,0);sc.add(pl);
 // sol
 const sun=new T.Group();sc.add(sun);
 const sunM=new T.Mesh(new T.SphereGeometry(5,64,48),new T.MeshBasicMaterial({map:TXm.sun}));sun.add(sunM);
 const sg=new T.Sprite(new T.SpriteMaterial({map:glowTex('rgba(255,210,120,.9)','rgba(255,140,40,.35)'),blending:T.AdditiveBlending,depthWrite:false,transparent:true}));sg.scale.set(26,26,1);sun.add(sg);
 const hitMat=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
 const objs=[];const hits=[];
 objs[0]={hold:sun,mesh:sunM,r:5};const sh=new T.Mesh(new T.SphereGeometry(5.4,16,12),hitMat);sh.userData.i=0;sun.add(sh);hits.push(sh);
 B.forEach((b,i)=>{if(i===0)return;
  const pivot=new T.Object3D();pivot.rotation.y=Math.random()*Math.PI*2;
  const parent=b.parent?objs[bIdx[b.parent]].hold:sc;parent.add(pivot);
  const hold=new T.Group();hold.position.x=b.o;pivot.add(hold);
  const tiltG=new T.Group();tiltG.rotation.z=-b.tilt*Math.PI/180;hold.add(tiltG);
  const mesh=new T.Mesh(new T.SphereGeometry(b.r,48,32),b.id==='earth'?earthMat(new T.Vector3(0,0,0),TXm.earth,TXm.earthNight):new T.MeshStandardMaterial({map:TXm[b.id],roughness:1,metalness:0}));tiltG.add(mesh);
  if(b.id==='earth')mesh.add(cloudMesh(b.r,TXm.clouds));
  if(b.ring)tiltG.add(ringMesh(b.r*1.24,b.r*2.27));
  if(['earth','neptune','uranus','venus'].includes(b.id))tiltG.add(new T.Mesh(new T.SphereGeometry(b.r*1.12,32,24),atmo({earth:'#7fc4ff',neptune:'#6f9bff',uranus:'#a8f0f5',venus:'#ffe2a8'}[b.id],3)));
  const h=new T.Mesh(new T.SphereGeometry(Math.max(b.r*1.5,1.3),16,12),hitMat);h.userData.i=i;hold.add(h);hits.push(h);
  if(!b.parent){const pts=[];for(let k=0;k<=256;k++){const a=k/256*Math.PI*2;pts.push(new T.Vector3(Math.cos(a)*b.o,0,Math.sin(a)*b.o))}
   const ln=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.1}));ln.userData.i=i;sc.add(ln);objs[i]={line:ln}}
  objs[i]=Object.assign(objs[i]||{},{pivot,hold,mesh,r:b.r,w:.9/Math.pow(b.p,.6)});
 });
 // labels
 const labs=$('solarLabels');labs.insertAdjacentHTML('beforeend',B.map((b,i)=>`<span class="lab" data-i="${i}">${b.n}</span>`).join(''));
 const labEls=[...labs.querySelectorAll('.lab')];
 // interacao
 const ray=new T.Raycaster(),mv=new T.Vector2();let hov=-1,down=null;
 const pick=e=>{const b=r.domElement.getBoundingClientRect();mv.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(mv,cam);const x=ray.intersectObjects(hits,false);return x.length?x[0].object.userData.i:-1};
 r.domElement.addEventListener('pointermove',e=>{hov=pick(e);r.domElement.style.cursor=hov>=0?'pointer':'grab'});
 r.domElement.addEventListener('pointerleave',()=>hov=-1);
 r.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
 r.domElement.addEventListener('pointerup',e=>{if(!down)return;const d=Math.hypot(e.clientX-down[0],e.clientY-down[1]);down=null;if(d<6){const i=pick(e);if(i>=0)select(i)}});
 // camera
 let follow=-1,goalDist=112,homeDist=112;const goal=new T.Vector3(),tmp=new T.Vector3(),prev=new T.Vector3();
 // enquadramento adaptativo: menor distância em que a órbita mais externa (com folga para o rótulo) cabe no quadro, vista da direção inicial
 const outer=Math.max(...B.filter(b=>!b.parent&&b.o).map(b=>b.o))+3,homeDir=new T.Vector3(0,55,95).normalize();
 const fitDist=()=>{const c=cam.clone(),v=new T.Vector3();for(let d=40;d<600;d*=1.03){c.position.copy(homeDir).multiplyScalar(d);c.lookAt(0,0,0);c.updateMatrixWorld();let ok=true;
   for(let k=0;k<48&&ok;k++){const a=k/48*Math.PI*2;v.set(Math.cos(a)*outer,0,Math.sin(a)*outer).project(c);if(Math.abs(v.x)>.94||Math.abs(v.y)>.86)ok=false}
   if(ok)return d}return 600};
 onSelect=i=>{follow=i;goalDist=i===0?40:Math.max(B[i].r*7,5)};if(sel)onSelect(sel);// escolhido antes de a cena existir
 $('sHome').onclick=()=>{follow=-1;goalDist=homeDist};
 teclas3D(r.domElement,'Sistema Solar em 3D. Escolha o astro nos botões abaixo',{girar:giraOrbita(cam,ctl),zoom:d=>$(d>0?'sIn':'sOut').click(),inicio:()=>$('sHome').click()});
 $('sIn').onclick=()=>goalDist=Math.max(3,goalDist*.7);
 $('sOut').onclick=()=>goalDist=Math.min(homeDist*1.8,goalDist*1.4);
 let playing=!PAR,speed=1;
 const pIcon=()=>{$('sPlay').innerHTML=playing?'<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor"><rect x="3" y="2" width="3.5" height="12" rx="1"/><rect x="9.5" y="2" width="3.5" height="12" rx="1"/></svg>':'<svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor"><path d="M4 2.5v11l9-5.5z"/></svg>';$('sPlay').setAttribute('aria-label',playing?'Pausar as órbitas':'Mover as órbitas')};pIcon();
 $('sPlay').onclick=()=>{playing=!playing;pIcon()};aoPausar.push(p=>{playing=!p;pIcon()});
 $('sSpeed').addEventListener('input',e=>speed=+e.target.value);
 const rs=()=>{sizeTo(r,cam,el);const atHome=follow<0&&Math.abs(goalDist-homeDist)<1;homeDist=fitDist();if(atHome)goalDist=homeDist};dormir(el,r,rs);addEventListener('resize',rs);new ResizeObserver(rs).observe(el);rs();cam.position.copy(homeDir).multiplyScalar(homeDist);
 const clock=new T.Clock();
 const ad=adapta(r,rs);
 const loop=()=>{requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05);if(visible.get(el)===false||document.hidden)return;ad();
  const k=playing?dt*speed*.35:0;
  sunM.rotation.y+=PAR?0:dt*.03;
  B.forEach((b,i)=>{if(!i)return;const o=objs[i];o.pivot.rotation.y+=o.w*k;o.mesh.rotation.y+=PAR?0:dt*(playing?.4:.08);
   const t=(i===hov||i===sel&&follow===i?1.55:1)*(i===hov?1.1:1);const s=o.hold.scale.x+(t-o.hold.scale.x)*.12;o.hold.scale.setScalar(s);
   if(o.line)o.line.material.opacity+=(((i===hov||i===sel)?.45:.1)-o.line.material.opacity)*.1});
  {const t=hov===0?1.08:1;const s=sun.scale.x+(t-sun.scale.x)*.1;sun.scale.setScalar(s)}
  // follow
  prev.copy(ctl.target);
  if(follow>=0)objs[follow].hold.getWorldPosition(goal);else goal.set(0,0,0);
  ctl.target.lerp(goal,.1);cam.position.add(tmp.copy(ctl.target).sub(prev));
  tmp.copy(cam.position).sub(ctl.target);const L=tmp.length();tmp.setLength(L+(goalDist-L)*.06);cam.position.copy(ctl.target).add(tmp);
  ctl.update();r.render(sc,cam);
  // labels
  const w=el.clientWidth,h=el.clientHeight;
  B.forEach((b,i)=>{const o=objs[i];o.hold.getWorldPosition(tmp);tmp.y+=(o.r*o.hold.scale.x)+.4;tmp.project(cam);const le=labEls[i];
   if(tmp.z>1||Math.abs(tmp.x)>1.2||Math.abs(tmp.y)>1.2){le.style.opacity=0;return}
   const show=i===hov||i===sel||(b.id!=='moon'||goalDist<30);le.style.opacity=show?1:0;le.classList.toggle('on',i===hov||i===sel);
   le.style.transform=`translate(${(tmp.x*.5+.5)*w}px,${(-tmp.y*.5+.5)*h}px) translate(-50%,-100%)`})};
 loop();
});


// ----- buraco negro (lente gravitacional) -----
// a classe gl (formato do quadro da cena) entra já na abertura, para a página não pular quando a cena for montada
$('bhv').classList.add('gl');
perto($('bhv'),()=>{const el=$('bhv');let r;try{r=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance'})}catch(e){el.classList.remove('gl');return}
 if(!r.getContext()){el.classList.remove('gl');return}el.prepend(r.domElement);io.observe(el);
 let scale=Math.min(devicePixelRatio,FRACO?1:1.5)*.75;r.setPixelRatio(scale);
 const sc=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const U={res:{value:new T.Vector2(1,1)},time:{value:0},camPos:{value:new T.Vector3()},camRot:{value:new T.Matrix3()},fov:{value:.62}};
 const frag=`precision highp float;uniform vec2 res;uniform float time;uniform vec3 camPos;uniform mat3 camRot;uniform float fov;
#define RIN 2.6
#define ROUT 13.0
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
float den(float r){return smoothstep(RIN,RIN+.35,r)*(1.-smoothstep(ROUT-5.,ROUT,r));}
vec3 stars(vec3 d){vec3 c=vec3(0.);vec2 uv=vec2(atan(d.z,d.x),asin(clamp(d.y,-1.,1.)));
 for(int l=0;l<2;l++){float s=l==0?90.:210.;vec2 g=uv*s/3.14159;vec2 id=floor(g);vec2 f=fract(g)-.5;float h=hash(id+float(l)*17.3);
  if(h>.982){vec2 o=vec2(hash(id+3.1),hash(id+7.7))-.5;float dd=length(f-o*.6);c+=mix(vec3(.75,.82,1.),vec3(1.,.9,.8),hash(id+1.3))*(1.-smoothstep(0.,.16,dd))*(h-.982)*55.;}}
 return c;}
vec4 disk(vec3 p,vec3 dir){float r=length(p.xz);float t=clamp((r-RIN)/(ROUT-RIN),0.,1.);
 float a=time*1.8/pow(r,1.5);mat2 R=mat2(cos(a),-sin(a),sin(a),cos(a));vec2 q=R*p.xz;
 float n=.6*fbm(vec2(r*7.5,.5))+.4*fbm(q*1.3+vec2(r*1.7));
 vec3 hot=vec3(1.,.97,.93),mid=vec3(1.,.6,.27),cool=vec3(.7,.22,.07);
 vec3 c=mix(hot,mid,smoothstep(0.,.3,t));c=mix(c,cool,smoothstep(.3,1.,t));
 float I=pow(1.-t,1.7)*3.4+.18;vec3 v=normalize(vec3(-p.z,0.,p.x));float dop=1.+.28*dot(v,-dir);I*=dop*dop;
 float b=.35+1.1*n;float al=den(r)*clamp(.25+.75*n,0.,1.)*.9;return vec4(c*I*b,al);}
void main(){vec2 uv=(gl_FragCoord.xy-.5*res)/res.y;vec3 dir=normalize(camRot*vec3(uv*2.*tan(fov*.5),-1.));vec3 pos=camPos;
 vec3 col=vec3(0.);float tr=1.;vec3 cr=cross(pos,dir);float h2=dot(cr,cr);vec3 haze=vec3(0.);bool hole=false;
 for(int i=0;i<320;i++){float r=length(pos);float dt=clamp(.07*r,.025,1.2);
  vec3 acc=-1.5*h2*pos/pow(r,5.);vec3 np=pos+dir*dt;dir+=acc*dt;
  if(pos.y*np.y<0.){float f=pos.y/(pos.y-np.y);vec3 cp=mix(pos,np,f);float rr=length(cp.xz);if(rr>RIN-.2&&rr<ROUT){vec4 d=disk(cp,normalize(dir));col+=tr*d.rgb*d.a;tr*=1.-d.a;}}
  float rr2=length(np.xz);float t2=clamp((rr2-RIN)/(ROUT-RIN),0.,1.);haze+=tr*exp(-abs(np.y)*2.2)*den(rr2)*pow(1.-t2,2.)*dt*vec3(1.,.72,.45)*.045;
  pos=np;r=length(pos);if(r<1.){hole=true;break;}if(r>45.&&dot(pos,dir)>0.)break;if(tr<.02)break;}
 if(!hole)col+=tr*stars(normalize(dir));col+=haze;
 float g=length(uv);col+=vec3(.55,.6,.7)*.035*exp(-g*2.2);
 col=1.-exp(-col*1.35);col=pow(col,vec3(1./2.2));gl_FragColor=vec4(col,1.);}`;
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:frag,depthTest:false,depthWrite:false}));sc.add(quad);
 let az=.35,elv=Math.asin(+$('tilt').value),dist=27,drag=null;
 const tilt=$('tilt');tilt.addEventListener('input',()=>elv=Math.asin(+tilt.value));
 el.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId)});
 el.addEventListener('pointermove',e=>{if(!drag)return;az-=(e.clientX-drag[0])*.006;elv=Math.min(1.45,Math.max(.03,elv+(e.clientY-drag[1])*.004));drag=[e.clientX,e.clientY];tilt.value=Math.sin(elv).toFixed(2)});
 el.addEventListener('pointerup',()=>drag=null);el.addEventListener('pointercancel',()=>drag=null);
 teclas3D(el,el.getAttribute('aria-label'),{girar:(dx,dy)=>{az-=dx*.2;elv=Math.min(1.45,Math.max(.03,elv+dy*.1));tilt.value=Math.sin(elv).toFixed(2)}},'Use as setas para girar em volta e para mudar a inclinação do disco.');
 const f=new T.Vector3(),rt=new T.Vector3(),up=new T.Vector3(),Y=new T.Vector3(0,1,0);
 const rs=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;r.setSize(w,h,false);r.getDrawingBufferSize(U.res.value)};dormir(el,r,rs);addEventListener('resize',rs);new ResizeObserver(rs).observe(el);rs();
 const clock=new T.Clock();let acc=0,frames=0,t=0;
 const ad=adapta(r,rs,.35);
 const loop=()=>{if(dead)return;requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.1);if(visible.get(el)===false||document.hidden)return;ad();
  if(frames<40){acc+=dt;frames++;if(frames===40&&acc/40>.034&&scale>.4){scale*=.7;r.setPixelRatio(scale);rs()}}
  t+=PAR?0:dt;U.time.value=t;const c=U.camPos.value;c.set(Math.cos(elv)*Math.sin(az),Math.sin(elv),Math.cos(elv)*Math.cos(az)).multiplyScalar(dist);
  f.copy(c).negate().normalize();rt.crossVectors(f,Y).normalize();up.crossVectors(rt,f);
  U.camRot.value.set(rt.x,up.x,-f.x,rt.y,up.y,-f.y,rt.z,up.z,-f.z);r.render(sc,cam);
  if(!checked){checked=true;if((r.info.programs||[]).some(pg=>pg.diagnostics&&!pg.diagnostics.runnable)){el.classList.remove('gl');r.domElement.remove();dead=true}}};let checked=false,dead=false;loop();
});

// ----- naves -----
// naves: botões e textos aparecem na hora; a cena, os modelos e os carregadores (GLTF, Draco, iluminação, ~120 KB)
// só quando a seção se aproxima. Se os carregadores não vierem, mostra as fotos (como sem WebGL).
let naveEscolhida=0;
$('craftPick').innerHTML=CF.map((c,i)=>`<button class="chip" data-i="${i}">${c.n}</button>`).join('');crInfo(0);
$('craftPick').addEventListener('click',e=>{const b=e.target.closest('.chip');if(b){naveEscolhida=+b.dataset.i;crInfo(naveEscolhida)}});
const carregaScript=u=>new Promise((ok,erro)=>{const x=document.createElement('script');x.src=u;x.onload=ok;x.onerror=erro;document.head.appendChild(x)});
const iniciarNaves=()=>{const el=$('craft');if(!el)return;const msg=$('craftMsg');
  // abertura do Webb: cada peça gira ou desliza a partir da posição aberta, na ordem real da missão
  const rigWebb=(T,root)=>{
  root.updateMatrixWorld(true);
  const by={};root.traverse(o=>{const k=o.name.replace(/^James_Webb_Space_Telescope/,'');if(k&&!by[k])by[k]=o});
  const L=['poly_p2_l1','poly_p2_l1_bot','poly_p2_l2','poly_p2_l2_bot','poly_p2_l3','poly_p2_l4','poly_p2_l5'];
  const need=['slrpnl2','slrpnl3','slrpnl4','slrpnl5','hga','fwd_shield','aft_shield','aft_flap_assy','mirror_asm_tranZ','batwings','joint1','toparm1_rotY','toparm2_rotY','wing1','wing2','deprad_side1_1_rotX','deprad_side2_1_rotX'].concat(L);
  for(let s=1;s<3;s++)for(let k=2;k<6;k++)need.push('mboom'+s+'_boom'+k+'_trany');
  if(need.some(k=>!by[k]))return null;
  const P={};need.forEach(k=>{const o=by[k];P[k]={o,A:o.parent.matrixWorld.clone().invert(),B:o.matrixWorld.clone()};o.matrixAutoUpdate=false});
  const V=(x,y,z)=>new T.Vector3(x,y,z),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),D=Math.PI/180;
  const W=new T.Matrix4(),Q=new T.Matrix4();
  const id=()=>W.identity();
  const rot=(p,ax,a)=>{W.multiply(Q.makeTranslation(p.x,p.y,p.z)).multiply(Q.makeRotationAxis(ax,a)).multiply(Q.makeTranslation(-p.x,-p.y,-p.z))};
  const mov=(x,y,z)=>{W.premultiply(Q.makeTranslation(x,y,z))};
  const put=k=>{const it=P[k];it.o.matrix.copy(it.A).multiply(W).multiply(it.B);it.o.matrixWorldNeedsUpdate=true};
  const cl=x=>x<0?0:x>1?1:x,ez=t=>t<.5?2*t*t:1-Math.pow(2-2*t,2)/2;
  // passos em segundos, na ordem real da missão
  const S=[[1.4,'Dobrado, do jeito que saiu no foguete em 25/12/2021'],
   [2.2,'25/12: o painel solar se abre, meia hora depois do lançamento'],
   [1.3,'26/12: a antena principal se solta'],
   [3.2,'28/12: as paletes do escudo solar descem'],
   [1.8,'29/12: a torre se estende e afasta os espelhos do corpo da nave'],
   [1.4,'30/12: a aba traseira do escudo se abre'],
   [3.2,'31/12 e 1/1: os braços laterais puxam o escudo para os lados'],
   [2.6,'3 e 4/1: as cinco camadas do escudo são esticadas'],
   [2.6,'5/1: o tripé do espelho secundário se abre'],
   [1.4,'6/1: o radiador se abre'],
   [3.2,'7 e 8/1: as duas asas do espelho principal se abrem e travam'],
   [1.6,'Pronto: o Webb está aberto, como está no espaço hoje']];
  const tot=S.reduce((a,s)=>a+s[0],0),ST=[];let acc=0;S.forEach(s=>{ST.push([acc/tot,(acc+s[0])/tot]);acc+=s[0]});
  const pr=(t,i)=>cl((t-ST[i][0])/(ST[i][1]-ST[i][0]));
  // tripé: braço de cima com duas partes (joelho)
  const B=V(1.21,3.46,0),TP=V(1.20,10.20,0),S2=V(8.27,6.74,0),K0=V(4.48,8.57,0);
  const a1=K0.distanceTo(TP),a2=K0.distanceTo(S2),ang=v=>Math.atan2(v.y,v.x);
  const r0=ang(K0.clone().sub(TP)),q0=ang(K0.clone().sub(S2));
  const ik=ph=>{const s2=S2.clone().sub(B).applyAxisAngle(Z,ph).add(B),dv=s2.clone().sub(TP),d=Math.min(dv.length(),a1+a2-1e-6);
    const gm=Math.acos(Math.max(-1,Math.min(1,(a1*a1+d*d-a2*a2)/(2*a1*d)))),th=ang(dv);
    const kA=V(TP.x+a1*Math.cos(th+gm),TP.y+a1*Math.sin(th+gm),0),kB=V(TP.x+a1*Math.cos(th-gm),TP.y+a1*Math.sin(th-gm),0),K=kA;
    return [ang(K.clone().sub(TP))-r0,ang(K.clone().sub(s2))-q0-ph]};
  const ik0=ik(0);
  const layY=[3.11,3.11,3.32,3.32,3.53,3.65,3.75],C=V(-0.24,3.44,0.01);
  const set=t=>{
    let f,g;
    // painel solar em sanfona
    f=1-ez(pr(t,1));
    [['slrpnl2',-2.50,0.78,1],['slrpnl3',-3.605,1.18,-1],['slrpnl4',-4.715,1.58,1],['slrpnl5',-5.82,1.98,-1]].forEach(([k,x,y,s])=>{id();rot(V(x,y,0),Z,s*174*D*f);put(k)});
    // antena
    f=1-ez(pr(t,2));id();rot(V(-1.33,0.62,1.51),X,90*D*f);put('hga');
    // paletes: dianteira primeiro, depois a traseira
    const pp=pr(t,3);f=1-ez(cl(pp*1.7));id();rot(V(3.3,1.1,0),Z,88*D*f);put('fwd_shield');
    f=1-ez(cl(pp*1.7-0.7));id();rot(V(-1.45,1.15,0),Z,-88*D*f);mov(-5.0*f,0,0);put('aft_shield');
    // torre
    f=1-ez(pr(t,4));id();mov(0,-1.2*f,0);put('mirror_asm_tranZ');put('batwings');
    // aba traseira
    f=1-ez(pr(t,5));id();rot(V(-10.49,4.43,0),Z,150*D*f);put('aft_flap_assy');
    // braços laterais (um lado, depois o outro)
    const pb=pr(t,6),b1=ez(cl(pb*1.7)),b2=ez(cl(pb*1.7-0.7));
    [[1,b1,1],[2,b2,-1]].forEach(([s,b,sg])=>{for(let k=2;k<6;k++){id();mov(0,0,sg*1.0*(1-b));put('mboom'+s+'_boom'+k+'_trany')}});
    // escudo: aparece dobrado sobre as paletes, abre para os lados, depois as camadas se separam
    const show=ez(cl((pp-0.85)/0.15)),eb=(b1+b2)/2,et=ez(pr(t,7));
    const sz=0.06*show+0.94*eb,sy=0.25+0.75*et,m=0.12+0.88*et;
    L.forEach((k,i)=>{const o=P[k].o;o.visible=sz>0.004;id();mov(0,-1.5*(1-et)+(layY[i]-3.53)*(m-1),0);
      W.multiply(Q.makeTranslation(C.x,C.y,C.z)).multiply(Q.makeScale(1,sy,Math.max(sz,0.004))).multiply(Q.makeTranslation(-C.x,-C.y,-C.z));put(k)});
    // tripé do espelho secundário
    const ph=60*D*(1-ez(pr(t,8)));id();rot(B,Z,ph);put('joint1');
    const [al,be]=ik(ph);id();rot(TP,Z,al-ik0[0]);put('toparm1_rotY');
    id();rot(S2,Z,be-ik0[1]);put('toparm2_rotY');
    // radiadores
    f=1-ez(pr(t,9));id();rot(V(0,1.50,1.415),X,-90*D*f);put('deprad_side1_1_rotX');id();rot(V(0,1.50,-1.415),X,90*D*f);put('deprad_side2_1_rotX');
    // asas do espelho principal
    const pw=pr(t,10);f=1-ez(cl(pw*1.7));id();rot(V(0.90,0,-1.55),Y,90*D*f);put('wing1');
    f=1-ez(cl(pw*1.7-0.7));id();rot(V(0.90,0,1.55),Y,-90*D*f);put('wing2');
    let i=S.length-1;while(i>0&&t<ST[i][0])i--;return S[i][1];
  };
  return {set,tot};
};
  let rig=null,depT=1,playing=false,last=0;const dep=$('dep'),dPlay=$('depPlay'),dR=$('depT'),dL=$('depL');
  const setDep=t=>{depT=t;if(rig)dL.textContent=rig.set(t);dR.value=Math.round(t*1000)};
  const btn=()=>{dPlay.textContent=playing?'❚❚ Pausar':(depT>=1?'▶ Ver o Webb abrir':'▶ Continuar')};
  dPlay.addEventListener('click',()=>{if(!rig)return;if(playing)playing=false;else{if(depT>=1)setDep(0);playing=true;last=performance.now()}btn()});
  dR.addEventListener('input',()=>{if(!rig)return;playing=false;setDep(dR.value/1000);btn()});
  const useRig=o=>{playing=false;rig=o&&o.userData.rig||null;dep.hidden=!rig;if(rig){setDep(depT);if(depT>=1)dL.textContent='Aperte o botão para ver o Webb se abrir na ordem real da missão, ou arraste a barra.';btn()}};
 if(!T.GLTFLoader){craftFotos();return}
 const info=crInfo;
 io.observe(el);
 const r=mkRenderer(el),sc=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.01,500);cam.position.set(4.2,2.4,6.4);
 sc.add(new T.HemisphereLight(0xdfe8ff,0x1a1d26,.5));const d1=new T.DirectionalLight(0xffffff,1.3);d1.position.set(6,7,8);sc.add(d1);const d2=new T.DirectionalLight(0x9fb8ff,.55);d2.position.set(-7,-2,-6);sc.add(d2);
 sc.add(starfield(600,40,90,.45));
 const ctl=new T.OrbitControls(cam,r.domElement);ctl.enableDamping=true;ctl.enablePan=false;ctl.autoRotate=!PAR;ctl.autoRotateSpeed=.7;ctl.minDistance=2.6;ctl.maxDistance=18;aoPausar.push(p=>ctl.autoRotate=!p);
 // teclado e botões de aproximar, afastar e vista inicial (no celular, alternativa ao gesto de pinça: WCAG 2.5.1)
 const dolly=d=>{const o=cam.position.clone().sub(ctl.target);o.setLength(Math.min(ctl.maxDistance,Math.max(ctl.minDistance,o.length()*(d>0?.8:1.25))));cam.position.copy(ctl.target).add(o);ctl.update()};
 const vistaInicial=()=>{cam.position.set(4.2,2.4,6.4);ctl.target.set(0,0,0);ctl.update()};
 teclas3D(r.domElement,'Modelo 3D da nave escolhida',{girar:giraOrbita(cam,ctl),zoom:dolly,inicio:vistaInicial});
 el.insertAdjacentHTML('beforeend','<div class="ctrl cctl"><button class="ib" type="button" data-z="1" aria-label="Aproximar"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg></button><button class="ib" type="button" data-z="-1" aria-label="Afastar"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 8h10"/></svg></button><button class="ib" type="button" data-z="0" aria-label="Ver a nave inteira"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="1.5" fill="currentColor"/></svg></button></div>');
 el.querySelector('.cctl').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const z=+b.dataset.z;if(z)dolly(z);else vistaInicial()});
 if(T.RoomEnvironment){try{const pm=new T.PMREMGenerator(r);sc.environment=pm.fromScene(new T.RoomEnvironment(),.04).texture;pm.dispose()}catch(e){}}
 const ld=new T.GLTFLoader();
 // os modelos da NASA vêm com compressão Draco: o decodificador fica em vendor/ e só é baixado quando a seção Naves aparece
 if(T.DRACOLoader){const dr=new T.DRACOLoader();dr.setDecoderPath('vendor/three-r147/libs/draco/');ld.setDRACOLoader(dr)}
 const cache={};let cur=null,tok=0,started=false;
 // cores reais por nome do material
 const PAL=[
  [/omnimirror/,'#d7dbe0',1,.25],[/mirror_blinn/,'#d9a93c',1,.22],
  [/sacells/,'#1d2b5a',.5,.3],[/gold/,'#cf9e3e',1,.32],
  [/shld_pink|pinkmli|pnkmli|pmli/,'#c79fd0',.75,.3],[/shld_silv/,'#bdb3d9',.85,.25],[/silver|smli/,'#c6c8d2',.85,.3],
  [/blk|black|graphite|carbonfiber|straylgt|tower/,'#1c1e25',.25,.6],
  [/sc_ring/,'#9aa6bc',.7,.35],[/alu/,'#8f99a8',.8,.4],[/whitepaint|lambert1/,'#e6e6e2',0,.6],
  [/voyagerdisk(emblem)?$/,'#d8ab45',1,.3],[/voyagerdishgold|voyagerdetailgold|bronze|midtriangle/,'#c8963a',1,.38],
  [/voyagerdishrods/,'#d0d0cc',.6,.4],[/voyagerdish$/,'#f2f1ec',0,.55],
  [/voyagersilver/,'#cfd2d6',.95,.28],[/voyagerwhite/,'#ecebe6',0,.55],
  [/voyagergrey/,'#2b2b2f',.4,.55],[/voyagerbase|voyagerring/,'#5e5a55',.6,.45],[/default/,'#bfbfbf',.3,.5]
 ];
 const mc={};const recolor=m=>{const n=(m&&m.name||'').toLowerCase();if(mc[n])return mc[n];const e=PAL.find(x=>x[0].test(n));
  const nm=e?new T.MeshStandardMaterial({name:m.name,color:new T.Color(e[1]),metalness:e[2],roughness:e[3],side:T.DoubleSide,envMapIntensity:.9}):(m.side=T.DoubleSide,m);if(e)nm.color.convertSRGBToLinear();return mc[n]=nm};
 const wrap=g=>{const root=g.scene,o=new T.Group();o.add(root);root.traverse(x=>{if(x.isMesh)x.material=Array.isArray(x.material)?x.material.map(recolor):recolor(x.material)});const b=new T.Box3().setFromObject(root),sz=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());root.position.sub(c);o.scale.setScalar(4.6/(Math.max(sz.x,sz.y,sz.z)||1));return o};
 const show=i=>{info(i);const c=CF[i],my=++tok;if(cur){sc.remove(cur);cur=null}useRig(null);
  if(cache[c.k]){cur=cache[c.k];sc.add(cur);msg.textContent='';useRig(cur);return}
  msg.textContent='Carregando o modelo 3D…';
  const fail=()=>{if(my===tok)msg.textContent='Não deu para carregar este modelo agora.'};
  ld.load(c.u,g=>{try{let rg=null;if(c.k==='webb'){try{rg=rigWebb(T,g.scene)}catch(e){console.error(e)}}const o=wrap(g);o.userData.rig=rg;cache[c.k]=o;if(my!==tok)return;cur=o;sc.add(o);msg.textContent='';useRig(o);cam.position.set(4.2,2.4,6.4);ctl.target.set(0,0,0)}catch(err){console.error(err);fail()}},
   e=>{if(my===tok&&e.total)msg.textContent='Carregando o modelo 3D… '+Math.round(e.loaded/e.total*100)+'%'},
   err=>{console.error(err);fail()})};
 $('craftPick').addEventListener('click',e=>{const b=e.target.closest('.chip');if(b)show(+b.dataset.i)});
 const rs=()=>sizeTo(r,cam,el);dormir(el,r,rs);addEventListener('resize',rs);new ResizeObserver(rs).observe(el);rs();
 const ad=adapta(r,rs);
 const loop=()=>{requestAnimationFrame(loop);if(!visible.get(el)||document.hidden)return;ad();if(!started){started=true;show(naveEscolhida)}
   if(playing&&rig){const n=performance.now();let t=depT+Math.min(.1,(n-last)/1000)/rig.tot;last=n;if(t>=1){t=1;playing=false;btn()}setDep(t)}else last=performance.now();ctl.update();r.render(sc,cam)};loop();
};
perto($('craft'),()=>Promise.all(['GLTFLoader','DRACOLoader','RoomEnvironment'].map(n=>carregaScript('vendor/three-r147/'+n+'.js'))).then(iniciarNaves,()=>craftFotos(naveEscolhida)));

// ----- via lactea -----
perto($('galaxy'),()=>{const el=$('galaxy');io.observe(el);
 const r=mkRenderer(el),sc=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.1,2000);cam.position.set(0,58,70);
 const ctl=new T.OrbitControls(cam,r.domElement);ctl.enableZoom=false;ctl.enablePan=false;ctl.enableDamping=true;ctl.autoRotate=!PAR;ctl.autoRotateSpeed=.25;ctl.rotateSpeed=.5;
 sc.add(starfield(1500,350,800,2));
 const g=new T.Group();sc.add(g);
 const N=22000,pos=new Float32Array(N*3),col=new Float32Array(N*3);let n=0;
 const gauss=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)};
 const put=(x,y,z,c)=>{pos[n*3]=x;pos[n*3+1]=y;pos[n*3+2]=z;col[n*3]=c[0];col[n*3+1]=c[1];col[n*3+2]=c[2];n++};
 const warm=[1,.82,.55],white=[.92,.95,1],blue=[.62,.78,1],pink=[1,.55,.7];
 for(let i=0;i<3500;i++){const rr=Math.abs(gauss())*3.2;const a=Math.random()*6.283;put(Math.cos(a)*rr*1.6,gauss()*.9*Math.exp(-rr/6),Math.sin(a)*rr,warm)}
 for(let i=0;i<2200;i++){const x=(Math.random()*2-1)*9;put(Math.cos(.44)*x+gauss()*.9,gauss()*.4,Math.sin(.44)*x+gauss()*.9,warm)}
 const b=Math.tan(13*Math.PI/180);
 for(let i=0;i<13000;i++){const arm=i%4;const major=arm%2===0;if(!major&&Math.random()<.35)continue;
  const rr=4.5+Math.pow(Math.random(),.8)*45;const th=Math.log(rr/4.5)/b+arm*Math.PI/2+.44;const sp=(major?1.3:1.8)+rr*.05;
  const x=Math.cos(th)*rr+gauss()*sp,z=Math.sin(th)*rr+gauss()*sp;const c=Math.random()<.06?pink:(Math.random()<.5?blue:white);put(x,gauss()*.35,z,c)}
 while(n<N){const rr=-Math.log(Math.random())*14;if(rr>52)continue;const a=Math.random()*6.283;put(Math.cos(a)*rr,gauss()*.5,Math.sin(a)*rr,Math.random()<.5?white:[.75,.7,.85])}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(col,3));
 const pm=new T.PointsMaterial({size:.55,map:dotTex,vertexColors:true,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending});
 // limita o tamanho dos pontos quando a câmera chega perto (evita borrões enormes ao aproximar do Sol)
 pm.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <fog_vertex>','gl_PointSize=min(gl_PointSize,6.0);\n#include <fog_vertex>')};
 const pts=new T.Points(geo,pm);g.add(pts);
 const core=new T.Sprite(new T.SpriteMaterial({map:glowTex('rgba(255,235,200,.95)','rgba(255,180,110,.35)'),blending:T.AdditiveBlending,depthWrite:false,transparent:true}));core.scale.set(30,30,1);g.add(core);
 // marcadores: centro na origem, Sol em z=+26 (milhares de anos-luz); l = longitude galáctica, b = latitude
 const mk=GM.map(m=>{if(m.center)return new T.Vector3(0,0,0);const L=m.l*Math.PI/180,Bb=(m.b||0)*Math.PI/180,dp=m.d*Math.cos(Bb);return new T.Vector3(-Math.sin(L)*dp,m.d*Math.sin(Bb),26-Math.cos(L)*dp)});
 const mkEls=[...$('galMarks').querySelectorAll('.mk')];
 // prioridade dos rótulos: Sol, centro, depois os mais conhecidos
 const prio=['sol','sgr','pil','car','ori','crab','ome','rng','bet','wr','v838','pig','l15','sir','pro'].map(id=>GM.findIndex(m=>m.id===id));
 const homeDir=cam.position.clone().normalize();let homeDist=cam.position.length();
 const fitDist=()=>{const c=cam.clone(),v=new T.Vector3();for(let d=30;d<400;d*=1.03){c.position.copy(homeDir).multiplyScalar(d);c.lookAt(0,0,0);c.updateMatrixWorld();let ok=true;
   for(let k=0;k<36&&ok;k++){const a=k/36*Math.PI*2;v.set(Math.cos(a)*44,0,Math.sin(a)*44).project(c);if(Math.abs(v.x)>.95||Math.abs(v.y)>.9)ok=false}if(ok)return d}return 400};
 let goalDist=homeDist;const goalT=new T.Vector3();
 const fly=i=>{const m=GM[i];goalT.copy(mk[i]);goalDist=m.center?homeDist*.62:m.id==='sol'||m.d<1?3.2:m.d<3?8:24;ctl.autoRotate=false};
 onGal=fly;if(gSel)fly(gSel);// escolhido antes de a cena existir
 $('gIn').onclick=()=>goalDist=Math.max(2.5,goalDist*.7);$('gOut').onclick=()=>goalDist=Math.min(homeDist*1.6,goalDist*1.4);
 $('gHome').onclick=()=>{goalT.set(0,0,0);goalDist=homeDist;ctl.autoRotate=!PAR};aoPausar.push(p=>ctl.autoRotate=!p&&goalT.lengthSq()<1e-6);
 $('gSun').onclick=()=>selG(0);
 teclas3D(r.domElement,'Via Láctea em 3D. Os objetos marcados também estão nos botões abaixo',{girar:(dx,dy)=>{ctl.autoRotate=false;giraOrbita(cam,ctl)(dx,dy)},zoom:d=>$(d>0?'gIn':'gOut').click(),inicio:()=>$('gHome').click()});
 const rs=()=>{sizeTo(r,cam,el);const atHome=goalT.lengthSq()<1e-6&&Math.abs(goalDist-homeDist)<1;homeDist=fitDist();if(atHome)goalDist=homeDist};dormir(el,r,rs);addEventListener('resize',rs);new ResizeObserver(rs).observe(el);rs();cam.position.copy(homeDir).multiplyScalar(homeDist);goalDist=homeDist;
 const tmp=new T.Vector3(),prev=new T.Vector3(),sp=GM.map(()=>({x:0,y:0,v:false}));let lw=null;
 let foc=-1;$('galMarks').addEventListener('focusin',e=>{const k=e.target.closest('.mk');foc=k?+k.dataset.i:-1});$('galMarks').addEventListener('focusout',()=>foc=-1);
 let hov=-1;$('galMarks').addEventListener('pointerover',e=>{const k=e.target.closest('.mk');hov=k?+k.dataset.i:-1});$('galMarks').addEventListener('pointerout',()=>hov=-1);
 const hit=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
 const ad=adapta(r,rs);
 const loop=()=>{requestAnimationFrame(loop);if(visible.get(el)===false||document.hidden)return;ad();
  prev.copy(ctl.target);ctl.target.lerp(goalT,.07);cam.position.add(tmp.copy(ctl.target).sub(prev));
  tmp.copy(cam.position).sub(ctl.target);const L=tmp.length();tmp.setLength(L+(goalDist-L)*.06);cam.position.copy(ctl.target).add(tmp);
  ctl.update();r.render(sc,cam);const w=el.clientWidth,h=el.clientHeight;
  if(!lw)lw=mkEls.map(e=>e.querySelector('span').offsetWidth||80);
  mk.forEach((p,i)=>{tmp.copy(p).project(cam);sp[i].v=tmp.z<1&&Math.abs(tmp.x)<1.05&&Math.abs(tmp.y)<1.05;sp[i].x=(tmp.x*.5+.5)*w;sp[i].y=(-tmp.y*.5+.5)*h});
  // marcadores sem sobreposição: o escolhido, o que está sob o mouse e o que tem o foco do teclado primeiro; depois o Sol
  // e os mais conhecidos. Um ponto a menos de 24 px (nos dois eixos) de outro já mostrado entra no grupo dele (+N): assim
  // cada botão mostrado tem pelo menos 24 px livres para o toque (WCAG 2.5.8) e nenhum fica escondido atrás de outro.
  const order=[...new Set([gSel,hov,foc,...prio].filter(i=>i>=0))],dots=[],labs=[],grp=new Map();
  order.forEach(i=>{const e=mkEls[i],q=sp[i];if(!q.v){e.style.display='none';return}
   const near=dots.find(d=>Math.abs(d.x-q.x)<24&&Math.abs(d.y-q.y)<24);const keep=i===gSel||i===hov||i===foc;
   if(near&&!keep){e.style.display='none';grp.set(near.i,(grp.get(near.i)||0)+1);return}
   e.style.display='';e.style.transform=`translate(${q.x}px,${q.y}px) translate(-50%,-50%)`;
   const up=!!near;e.classList.toggle('up',up);
   const box={x:q.x-lw[i]/2,y:up?q.y-30:q.y+12,w:lw[i],h:20};
   const clash=labs.some(b=>hit(b,box))||dots.some(d=>d.i!==i&&hit({x:d.x-7,y:d.y-7,w:14,h:14},box));
   e.classList.toggle('nolab',clash&&!keep);if(!clash||keep)labs.push(box);dots.push({x:q.x,y:q.y,i})});
  mkEls.forEach((e,i)=>{const n=grp.get(i)||0;e.classList.toggle('grp',n>0);if(n)e.querySelector('.cnt').textContent='+'+n})};
 loop();
});
})();
