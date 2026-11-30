// Coordenadas em pixels da imagem original (1672 x 941)
const W = 1672, H = 941;
const BASES = ['img/partes/', 'img/partes-m/'];   // 0 = mulher, 1 = homem
const base = () => BASES[personagem.genero || 0];

const INICIAL = {
  jogar:        [572, 443, 1110, 575],
  ranking:      [572, 567, 1110, 677],
  personalizar: [572, 665, 1110, 731]
};
const ABAS = [  // [x1, y1, x2, y2, rÃ³tulo, Ã­cone]
  [701, 176, 886, 300, 'CABELO', 'ðŸ’‡'], [890, 180, 1067, 291, 'ROUPA', 'ðŸ‘•'],
  [1076, 180, 1264, 291, 'ACESSÃ“RIOS', 'ðŸŽ€'], [1270, 180, 1454, 291, 'PELE', 'ðŸ™‚'],
  [1462, 180, 1622, 291, 'COR', 'ðŸŽ¨']
];
const VOLTAR = [[50, 840, 323, 925], [92, 32, 204, 128]];
const CONFIRMAR = [1308, 840, 1632, 925];

// ===== Estado do personagem =====
// PadrÃ£o: personagem careca com roupa bÃ¡sica (dÃ¡ para tirar a roupa)
const padraoG = () => ({ cabelo: null, corCabelo: null, acess: null, top: 1, bottom: 0, sapato: 0,
                         corTop: null, corBottom: null, rosto: 0 });
let personagem = { aba: 0, genero: 0, pele: null, ...padraoG() };

async function carregarPersonagem() {
  try { const r = await fetch('/api/personagem'); if (!r.ok) throw 0; return await r.json(); }
  catch (e) { try { return JSON.parse(localStorage.getItem('personagem') || 'null'); } catch (e2) { return null; } }
}
async function salvarPersonagem() {
  try {
    const r = await fetch('/api/personagem', { method: 'POST', headers: { 'Content-Type': 'application/json' },
                                               body: JSON.stringify(personagem) });
    if (!r.ok) throw 0;
  } catch (e) { try { localStorage.setItem('personagem', JSON.stringify(personagem)); } catch (e2) {} }
}

// ===== Utilidades =====
const telaInicial = document.getElementById('tela-inicial');
const telaPers = document.getElementById('tela-personalizar');
const telaRanking = document.getElementById('tela-ranking'); const telaConfig = document.getElementById('tela-config'); const telaFases = document.getElementById('tela-fases');
const aviso = document.getElementById('aviso');

function posicionar(el, [x1, y1, x2, y2]) {
  el.style.left = (x1 / W * 100) + '%'; el.style.top = (y1 / H * 100) + '%';
  el.style.width = ((x2 - x1) / W * 100) + '%'; el.style.height = ((y2 - y1) / H * 100) + '%';
}
function criarZona(pai, r, rotulo, aoClicar) {
  const b = document.createElement('button');
  b.className = 'zona'; b.setAttribute('aria-label', rotulo); posicionar(b, r);
  b.addEventListener('click', (e) => {
    bip(1040);
    const imagem = b.dataset.botao && document.querySelector(`[data-botao="${b.dataset.botao}"]`);
    if (!imagem) { aoClicar(b); return; }
    const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (window.gsap && !reduzido) gsap.timeline().to(imagem, { scale:.93, duration:.09, ease:'power2.out' }).to(imagem, { scale:1, duration:.2, ease:'back.out(2)' });
    if (window.dispararEfeitoClique && e.detail) window.dispararEfeitoClique(e.clientX, e.clientY);
    setTimeout(() => aoClicar(b), 140);
  });
  pai.appendChild(b); return b;
}
let audioCtx, ultimoSomUI = 0;
function bip(freq = 880) { const agora = performance.now(); if (agora - ultimoSomUI < 110) return; ultimoSomUI = agora;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + .12);
    o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + .12);
  } catch (e) {}
}
document.addEventListener('pointerdown', e => { if (e.target.closest('button,.zona')) bip(760); }, true); let timerAviso;
function mostrarAviso(txt) {
  aviso.textContent = txt; aviso.classList.add('mostrar');
  clearTimeout(timerAviso); timerAviso = setTimeout(() => aviso.classList.remove('mostrar'), 1800);
}
// Movimento de entrada e flutuação das opções usando GSAP
const camadasDeEntrada = {
  inicial: ['#video-cenario', '#fachada-inicial'],
  personalizar: ['', '.rodape-personagem,.voltar-carrossel,.seta-carrossel'],
  ranking: ['', '.ranking-painel,#voltar-ranking'],
  'config-dificuldade': ['#video-nivel', '#titulo-nivel'],
  'config-musica': ['#video-nivel', '#disco-musica,#confirmar-musica,#dica-musica,.seta-musica,.config-voltar'],
  'mapa-fases': ['#video-mapa-normal', '.mapa-titulo,.mapa-acoes button,.mapa-voltar'],
  jogo: ['', '']
};
let animacaoTela;
let animacaoDisco;
let animacaoPulso;

function animarEntradaTela(nome) {
  animacaoTela?.revert();
  animacaoTela = null;
  animacaoDisco?.kill(); animacaoDisco = null;
  animacaoPulso?.kill(); animacaoPulso = null;
  if (!window.gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const tela = document.querySelector('.tela.ativa');
  const [seletorFundo, seletorFrente] = camadasDeEntrada[nome] || [];
  if (!tela) return;

  const animacao = animacaoTela = gsap.timeline();
  if (nome === 'config-musica') {
    const disco = tela.querySelector('#disco-musica');
    const logo = tela.querySelector('#confirmar-musica');
    animacao.fromTo(tela.querySelector('#fundo-musica'), { opacity:0 }, { opacity:1, duration:.7, ease:'power2.out' }, 0);
    animacao.fromTo(disco, { y:34, scale:.72, opacity:0, filter:'blur(8px)' }, { y:0, scale:1, opacity:1, filter:'blur(0px)', duration:.78, ease:'back.out(1.35)' }, 0);
    animacao.fromTo(logo, { y:52, scale:.68, opacity:0 }, { y:0, scale:1, opacity:1, duration:.72, ease:'back.out(1.6)' }, .24);
    animacao.fromTo(tela.querySelectorAll('#dica-musica,.seta-musica,.config-voltar'), { y:16, opacity:0 }, { y:0, opacity:1, duration:.4, stagger:.06, ease:'power2.out' }, .48);
    animacaoDisco = gsap.to(disco, { rotation:360, duration:8, ease:'none', repeat:-1, transformOrigin:'50% 50%' });
    const duracaoBatida = 60 / 128;
    const duracaoPulso = .11;
    animacaoPulso = gsap.timeline({ repeat:-1, delay:.78 })
      .to(disco, { scale:1.06, duration:duracaoPulso, ease:'power1.out' })
      .to(disco, { scale:1, duration:duracaoPulso, ease:'power1.in' })
      .to({}, { duration:duracaoBatida - duracaoPulso * 2 });
    return;
  }
  if (seletorFundo) {
    animacao.fromTo(tela.querySelectorAll(seletorFundo),
      { scale: 1.13, xPercent: -2 }, { scale: 1, xPercent: 0, duration: 1.1, ease: 'power3.out' }, 0);
  }
  if (seletorFrente) {
    const frente = tela.querySelectorAll(seletorFrente);
    animacao.fromTo(frente,
      { transformPerspective: 900, rotationX: -12, y: 20, scale: .91, opacity: .35 },
      { rotationX: 0, y: 0, scale: 1, opacity: 1, duration: .72, stagger: .055, ease: 'power3.out',
        clearProps: 'transform,transformOrigin,opacity' }, .12);
  }
  if (nome === 'jogo') {
    animacao.fromTo('#inicio-corrida', { backgroundSize: '113% 113%' },
      { backgroundSize: '100% 100%', duration: 1.15, ease: 'power3.out', clearProps: 'backgroundSize' }, 0);
  }
} let atual = 'inicial';

// Logo animado com GSAP e particulas 3D decorativas com Three.js.
function iniciarEfeitosInicial() {
  const logo = document.getElementById('logo-bolo');
  const movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (window.gsap && logo && !movimentoReduzido) {
    gsap.fromTo(logo, { y:24, scale:.88, opacity:0 }, { y:0, scale:1, opacity:1, duration:1.05, delay:.12, ease:'back.out(1.5)' });
    gsap.to(logo, { y:-5, rotation:.25, duration:2.6, repeat:-1, yoyo:true, ease:'sine.inOut', delay:1.2 });
  }
  const canvas = document.getElementById('efeitos-inicial');
  if (!canvas || !window.THREE || movimentoReduzido) return;
  try {
    const renderer = new THREE.WebGLRenderer({ canvas, alpha:true, antialias:true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1672 / 941, .1, 100); camera.position.z = 18;
    const colors = [0xff75ad, 0xffd66e, 0xffffff, 0xb77cff];
    const candy = new THREE.Group(); scene.add(candy);
    for (let i=0; i<24; i++) {
      const geo = i%3 === 0 ? new THREE.SphereGeometry(.11 + Math.random()*.08, 10, 8) : new THREE.CapsuleGeometry(.055, .12, 3, 6);
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color:colors[i%colors.length], transparent:true, opacity:.65 }));
      mesh.position.set((Math.random()-.5)*21, (Math.random()-.5)*11, (Math.random()-.5)*4);
      mesh.userData.phase = Math.random()*Math.PI*2; mesh.userData.y = mesh.position.y; candy.add(mesh);
    }
    function resize() { const rect=canvas.getBoundingClientRect(); renderer.setSize(rect.width, rect.height, false); camera.aspect=rect.width/rect.height; camera.updateProjectionMatrix(); }
    resize(); window.addEventListener('resize', resize);
    const clock3d = new THREE.Clock();
    window.dispararEfeitoClique = (px, py) => {
      const rect = canvas.getBoundingClientRect();
      const distancia = camera.position.z - 2;
      const altura = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * distancia;
      const origem = new THREE.Vector3((px / rect.width - .5) * altura * camera.aspect, (.5 - py / rect.height) * altura, 2);
      const anel = new THREE.Mesh(new THREE.TorusGeometry(.12, .035, 6, 24), new THREE.MeshBasicMaterial({ color:0xff4d9a, transparent:true, opacity:.95, depthWrite:false }));
      anel.position.copy(origem); scene.add(anel);
      const limpar = () => { scene.remove(anel); anel.geometry.dispose(); anel.material.dispose(); };
      if (window.gsap) {
        gsap.to(anel.scale, { x:3, y:3, z:3, duration:.42, ease:'back.out(1.6)' });
        gsap.to(anel.material, { opacity:0, duration:.4, onComplete:limpar });
      } else setTimeout(limpar, 450);
      for (let i=0; i<8; i++) {
        const particula = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), new THREE.MeshBasicMaterial({ color:colors[i%colors.length], transparent:true, opacity:.95, depthWrite:false }));
        particula.position.copy(origem); scene.add(particula);
        const angulo = Math.PI * 2 * i / 8, alcance = .55 + Math.random() * .35;
        const fim = { x:origem.x + Math.cos(angulo)*alcance, y:origem.y + Math.sin(angulo)*alcance };
        const remover = () => { scene.remove(particula); particula.geometry.dispose(); particula.material.dispose(); };
        if (window.gsap) gsap.to(particula.position, { ...fim, duration:.42, ease:'power2.out' });
        if (window.gsap) gsap.to(particula.material, { opacity:0, duration:.42, onComplete:remover });
        else setTimeout(remover, 450);
      }
    };
    function frame() { if (!canvas.isConnected) return; if (telaInicial.classList.contains('ativa')) { const t=clock3d.getElapsedTime(); candy.children.forEach((m,i)=>{m.position.y=m.userData.y+Math.sin(t*.7+m.userData.phase)*.16; m.rotation.z += .001+(i%4)*.0004;}); renderer.render(scene,camera); } requestAnimationFrame(frame); }
    frame();
  } catch (e) { /* Mantem a tela funcional quando WebGL nao estiver disponivel. */ }
}
iniciarEfeitosInicial();
animarEntradaTela('inicial');
const videoCenario = document.getElementById('video-cenario');
if (videoCenario) {
  const desacelerarCenario = () => { try { videoCenario.playbackRate = 0.65; } catch (e) {} };
  videoCenario.addEventListener('loadedmetadata', desacelerarCenario, { once:true });
  desacelerarCenario();
}

function aplicarTela(nome) {
  if (atual === 'config-musica' && nome !== 'config-musica') {
    animacaoTela?.revert(); animacaoTela = null;
    animacaoDisco?.kill(); animacaoDisco = null;
  animacaoPulso?.kill(); animacaoPulso = null;
    if (window.gsap) gsap.set(telaConfig.querySelectorAll('#fundo-musica,#disco-musica,#confirmar-musica,#dica-musica,.seta-musica,.config-voltar'), { clearProps:'all' });
  }
  atual = nome;
  telaInicial.classList.toggle('ativa', nome === 'inicial');
  telaPers.classList.toggle('ativa', nome === 'personalizar');
  telaRanking.classList.toggle('ativa', nome === 'ranking'); telaConfig.classList.toggle('ativa', nome === 'config-dificuldade' || nome === 'config-musica'); telaConfig.classList.toggle('escolha-musica', nome === 'config-musica'); telaFases.classList.toggle('ativa', nome === 'mapa-fases');
  document.getElementById('tela-jogo').classList.toggle('ativa', nome === 'jogo');
  if (nome === 'personalizar') desenhar();
  if (nome === 'ranking') atualizarRanking();
  if (nome === 'jogo') Corrida.iniciar(); else Corrida.parar(); animarEntradaTela(nome);
}
const cortinaCinema = document.createElement('div');
cortinaCinema.id = 'transicao-cinema'; cortinaCinema.setAttribute('aria-hidden', 'true');
cortinaCinema.innerHTML = '<div class="cortina-cinema cortina-esquerda"></div><div class="cortina-cinema cortina-direita"></div>';
document.getElementById('palco').appendChild(cortinaCinema);
const cortinaEsquerda = cortinaCinema.querySelector('.cortina-esquerda');
const cortinaDireita = cortinaCinema.querySelector('.cortina-direita');
let transicaoCinemaAtiva = false, proximaTelaPendente = null;
function irPara(nome) {
  if (transicaoMusicaAtiva) return;
  if (transicaoCinemaAtiva) { proximaTelaPendente = nome; return; }
  if (nome === atual) return;
  const movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.gsap || movimentoReduzido) { aplicarTela(nome); return; }
  transicaoCinemaAtiva = true;
  cortinaCinema.style.pointerEvents = 'auto';
  gsap.set(cortinaCinema, { autoAlpha:1 });
  gsap.set(cortinaEsquerda, { xPercent:-100 });
  gsap.set(cortinaDireita, { xPercent:100 });
  const saindoDaMusica = atual === 'config-musica';
  const confirmandoMusica = saindoDaMusica && nome === 'config-dificuldade';
  const transicao = gsap.timeline({ onComplete:() => {
    gsap.set(cortinaCinema, { autoAlpha:0 });
    cortinaCinema.style.pointerEvents = 'none';
    transicaoCinemaAtiva = false;
    if (proximaTelaPendente) { const destino = proximaTelaPendente; proximaTelaPendente = null; irPara(destino); }
  }});
  if (saindoDaMusica) {
    animacaoDisco?.kill(); animacaoDisco = null;
    animacaoPulso?.kill(); animacaoPulso = null;
    if (confirmandoMusica) {
      const disco = telaConfig.querySelector('#disco-musica');
      transicao.to(disco, { transformPerspective:1100, z:170, scale:1.14, rotationX:-14, duration:.28, ease:'power2.in' }, 0)
        .to(disco, { z:-420, scale:.025, rotationX:58, rotationY:42, rotation:'+=720', opacity:0, duration:.52, ease:'power4.in' }, .22);
      transicao.to(telaConfig.querySelectorAll('#confirmar-musica,#dica-musica,.seta-musica,.config-voltar'), { opacity:0, duration:.2, ease:'power2.in' }, 0);
    } else {
      transicao.to(telaConfig.querySelectorAll('#disco-musica,#confirmar-musica,#dica-musica,.seta-musica,.config-voltar'), { opacity:0, duration:.22, ease:'power2.out' }, 0);
    }
  }
  transicao.to(cortinaEsquerda, { xPercent:1, duration:.48, ease:'power4.in' })
    .to(cortinaDireita, { xPercent:-1, duration:.48, ease:'power4.in' }, '<')
    .call(() => aplicarTela(nome))
    .to({}, { duration:.08 })
    .to(cortinaEsquerda, { xPercent:-100, duration:.56, ease:'power3.inOut' }, 'abrir')
    .to(cortinaDireita, { xPercent:100, duration:.56, ease:'power3.inOut' }, 'abrir');
}

// ===== Tela inicial =====
const botoesInicio = [
  criarZona(telaInicial, INICIAL.jogar, 'Jogar', () => irPara('config-musica')),
  criarZona(telaInicial, INICIAL.ranking, 'Ranking', () => irPara('ranking')),
  criarZona(telaInicial, INICIAL.personalizar, 'Personalizar personagem', () => irPara('personalizar'))
];
botoesInicio.forEach((botao, i) => { botao.dataset.botao = ['jogar', 'ranking', 'personalizar'][i]; });
function removerQuadriculado(im, apenasCinza = false) {
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext('2d', { willReadFrequently:true }); x.drawImage(im, 0, 0);
  const pixels = x.getImageData(0, 0, c.width, c.height), d = pixels.data;
  for (let i = 0; i < d.length; i += 4) {
    const maior = Math.max(d[i], d[i + 1], d[i + 2]), menor = Math.min(d[i], d[i + 1], d[i + 2]);
    const azulQuadriculado = d[i + 2] - d[i] > 8 && d[i + 1] - d[i] > 4 && d[i + 2] - d[i] < 58 && maior - menor < 52;
    const cinzaQuadriculado = maior - menor < (apenasCinza ? 8 : 20) && menor > 150;
    if (cinzaQuadriculado || (!apenasCinza && azulQuadriculado)) d[i + 3] = 0;
  }
  x.putImageData(pixels, 0, 0); return c;
}
const imagemRanking = new Image();
imagemRanking.onload = () => {
  const moldura = removerQuadriculado(imagemRanking, true);
  moldura.className = 'ranking-moldura';
  moldura.setAttribute('aria-hidden', 'true');
  telaRanking.querySelector('.ranking-painel').prepend(moldura);
};
imagemRanking.src = 'img/fundoranking.png';

const RANKING_KEY = 'jogoRankingPorBichinho';
function lerRanking() { try { const r = JSON.parse(localStorage.getItem(RANKING_KEY) || '[]'); return Array.isArray(r) ? r : []; } catch (e) { return []; } }
function registrarPontuacao(pontos) {
  let nome = 'Jogador'; try { nome = (localStorage.getItem('nomeRanking') || nome).trim().slice(0, 16) || 'Jogador'; } catch (e) {}
  const r = lerRanking();
  r.push({ nome, pontos: Math.max(0, Math.floor(pontos)), data: Date.now() });
  r.sort((a, b) => b.pontos - a.pontos || a.data - b.data);
  try { localStorage.setItem(RANKING_KEY, JSON.stringify(r.slice(0, 10))); } catch (e) {}
}
function atualizarRanking() {
  const lista = document.getElementById('lista-ranking'); lista.replaceChildren();
  const r = lerRanking();
  if (!r.length) { const li = document.createElement('li'); li.className = 'ranking-vazio'; li.textContent = 'Ainda n\u00e3o h\u00e1 pontua\u00e7\u00f5es. Jogue uma partida!'; lista.append(li); return; }
  r.forEach((item, i) => { const li = document.createElement('li'), n = document.createElement('span'), p = document.createElement('strong'); n.textContent = `${i + 1}. ${item.nome}`; p.textContent = `${Number(item.pontos).toLocaleString('pt-BR')} pts`; li.append(n, p); lista.append(li); });
}
document.getElementById('voltar-ranking').addEventListener('click', () => { bip(650); irPara('inicial'); });
let idxInicio = 0;
function marcarInicio() { botoesInicio.forEach((b, i) => b.classList.toggle('ativo', i === idxInicio)); }
botoesInicio.forEach((b, i) => {
  const animarHover = ativo => {
    const imagem = document.querySelector(`[data-botao="${['jogar', 'ranking', 'personalizar'][i]}"]`);
    if (!window.gsap || !imagem || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.to(imagem, { scale:ativo ? 1.075 : 1, y:ativo ? -6 : 0, rotation:ativo ? (i === 1 ? .6 : -.6) : 0, filter:ativo ? 'brightness(1.12) drop-shadow(0 10px 14px rgba(96,28,68,.3))' : 'brightness(1) drop-shadow(0 .22vmin .25vmin rgba(110,28,54,.18))', duration:ativo ? .42 : .28, ease:ativo ? 'elastic.out(1, .55)' : 'power3.out', overwrite:'auto' });
  };
  b.addEventListener('mouseenter', () => { idxInicio = i; marcarInicio(); bip(660); animarHover(true); });
  b.addEventListener('mouseleave', () => animarHover(false));
  b.addEventListener('focus', () => animarHover(true));
  b.addEventListener('blur', () => animarHover(false));
});
animarEntradaTela('inicial');

// ===== PeÃ§as do personagem (manifesto + imagens) =====
let M = null, MS = [];              // manifesto atual e os dois (mulher/homem)
const cacheImg = {}, cacheCor = {};
function carregar(cat, i) {
  const k = base() + cat + '/' + i;
  if (!cacheImg[k]) cacheImg[k] = new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = k + '.png'; });
  return cacheImg[k];
}

// Recolore uma peÃ§a (cabelo/roupa: mantÃ©m luz e sombra; pele: sÃ³ os pixels de pele)
function recolorir(im, chave, alvo, modo) {
  const k = chave + '|' + alvo + '|' + modo;
  if (cacheCor[k]) return cacheCor[k];
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  const lum = (i) => .299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2];
  if (modo === 'pele') {
    const eh = (i) => p[i + 3] > 180 && p[i] > 140 && p[i] > p[i + 1] && p[i + 1] > p[i + 2] && (p[i] - p[i + 2]) > 18;
    let soma = 0, n = 0;
    for (let i = 0; i < p.length; i += 4) if (eh(i)) { soma += lum(i); n++; }
    const media = (soma / n) || 1;
    for (let i = 0; i < p.length; i += 4) if (eh(i)) {
      const f = lum(i) / media;
      for (let j = 0; j < 3; j++) p[i + j] = Math.min(255, alvo[j] * f);
    }
  } else {
    let s = 0, n = 0;
    for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 200) { s += lum(i); n++; }
    const media = (s / n) || 1;
    for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 0) {
      const f = lum(i) / media;
      for (let j = 0; j < 3; j++) p[i + j] = Math.min(255, alvo[j] * f);
    }
  }
  x.putImageData(d, 0, 0); return (cacheCor[k] = c);
}

// ===== Desenho do personagem (camadas) =====
const canvas = document.createElement('canvas');
canvas.id = 'personagem'; canvas.width = 1040; canvas.height = 1310;
const CX = 87, BT = 24;     // centro e topo do corpo (unidades lÃ³gicas); a escala se ajusta ao tamanho do personagem
let desenhando = false, refazer = false;
async function desenhar() {
  if (!M) return;
  if (desenhando) { refazer = true; return; }
  desenhando = true;
  const s = personagem, C = M.cfg, ctx = canvas.getContext('2d');
  const ld = (cat, i) => (i === null || i === undefined ? null : carregar(cat, i));
  const [corpo, rosto, cabelo, sapato, top, bot, ac] = await Promise.all([carregar('corpo', 0), carregar('rosto', s.rosto),
    ld('cabelo', s.cabelo), ld('calcado', s.sapato), ld('top', s.top), ld('bottom', s.bottom), ld('acess', s.acess)]);
  const rgb = (lista, i) => (i === null || i === undefined ? null : lista[i]);
  const peca = (im, cat, i, cor, modo) => cor ? recolorir(im, s.genero + cat + i, cor, modo) : im;
  const pele = rgb(M.pele, s.pele);
  const bw = corpo.naturalWidth * C.esc, bh = corpo.naturalHeight * C.esc, pe = BT + bh + C.shoeD;
  const R = 880 / (pe - (BT + C.topo));      // altura fixa na tela, para o personagem nÃ£o ficar gigante
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(R, 0, 0, R, 520 - CX * R, 1220 - pe * R); ctx.imageSmoothingQuality = 'high';
  const cam = (im, w, h, dx, t) => ctx.drawImage(im, CX + dx - w / 2, t, w, h);
  const dim = (im, k = 1) => [(im.naturalWidth || im.width) * k, (im.naturalHeight || im.height) * k];
  const vestir = (im, cat, i, cor, maxW, maxH, t) => {
    const p = peca(im, cat, i, cor, 'cor');
    const [iw, ih] = dim(p), escala = Math.min(maxW / iw, maxH / ih);
    cam(p, iw * escala, ih * escala, 0, t);
  };
  cam(peca(corpo, 'corpo', 0, pele, 'pele'), bw, bh, 0, BT);
  if (sapato) {
    const [sw, sh] = dim(sapato), escalaSapato = Math.min(bw * .68 / sw, bh * .19 / sh);
    cam(sapato, sw * escalaSapato, sh * escalaSapato, 0, BT + bh - sh * escalaSapato + C.shoeD);
  }
  if (bot) vestir(bot, 'bottom', s.bottom, rgb(M.extra, s.corBottom), bw * .96, bh * .42, BT + bh * C.botF);
  if (top) vestir(top, 'top', s.top, rgb(M.extra, s.corTop), bw * .94, bh * .34, BT + bh * C.topF);
  cam(peca(rosto, 'rosto', s.rosto, pele, 'pele'), ...dim(rosto, C.faceS), 0, BT + C.faceT);
  if (cabelo) cam(peca(cabelo, 'cabelo', s.cabelo, rgb(M.corhair, s.corCabelo), 'cor'), ...dim(cabelo, C.hairS), 0, BT + C.hairT);
  if (ac) { const c = M.acess[s.acess]; cam(ac, c.w * c.s, c.h * c.s, c.dx, BT + c.t); }
  desenhando = false;
  if (refazer) { refazer = false; desenhar(); }
}

// ===== Painel ao vivo =====
const painel = document.createElement('div'); painel.id = 'painel';
const abasEl = ABAS.map((a, i) => {
  const b = document.createElement('button'); b.className = 'aba';
  b.innerHTML = `<span class="ico">${a[5]}</span><span>${a[4]}</span>`; posicionar(b, a.slice(0, 4));
  b.addEventListener('click', () => { bip(900); personagem.aba = i; montarPainel(); });
  return b;
});

function secao(titulo) { const h = document.createElement('h3'); h.textContent = titulo; painel.appendChild(h); }
// chave = campo do estado; cat = pasta das imagens (ou null para cores); lista = cores; n = quantidade
function grade(chave, { cat, cores, n, colunas, nenhum }) {
  const g = document.createElement('div'); g.className = 'grade';
  g.style.gridTemplateColumns = `repeat(${colunas},1fr)`;
  const itens = [];
  const add = (valor, conteudo, extra) => {
    const b = document.createElement('button'); b.className = 'item' + (extra || '');
    if (typeof conteudo === 'string' && conteudo.startsWith('rgb')) b.style.background = conteudo; else if (conteudo) b.append(conteudo);
    b.classList.toggle('on', personagem[chave] === valor);
    b.addEventListener('click', () => { bip(1040); personagem[chave] = valor; itens.forEach(([v, el]) => el.classList.toggle('on', v === valor)); desenhar(); });
    g.appendChild(b); itens.push([valor, b]);
  };
  if (nenhum) add(null, document.createTextNode('ðŸš«'), cores ? ' cor' : '');
  for (let i = 0; i < n; i++) {
    if (cores) { const [r, gg, b] = cores[i]; add(i, `rgb(${r},${gg},${b})`, ' cor'); }
    else { const im = new Image(); im.src = base() + cat + '/' + i + '.png'; im.loading = 'lazy'; add(i, im); }
  }
  painel.appendChild(g);
}
function montarPainel() {
  if (!M) return;
  abasEl.forEach((b, i) => b.classList.toggle('on', i === personagem.aba));
  painel.innerHTML = ''; painel.scrollTop = 0;
  const gb = document.createElement('div'); gb.className = 'generos';
  [['ðŸ‘© MULHER', 0], ['ðŸ‘¨ HOMEM', 1]].forEach(([txt, g]) => {
    const b = document.createElement('button'); b.className = 'gen' + (personagem.genero === g ? ' on' : ''); b.textContent = txt;
    b.addEventListener('click', () => { if (personagem.genero === g) return; bip(900); personagem = { ...personagem, genero: g, ...padraoG() }; M = MS[g]; montarPainel(); desenhar(); });
    gb.appendChild(b);
  });
  painel.appendChild(gb);
  switch (personagem.aba) {
    case 0:
      secao('ESTILO DE CABELO'); grade('cabelo', { cat: 'cabelo', n: M.cabelo.length, colunas: 7, nenhum: true });
      secao('COR DO CABELO'); grade('corCabelo', { cores: M.corhair, n: M.corhair.length, colunas: 10, nenhum: true });
      secao('ACESSÃ“RIOS DE CABELO'); grade('acess', { cat: 'acess', n: M.acess.length, colunas: 7, nenhum: true }); break;
    case 1:
      const tr = document.createElement('button'); tr.className = 'tirar'; tr.textContent = 'ðŸš« TIRAR TODA A ROUPA';
      tr.addEventListener('click', () => { bip(500); Object.assign(personagem, { top: null, bottom: null, sapato: null }); montarPainel(); desenhar(); });
      painel.appendChild(tr);
      secao('PARTE DE CIMA'); grade('top', { cat: 'top', n: M.top.length, colunas: 7, nenhum: true });
      secao('PARTE DE BAIXO'); grade('bottom', { cat: 'bottom', n: M.bottom.length, colunas: 7, nenhum: true });
      secao('CALÃ‡ADOS'); grade('sapato', { cat: 'calcado', n: M.calcado.length, colunas: 7, nenhum: true }); break;
    case 2:
      secao('ACESSÃ“RIOS'); grade('acess', { cat: 'acess', n: M.acess.length, colunas: 7, nenhum: true }); break;
    case 3:
      secao('TOM DE PELE'); grade('pele', { cores: M.pele, n: M.pele.length, colunas: 10, nenhum: true });
      secao('EXPRESSÃƒO'); grade('rosto', { cat: 'rosto', n: M.rosto.length, colunas: 6 }); break;
    case 4:
      secao('COR DA PARTE DE CIMA'); grade('corTop', { cores: M.extra, n: M.extra.length, colunas: 10, nenhum: true });
      secao('COR DA PARTE DE BAIXO'); grade('corBottom', { cores: M.extra, n: M.extra.length, colunas: 10, nenhum: true }); break;
  }
}

// ===== Montagem da tela de personalizar =====
telaPers.append(canvas, painel, ...abasEl);
const plat = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
plat.setAttribute('class', 'plataforma'); plat.setAttribute('viewBox', `0 0 ${W} ${H}`);
plat.innerHTML = `<ellipse cx="350" cy="792" rx="262" ry="58" fill="#e4a7fd" stroke="#b57af8" stroke-width="5"/>
  <ellipse cx="350" cy="790" rx="222" ry="44" fill="#f8e0fd" stroke="#cb8dfb" stroke-width="4"/>
  <ellipse cx="350" cy="790" rx="190" ry="35" fill="#cfc0fd" stroke="#ac7af8" stroke-width="4"/>`;
telaPers.insertBefore(plat, canvas);
VOLTAR.forEach(r => criarZona(telaPers, r, 'Voltar', () => irPara('inicial')));
criarZona(telaPers, CONFIRMAR, 'Confirmar', async () => {
  await salvarPersonagem(); mostrarAviso('Personagem salvo!'); setTimeout(() => irPara('inicial'), 700);
});

// ===== Seleção de dificuldade e música =====
let dificuldadeEscolhida = 'normal', musicaEscolhida = 0;
const MAPAS_FASES = {
  facil: { nome:'FÁCIL', arquivo:'mapa-cenario.svg' },
  normal: { nome:'NORMAL', arquivo:null },
  dificil: { nome:'DIFÍCIL', arquivo:'mapa_dificil.png' }
};
function montarMapaFases() {
  const mapa = MAPAS_FASES[dificuldadeEscolhida];
  const mapaNormal = dificuldadeEscolhida === 'normal';
  const mapaDificil = dificuldadeEscolhida === 'dificil';
  telaFases.classList.toggle('mapa-normal-ativo', mapaNormal);
  telaFases.classList.remove('mapa-dificil-pendente');
  telaFases.style.backgroundImage = mapaNormal || mapaDificil ? 'none' : 'url("img/' + encodeURIComponent(mapa.arquivo) + '")';
  const iniciarMapa = document.querySelector('.mapa-iniciar');
  iniciarMapa.disabled = false;
  telaFases.querySelector('.mapa-titulo').textContent = 'MAPA ' + mapa.nome;
}
document.querySelector('.mapa-voltar').addEventListener('click', () => { bip(650); irPara('config-dificuldade'); });
document.querySelector('.mapa-iniciar').addEventListener('click', () => {
  bip(1040); Corrida.configurar(dificuldadeEscolhida, musicaEscolhida); irPara('jogo');
});
document.querySelector('.mapa-musica').addEventListener('click', () => { bip(820); irPara('config-musica'); });
document.querySelectorAll('[data-dificuldade]').forEach(botao => botao.addEventListener('click', () => {
  dificuldadeEscolhida = botao.dataset.dificuldade;
  telaConfig.querySelectorAll('[data-dificuldade]').forEach(b => b.classList.toggle('selecionada', b === botao));
  bip(880);
  Corrida.configurar(dificuldadeEscolhida, musicaEscolhida); irPara('jogo');
}));
const MUSICAS_CARROSSEL = [
  { nome:'Candy Pop - TWICE', disco:'Moldura Doce Candy Pop do TWICE.png', emblema:'Logo Kawaii Candy Pop com Morangos.png', alt:'Candy Pop, TWICE', tema:'twice' },
  { nome:'APT - ROSÉ & Bruno Mars', disco:'discoapt.png', emblema:'Emblema Kawaii APT com Corações e Brilhos.png', alt:'APT, ROSÉ e Bruno Mars', tema:'rosa' },
  { nome:'Undertale', disco:'Moldura Kawaii de Undertale (1).png', emblema:'Logo Pixel de Undertale com Doces.png', alt:'Undertale Soundtrack', tema:'undertale' },
  { nome:'Beyond the Way - Vivid BAD SQUAD', disco:'Emblema Neon Além do Caminho.png', emblema:'Logo Doce Além do Caminho.png', alt:'Beyond the Way, Vivid BAD SQUAD', tema:'rosa' },
  { nome:'Giga - Bring It On', disco:'Medalhão Cósmico de Corações e Estrelas.png', emblema:'Emblema Giga de Doces Pastel.png', alt:'Giga, Bring It On', tema:'azul' },
  { nome:'Bring It On - Giga (Anime)', disco:'Moldura Kawaii Amarela com Heróis Anime.webp', emblema:'Adesivo Kawaii Bring It On Giga.png', alt:'Bring It On, Giga', tema:'amarela' }
];
const molduraMusica = document.getElementById('moldura-musica');
const logoMusica = document.getElementById('logo-musica');
const confirmarMusica = document.getElementById('confirmar-musica');
let transicaoMusicaAtiva = false;
function atualizarArteMusical(indice) {
  musicaEscolhida = (indice + MUSICAS_CARROSSEL.length) % MUSICAS_CARROSSEL.length;
  const faixa = MUSICAS_CARROSSEL[musicaEscolhida];
  molduraMusica.src = 'img/' + encodeURIComponent(faixa.disco) + '?v=20261129-carousel-transition';
  molduraMusica.alt = faixa.alt;
  logoMusica.src = 'img/' + encodeURIComponent(faixa.emblema) + '?v=20261129-carousel-transition';
  logoMusica.alt = faixa.alt;
  confirmarMusica.setAttribute('aria-label', `Selecionar ${faixa.nome}`);
  telaConfig.classList.toggle('tema-rosa', faixa.tema === 'rosa');
  telaConfig.classList.toggle('musica-undertale', faixa.tema === 'undertale');
  telaConfig.classList.toggle('musica-amarela', faixa.tema === 'amarela');
}
function mostrarMusica(indice, direcao = 1) {
  if (transicaoMusicaAtiva) return;
  const proximoIndice = (indice + MUSICAS_CARROSSEL.length) % MUSICAS_CARROSSEL.length;
  if (!window.gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    atualizarArteMusical(proximoIndice); bip(820); return;
  }
  transicaoMusicaAtiva = true;
  telaConfig.style.pointerEvents = 'none';
  const seletores = '#disco-musica,#confirmar-musica,#dica-musica,.seta-musica,.config-voltar';
  const novos = telaConfig.querySelectorAll(seletores);
  const antigos = document.createElement('div');
  antigos.className = 'transicao-musica-saindo';
  const fundoAntigo = document.createElement('div');
  fundoAntigo.className = 'transicao-musica-fundo';
  fundoAntigo.style.background = getComputedStyle(document.getElementById('fundo-musica')).background;
  antigos.appendChild(fundoAntigo);
  telaConfig.querySelectorAll(seletores).forEach(original => {
    const copia = original.cloneNode(true);
    const estilo = getComputedStyle(original);
    copia.style.color = estilo.color;
    copia.style.background = estilo.background;
    copia.style.boxShadow = estilo.boxShadow;
    copia.style.borderColor = estilo.borderColor;
    antigos.appendChild(copia);
  });
  telaConfig.appendChild(antigos);
  atualizarArteMusical(proximoIndice);
  const fundoNovo = document.getElementById('fundo-musica');
  gsap.set(novos, { x:direcao * 90, opacity:0 });
  gsap.set(fundoNovo, { opacity:0 });
  gsap.timeline({ onComplete:() => {
    antigos.remove();
    telaConfig.style.pointerEvents = '';
    transicaoMusicaAtiva = false;
  }})
    .to(antigos.querySelectorAll(seletores), { x:-direcao * 90, opacity:0, duration:.48, stagger:.025, ease:'power2.in' }, 0)
    .to(fundoAntigo, { opacity:0, duration:.42, ease:'power1.in' }, 0)
    .to(novos, { x:0, opacity:1, duration:.48, stagger:.025, ease:'power3.out' }, 0)
    .to(fundoNovo, { opacity:1, duration:.42, ease:'power2.out' }, 0);
  bip(820);
}document.getElementById('seta-musica-anterior').addEventListener('click', () => mostrarMusica(musicaEscolhida - 1, -1));
document.getElementById('seta-musica-proxima').addEventListener('click', () => mostrarMusica(musicaEscolhida + 1, 1));
function animarHoverLogo(ativo) {
  if (!window.gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.to(confirmarMusica, { scale:ativo ? 1.06 : 1, rotationZ:ativo ? 1.2 : 0, filter:ativo ? 'brightness(1.08) drop-shadow(0 10px 12px rgba(24,83,143,.35))' : 'drop-shadow(0 4px 7px rgba(24,83,143,.18))', duration:ativo ? .24 : .2, ease:ativo ? 'back.out(2)' : 'power2.out', overwrite:'auto' });
}
function moverComCursor(e) {
  if (atual !== 'config-musica' || transicaoCinemaAtiva || e.pointerType !== 'mouse' || !window.gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const caixa = telaConfig.getBoundingClientRect();
  const x = ((e.clientX - caixa.left) / caixa.width - .5) * 2;
  const y = ((e.clientY - caixa.top) / caixa.height - .5) * 2;
  gsap.to('#fundo-musica, .transicao-musica-fundo', { x:-x * 14, y:-y * 9, scale:1.1, duration:.46, ease:'power2.out', overwrite:'auto' });
  if (transicaoMusicaAtiva) return;
  gsap.to('#disco-musica', { x:x * 13, y:y * 9, rotationY:x * 4, rotationX:-y * 3, duration:.34, ease:'power2.out', overwrite:'auto' });
  gsap.to(confirmarMusica, { x:-x * 9, y:-y * 6, rotationY:-x * 2.5, rotationX:y * 1.8, duration:.4, ease:'power2.out', overwrite:'auto' });
}
function recentralizarComCursor() {
  if (!window.gsap || window.matchMedia('(prefers-reduced-motion: reduce)').matches || transicaoCinemaAtiva) return;
  gsap.to('#fundo-musica, .transicao-musica-fundo', { x:0, y:0, scale:1.08, duration:.55, ease:'power3.out', overwrite:'auto' });
  if (transicaoMusicaAtiva) return;
  gsap.to('#disco-musica', { x:0, y:0, rotationX:0, rotationY:0, duration:.48, ease:'power3.out', overwrite:'auto' });
  gsap.to(confirmarMusica, { x:0, y:0, rotationX:0, rotationY:0, duration:.48, ease:'power3.out', overwrite:'auto' });
}
telaConfig.addEventListener('pointermove', moverComCursor);
telaConfig.addEventListener('pointerleave', recentralizarComCursor);
confirmarMusica.addEventListener('pointerenter', () => animarHoverLogo(true));
confirmarMusica.addEventListener('pointerleave', () => animarHoverLogo(false));
confirmarMusica.addEventListener('focus', () => animarHoverLogo(true));
confirmarMusica.addEventListener('blur', () => animarHoverLogo(false));
confirmarMusica.addEventListener('click', () => {
  if (window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.timeline({ onComplete:() => irPara('config-dificuldade') })
      .to(confirmarMusica, { scale:.94, duration:.09, ease:'power2.in' })
      .to(confirmarMusica, { scale:1.07, duration:.16, ease:'back.out(2)' })
      .to(confirmarMusica, { scale:1, duration:.12, ease:'power2.out' });
  } else irPara('config-dificuldade');
});document.querySelector('.config-voltar').addEventListener('click', () => { bip(650);
  if (atual === 'config-musica') irPara('inicial'); else if (atual === 'config-dificuldade') irPara('config-musica'); else irPara('inicial');
});

// ===== Teclado =====
document.addEventListener('keydown', (e) => {
  if (atual === 'inicial') {
    if (e.key === 'ArrowDown') { idxInicio = (idxInicio + 1) % 3; marcarInicio(); bip(660); }
    else if (e.key === 'ArrowUp') { idxInicio = (idxInicio + 2) % 3; marcarInicio(); bip(660); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); botoesInicio[idxInicio].click(); }
  } else if (atual === 'config-musica' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); mostrarMusica(musicaEscolhida + (e.key === 'ArrowRight' ? 1 : -1), e.key === 'ArrowRight' ? 1 : -1); } else if (atual === 'jogo') Corrida.tecla(e); else if (e.key === 'Escape' && (atual.startsWith('config-') || atual === 'mapa-fases')) { if (atual === 'config-musica') irPara('inicial'); else if (atual === 'config-dificuldade') irPara('config-musica'); else if (atual === 'mapa-fases') irPara('config-dificuldade'); else irPara('inicial'); }
  else if (e.key === 'Escape') irPara('inicial');
});

// ===== InÃ­cio =====
// As peÃ§as em camadas foram substituÃ­das pela seleÃ§Ã£o de personagens completos.







