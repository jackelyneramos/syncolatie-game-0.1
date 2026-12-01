// ===== Mapa de corrida rítmica (arte e música originais, feitas em código) =====
const Corrida = (() => {
  const cv = document.getElementById('cv-jogo'), g = cv.getContext('2d'), videoJogo = document.getElementById('video-jogo');
  const CW = 1672, CH = 941, FLOOR = 650, HITX = 520, PX = 270, VEL = 780;
  const videoBoss = document.getElementById('video-boss');
  const ANTECEDENCIA_VISIVEL = (CW + 90 - HITX) / VEL;
  const TEMPO_CHEGADA_NOTA = (HITX + 90) / VEL;
  const formNomeRanking = document.getElementById('form-nome-ranking');
  const nomePartida = document.getElementById('nome-partida');
  const botaoSalvarRanking = formNomeRanking.querySelector('button');
  const RAIO_ALVO = 36;
  const ALTURAS_ALVO = [FLOOR - 18, 350];
  const CORES_ALVO = ['#72d9ff', '#ffc24d'];
  const CORES_RASTRO_DOCES = ['#ff1688', '#00dcff', '#ffd400', '#9f2bff', '#42f000', '#ff5c18'];

  const ARQUIVOS_FAIXAS_ANALISADAS = new Map([
    [0, "TWICE「Candy Pop」Dance Practice ver. - TWICE JAPAN OFFICIAL YouTube Channel.mp3"],
    [1, 'apt.mp3'],
    [2, "068. Death By Glamour (UNDERTALE Soundtrack) - Toby Fox - Toby Fox (1).mp3"],
    [3, 'beyondtheway.mp3'],
    [4, "＋♂ - Giga.mp3"],
    [5, 'bringiton.mp3']
  ]);
  function usarFaixaAnalisada() { return ['facil','normal','dificil'].includes(dificuldadeJogo) && ARQUIVOS_FAIXAS_ANALISADAS.has(musicaJogo); }
  function usarPadraoBringItOn() { return usarFaixaAnalisada(); }
  function alturasAlvo() { return musicaJogo === 5 && usarFaixaAnalisada() ? [FLOOR + 5, 278] : ALTURAS_ALVO; }
  function corAlvo(lane) { return musicaJogo === 5 && usarFaixaAnalisada() ? (lane ? '#ffc62f' : '#58dcff') : CORES_ALVO[lane]; }
  function indiceDoBixinho(n) { return Math.abs(Math.floor((n.notaT ?? n.t) * 3 + n.lane)) % Math.max(1, spritesIngredientes.length); }
  function corDoBixinho(n) { return CORES_RASTRO_DOCES[indiceDoBixinho(n) % CORES_RASTRO_DOCES.length]; }
  function alturaAlvo(lane, t) {
    return alturasAlvo()[lane] + Math.sin(t * 5 + lane * Math.PI) * (lane ? 14 : 9);
  }
  const ultimoAcertoPorFaixa = [-Infinity, -Infinity];
  const INGREDIENTES_ANTES_DO_BOSS = 14;
  const INTERVALO_ATAQUE_BOSS = 3.35, INTERVALO_MINIMO_BOSS = 2.25, ACELERACAO_POR_DESVIO = .22;
  const BPM = 128, SPB = 60 / BPM; let JAN = 0.14, PERF = 0.07, dificuldadeJogo = 'normal', musicaJogo = 0;
  const PADROES = [ [[0,0],[2,0]], [[0,0],[1,0],[2,0],[3,0]], [[0,0],[1,1],[2,0],[3,1]],
    [[0,0],[1,0],[1.5,1],[2,0],[3,1],[3.5,1]], [[0,1],[.5,0],[1,1],[2,0],[2.5,1],[3,0]],
    [[0,0],[.5,0],[1,0],[1.5,1],[2,1],[2.5,0],[3,0],[3.5,1]] ];
  const SEQ = [0,0,1,1,2,2,3,3,1,2,4,4,3,5,4,5,2,3,4,5,1,1,5,5,4,4,3,5,5,5,5,1];
  let FIM = (4 + SEQ.length * 4) * SPB + 1.5;

  let ac, T0, rodando = false, pausado = false, fimTela = null, auto = false, raf = 0, timer = 0, proxStep = 0, pontuacaoRegistrada = false, faixaJogador = 0, inicioPuloBoss = -9;
  let faixaAnalisada = null, batidasAnalisadas = [], periodoAnalisado = .5, fonteFaixaAnalisada = null, faixaAnalisadaTocando = false;
  const cacheFaixasAnalisadas = new Map(), promessasFaixasAnalisadas = new Map();
  let rastroAtivo = null, animacaoSoltarRastro = null, primeiraNotaPendente = 0;
  let notas, efeitos, popups, placar, bgPronto, plataformaJogo = null, mapaCarregado = false, poses = null, posesId = '', hurtT = -9, ataque = { t: -9, lane: 0 };
  let spriteScore = null, spriteVida = null, spritePausa = null, spriteCombo = null, spritePonteChocolate = null, spritePonteDificil = null, spriteJanelasChocolate = null, spriteVidaChocolate = null, spriteJanelasDificil = null, spriteVidaDificil = null, spritesIngredientes = [], spritesOverlay = {};
  let bossSprites = { idle:[], dano:[], derrota:[], ataque:[], pulo:[] }, poderesBoss = {}, spriteVidaBoss = null, boss = null, tirosBoss = [];
  const PERSONAGENS = {
    jacky: { pasta: 'jacky_sprites_png/quadro_uniforme', prefixo: 'jacky', idle: 1, run: [15, 16, 18, 20], kick: 22, hurt: 8, jump: 16 },
    chocospeed: { pasta: 'ChocoSpeed_sprites_png', prefixo: 'chocospeed', idle: 1, run: [8, 9, 10, 11], kick: 20, hurt: 32, jump: 15 },
    champie: {
      diretorio: 'img', pasta: 'sprites_transparentes', prefixo: 'sprite',
      idle: 1, run: [1, 2, 3, 4], kick: 22, hurt: 11, jump: 35,
      animacoes: {
        idle: [1, 14, 31, 32], run: [1, 2, 3, 4, 5, 6, 7],
        kick: [18, 19, 21, 22, 23, 24, 25, 26, 33, 34],
        hurt: [11, 12, 13, 27, 28], jump: [8, 9, 10, 17, 20, 29, 30, 35],
        sleep: [15, 16]
      }
    }
  };
  function carregarImagemPose(cfg, n) {
    return new Promise(resolve => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      const nome = cfg.prefixo + '_' + String(n).padStart(2, '0') + '.png';
      const pasta = cfg.pasta.split('/').map(encodeURIComponent).join('/');
      im.src = (cfg.diretorio || 'img/personagem') + '/' + pasta + '/' + nome + '?v=20261201-champie-transparent';
    });
  }
  function prepararPose(im) {
    if (!im) return null;
    const bruto = document.createElement('canvas'); bruto.width = im.naturalWidth; bruto.height = im.naturalHeight;
    const bx = bruto.getContext('2d', { willReadFrequently: true }); bx.drawImage(im, 0, 0);
    const px = bx.getImageData(0, 0, bruto.width, bruto.height).data, w = bruto.width, h = bruto.height;
    const visto = new Uint8Array(w * h), fila = new Int32Array(w * h);
    let melhor = null;
    for (let inicio = 0; inicio < w * h; inicio++) {
      if (visto[inicio] || px[inicio * 4 + 3] < 32) continue;
      let ini = 0, fim = 0, minX = w, minY = h, maxX = 0, maxY = 0;
      visto[inicio] = 1; fila[fim++] = inicio;
      while (ini < fim) {
        const p = fila[ini++], x = p % w, y = (p / w) | 0;
        minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
          const q = ny * w + nx;
          if (!visto[q] && px[q * 4 + 3] >= 32) { visto[q] = 1; fila[fim++] = q; }
        }
      }
      if (!melhor || fim > melhor.area) melhor = { minX, minY, maxX, maxY, area: fim };
    }
    if (!melhor) return im;
    const pad = 3, sx = Math.max(0, melhor.minX - pad), sy = Math.max(0, melhor.minY - pad);
    const sw = Math.min(w - sx, melhor.maxX - melhor.minX + 1 + pad * 2), sh = Math.min(h - sy, melhor.maxY - melhor.minY + 1 + pad * 2);
    const frame = document.createElement('canvas'); frame.width = 360; frame.height = 330;
    const ctx = frame.getContext('2d'), escala = Math.min(330 / sh, 350 / sw), dw = sw * escala, dh = sh * escala;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bruto, sx, sy, sw, sh, (frame.width - dw) / 2, frame.height - dh, dw, dh);
    return frame;
  }
  function prepararQuadroBoss(im) {
    if (!im) return null;
    const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
    const src = document.createElement('canvas'); src.width = w; src.height = h;
    const sx = src.getContext('2d', { willReadFrequently:true }); sx.drawImage(im, 0, 0);
    const pixels = sx.getImageData(0, 0, w, h).data;
    let minX=w, minY=h, maxX=-1, maxY=-1;
    for (let y=0; y<h; y++) for (let x=0; x<w; x++) if (pixels[(y*w+x)*4+3] > 18) { minX=Math.min(minX,x); minY=Math.min(minY,y); maxX=Math.max(maxX,x); maxY=Math.max(maxY,y); }
    if (maxX < minX) return im;
    const pad=4; minX=Math.max(0,minX-pad); minY=Math.max(0,minY-pad); maxX=Math.min(w-1,maxX+pad); maxY=Math.min(h-1,maxY+pad);
    const sw=maxX-minX+1, sh=maxY-minY+1, frame=document.createElement('canvas'); frame.width=220; frame.height=220;
    const ctx=frame.getContext('2d'), scale=Math.min(194/sw,194/sh), dw=sw*scale, dh=sh*scale;
    ctx.imageSmoothingEnabled=true; ctx.imageSmoothingQuality='high';
    ctx.drawImage(im,minX,minY,sw,sh,(220-dw)/2,214-dh,dw,dh);
    return frame;
  }
  function carregarPoses() {
    const id = localStorage.getItem('personagemEscolhido') || 'jacky';
    if (poses && posesId === id) return Promise.resolve();
    const cfg = PERSONAGENS[id] || PERSONAGENS.jacky;
    const quadrosAnimados = Object.values(cfg.animacoes || {}).flat();
    const numeros = [...new Set([cfg.idle, ...cfg.run, cfg.kick, cfg.hurt, cfg.jump, ...quadrosAnimados])];
    return Promise.all(numeros.map(async n => [n, prepararPose(await carregarImagemPose(cfg, n))])).then(carregadas => {
      const frames = Object.fromEntries(carregadas.filter(([, im]) => im));
      const idle = frames[cfg.idle] || Object.values(frames)[0];
      if (!idle) { poses = null; return; }
      poses = {
        idle,
        run0: frames[cfg.run[0]] || idle, run1: frames[cfg.run[1]] || idle,
        run2: frames[cfg.run[2]] || idle, run3: frames[cfg.run[3]] || idle,
        kick: frames[cfg.kick] || idle, hurt: frames[cfg.hurt] || idle, jump: frames[cfg.jump] || idle,
        animacoes: Object.fromEntries(Object.entries(cfg.animacoes || {}).map(([nome, ids]) => [nome, ids.map(id => frames[id]).filter(Boolean)]))
      };
      posesId = id;
    });
  }

  function novoJogo() {
    notas = []; efeitos = []; popups = []; tirosBoss = []; boss = { ativo:false, ingredientesDerrotados:0, hp:18, hpVisual:18, hpMax:18, derrotadoEm:null, proximoDano:-1, proximoAtaque:0, intervaloAtaque:INTERVALO_ATAQUE_BOSS, dispararEm:0, lane:0, posicao:0, desvioDe:0, desvioAte:-1, desvioInicio:-1, desvioAnim:null, puloValor:null, avisoAte:0, avisoEscala:1, ataqueInicio:-1, ultimoTiro:-1, xAtual:1250, yAtual:510 };
    primeiraNotaPendente = 0;
    FIM = (4 + SEQ.length * 4) * SPB + 1.5;
    if (usarFaixaAnalisada() && faixaAnalisada && batidasAnalisadas.length) {
      notas = [];
      const tempoDeChegada = TEMPO_CHEGADA_NOTA;
      if (dificuldadeJogo !== 'facil') {
        const proporcaoContratempos = dificuldadeJogo === 'dificil' ? .72 : .2;
        const batidasElegiveis = batidasAnalisadas.map((b, i) => ({ b, i }))
          .filter(({ b }) => b.t < faixaAnalisada.duration - 2 && b.tContratempo < faixaAnalisada.duration - 2);
        const contratempoSelecionado = new Set(batidasElegiveis
          .filter(({ b, i }) => b.intensidadeContratempo > 0
            && b.intensidadeContratempo >= .2 * b.intensidade
            && b.tContratempo - b.t >= .12
            && (batidasAnalisadas[i + 1]?.t ?? Infinity) - b.tContratempo >= .12)
          .sort((a, b) => b.b.intensidadeContratempo - a.b.intensidadeContratempo)
          .slice(0, Math.floor(batidasElegiveis.length * proporcaoContratempos)).map(({ i }) => i));
        const indicesDuplos = dificuldadeJogo === 'dificil'
          ? new Set([...batidasElegiveis].sort((a, b) => b.b.intensidade - a.b.intensidade)
            .slice(0, Math.floor(batidasElegiveis.length * .16)).map(({ i }) => i))
          : new Set();
        const eventos = [];
        batidasAnalisadas.forEach((batida, i) => {
          if (batida.t < faixaAnalisada.duration - .5) eventos.push({ t:batida.t, intensidade:batida.intensidade, dupla:dificuldadeJogo === 'dificil' && indicesDuplos.has(i), indice:i, contratempo:false });
          if (contratempoSelecionado.has(i)) eventos.push({ t:batida.tContratempo, intensidade:batida.intensidadeContratempo, dupla:false, indice:i, contratempo:true });
        });
        eventos.sort((a, b) => a.t - b.t);
        let semente = ((Math.floor(faixaAnalisada.duration * 1000) ^ Math.floor(eventos.length * 7919)) >>> 0) || 0x6d2b79f5;
        let ultimaFaixa = -1, repeticoesFaixa = 0;
        const sortearFaixa = () => { semente ^= semente << 13; semente ^= semente >>> 17; semente ^= semente << 5; return (semente >>> 0) & 1; };
        for (const evento of eventos) {
          let lane = dificuldadeJogo === 'dificil' ? sortearFaixa() : evento.contratempo ? 1 - evento.indice % 2 : evento.indice % 2;
          if (dificuldadeJogo === 'dificil' && lane === ultimaFaixa && repeticoesFaixa >= 2) lane = 1 - lane;
          if (evento.dupla) {
            notas.push({ t:evento.t + tempoDeChegada, lane:0, feito:false, dupla:true });
            notas.push({ t:evento.t + tempoDeChegada, lane:1, feito:false, dupla:true });
            ultimaFaixa = lane; repeticoesFaixa = 0;
          } else {
            notas.push({ t:evento.t + tempoDeChegada, lane, feito:false });
            repeticoesFaixa = lane === ultimaFaixa ? repeticoesFaixa + 1 : 1;
            ultimaFaixa = lane;
          }
        }
      } else {
        let lane = 0;
        const batidasJogaveis = batidasAnalisadas.filter(b => b.t < faixaAnalisada.duration - .5);
        for (let i = 0; i < batidasJogaveis.length; i += 2) {
          const primeira = batidasJogaveis[i], segunda = batidasJogaveis[i + 1];
          const batida = segunda && segunda.intensidade > primeira.intensidade * 1.5 ? segunda : primeira;
          notas.push({ t:batida.t + tempoDeChegada, lane, feito:false });
          lane = 1 - lane;
        }
      }
      const maxEnergia = Math.max(...batidasAnalisadas.map(b => b.energia), .001);
      const maxOnset = Math.max(...batidasAnalisadas.map(b => b.intensidade), .001);
      const quantidadeRastros = dificuldadeJogo === 'dificil'
        ? Math.max(12, Math.min(26, Math.floor(faixaAnalisada.duration / 8)))
        : Math.max(6, Math.min(14, Math.floor(faixaAnalisada.duration / 14)));
      const intervaloRastros = faixaAnalisada.duration / (quantidadeRastros + 1);
      const duracaoRastro = Math.min(2.4, Math.max(1.8, periodoAnalisado * 4.2));
      const rastrosCriados = [];
      const candidatosRastro = batidasAnalisadas.filter(b => b.t < faixaAnalisada.duration - duracaoRastro - 1);
      for (let i = 0; i < quantidadeRastros; i++) {
        const alvoTempo = intervaloRastros * (i + 1);
        const janela = Math.min(2.5, intervaloRastros / 3);
        const avaliar = b => b.intensidade / maxOnset + .35 * b.energia / maxEnergia - .25 * Math.abs(b.t - alvoTempo) / janela;
        const anterior = rastrosCriados.at(-1);
        const escolhido = candidatosRastro
          .filter(b => Math.abs(b.t - alvoTempo) <= janela
            && (!anterior || b.t + tempoDeChegada >= anterior.t + anterior.duracao + .35))
          .sort((a, b) => avaliar(b) - avaliar(a))[0];
        if (!escolhido) continue;
        const t = escolhido.t + tempoDeChegada, lane = rastrosCriados.length % 2;
        if (dificuldadeJogo !== 'dificil') notas = notas.filter(n => n.t < t - .12 || n.t > t + duracaoRastro + .12);
        const rastro = { t, lane, duracao:duracaoRastro, feito:false };
        notas.push(rastro); rastrosCriados.push(rastro);
      }
      if (dificuldadeJogo === 'dificil') {
        const remover = new Set(), duplosResolvidos = new Set();
        for (const rastro of rastrosCriados) for (const nota of notas) {
          if (nota.duracao || nota.t < rastro.t - JAN || nota.t > rastro.t + rastro.duracao) continue;
          if (!nota.dupla) { nota.lane = 1 - rastro.lane; continue; }
          if (duplosResolvidos.has(nota.t)) continue;
          duplosResolvidos.add(nota.t);
          const par = notas.filter(n => !n.duracao && n.dupla && n.t === nota.t);
          const manter = par.find(n => n.lane !== rastro.lane) || par[0];
          if (manter) {
            manter.lane = 1 - rastro.lane; manter.dupla = false;
            for (const duplicata of par) if (duplicata !== manter) remover.add(duplicata);
          }
        }
        if (remover.size) notas = notas.filter(n => !remover.has(n));
      }

      FIM = dificuldadeJogo === 'dificil' ? faixaAnalisada.duration + tempoDeChegada + .35 : faixaAnalisada.duration + tempoDeChegada + 1.5;
    } else {
      SEQ.forEach((p, bar) => PADROES[p].forEach(([b, lane], i) => { if (dificuldadeJogo === 'facil' && (i + bar) % 6 === 5) return; const t = (4 + bar * 4 + b) * SPB; notas.push({ t, lane, feito: false }); if (dificuldadeJogo === 'dificil' && i % 2 === 1 && t + SPB / 2 < (4 + SEQ.length * 4) * SPB) notas.push({ t: t + SPB / 2, lane: 1 - lane, feito: false }); }));
    }
    notas.sort((a, b) => a.t - b.t);
    placar = { score: 0, combo: 0, maxCombo: 0, hp: 250, fever: 0, perfect: 0, great: 0, miss: 0 };
    fimTela = null; pausado = false; proxStep = 0; pontuacaoRegistrada = false; hurtT = -9; ataque = { t: -9, lane: 0 }; faixaJogador = 0; inicioPuloBoss=-9; rastroAtivo=null; animacaoSoltarRastro=null;
    ultimoAcertoPorFaixa.fill(-Infinity);
  }
  let sessaoVideoBoss = 0;

  function esconderVideoBoss() {
    sessaoVideoBoss++;
    videoBoss.classList.remove('visivel');
    videoBoss.pause();
  }

  async function mostrarVideoBoss() {
    const sessao = ++sessaoVideoBoss;
    try {
      videoBoss.currentTime = 0;
      await videoBoss.play();
    } catch {
      return;
    }
    const revelar = () => {
      if (sessao === sessaoVideoBoss) videoBoss.classList.add('visivel');
    };
    if (videoBoss.requestVideoFrameCallback) videoBoss.requestVideoFrameCallback(revelar);
    else revelar();
  }

  videoBoss.addEventListener('transitionend', e => {
    if (e.propertyName === 'opacity' && videoBoss.classList.contains('visivel')) videoJogo.pause();
  });

  const tempo = () => ac.currentTime - T0;

  function detectarBatidas(buffer) {
    const a = buffer.getChannelData(0), b = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : a;
    const passo = Math.max(1, Math.floor(buffer.sampleRate / 100)), quadros = Math.floor(buffer.length / passo);
    const energia = new Float32Array(quadros), onset = new Float32Array(quadros);
    let anterior = 0;
    for (let i = 0; i < quadros; i++) {
      const inicio = i * passo, fim = Math.min(inicio + passo, buffer.length);
      let soma = 0;
      for (let j = inicio; j < fim; j++) { const amostra = (a[j] + b[j]) * .5; soma += amostra * amostra; }
      energia[i] = Math.sqrt(soma / Math.max(1, fim - inicio));
      onset[i] = Math.max(0, energia[i] - anterior * .92);
      anterior = energia[i];
    }
    const minLag = 34, maxLag = 86;
    let melhorLag = 50, melhorCorrelacao = -Infinity;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let soma = 0, aa = 0, bb = 0;
      for (let i = lag; i < quadros; i++) { const x = onset[i], y = onset[i - lag]; soma += x * y; aa += x * x; bb += y * y; }
      const correlacao = soma / Math.sqrt((aa || 1) * (bb || 1));
      if (correlacao > melhorCorrelacao) { melhorCorrelacao = correlacao; melhorLag = lag; }
    }
    let melhorFase = 0, melhorPontuacao = -Infinity;
    for (let fase = 0; fase < melhorLag; fase++) {
      let pontuacao = 0;
      for (let i = fase; i < quadros; i += melhorLag) {
        pontuacao += Math.max(onset[Math.max(0, i - 1)], onset[i], onset[Math.min(quadros - 1, i + 1)]);
      }
      if (pontuacao > melhorPontuacao) { melhorPontuacao = pontuacao; melhorFase = fase; }
    }
    const duracaoQuadro = passo / buffer.sampleRate, batidas = [];
    for (let i = melhorFase; i < quadros; i += melhorLag) {
      let pico = i, somaEnergia = 0, amostras = 0;
      for (let j = Math.max(0, i - 3); j <= Math.min(quadros - 1, i + 3); j++) {
        if (onset[j] > onset[pico]) pico = j;
      }
      for (let d = 0; d < melhorLag && i + d < quadros; d++) { somaEnergia += energia[i + d]; amostras++; }
      const meio = i + Math.floor(melhorLag / 2);
      let indiceContratempo = meio, intensidadeContratempo = 0;
      for (let d = -7; d <= 7; d++) {
        const candidato = Math.max(0, Math.min(quadros - 1, meio + d));
        if (onset[candidato] > intensidadeContratempo) { intensidadeContratempo = onset[candidato]; indiceContratempo = candidato; }
      }
      batidas.push({
        t:pico * duracaoQuadro, intensidade:onset[pico], energia:somaEnergia / Math.max(1, amostras),
        tContratempo:indiceContratempo * duracaoQuadro, intensidadeContratempo
      });
    }
    return batidas;
  }
  function primeiraMetadeDoAudio(buffer) {
    const comprimento = Math.max(1, Math.floor(buffer.length / 2));
    const trecho = ac.createBuffer(buffer.numberOfChannels, comprimento, buffer.sampleRate);
    const amostrasFade = Math.min(comprimento, Math.round(buffer.sampleRate * .04));
    for (let canal = 0; canal < trecho.numberOfChannels; canal++) {
      const amostras = trecho.getChannelData(canal);
      amostras.set(buffer.getChannelData(canal).subarray(0, comprimento));
      for (let i = 0; i < amostrasFade; i++) amostras[comprimento - 1 - i] *= i / amostrasFade;
    }
    return trecho;
  }

  async function prepararFaixaAnalisada() {
    const indice = musicaJogo;
    const emCache = cacheFaixasAnalisadas.get(indice);
    if (emCache) {
      faixaAnalisada = emCache.buffer; batidasAnalisadas = emCache.batidas; periodoAnalisado = emCache.periodo;
      return faixaAnalisada;
    }
    if (promessasFaixasAnalisadas.has(indice)) return promessasFaixasAnalisadas.get(indice);
    const arquivo = ARQUIVOS_FAIXAS_ANALISADAS.get(indice);
    const carregarFaixaAnalisada = fetch('musics/' + encodeURIComponent(arquivo))
      .then(resposta => { if (!resposta.ok) throw new Error('Faixa ' + arquivo + ' não encontrada'); return resposta.arrayBuffer(); })
      .then(dados => ac.decodeAudioData(dados))
      .then(primeiraMetadeDoAudio)
      .then(buffer => {
        const batidas = detectarBatidas(buffer);
        const periodo = batidas.length > 1 ? (batidas.at(-1).t - batidas[0].t) / (batidas.length - 1) : .5;
        cacheFaixasAnalisadas.set(indice, { buffer, batidas, periodo });
        if (musicaJogo === indice) { faixaAnalisada = buffer; batidasAnalisadas = batidas; periodoAnalisado = periodo; }
        return buffer;
      })
      .catch(erro => { console.warn('Não foi possível analisar ' + arquivo + ':', erro); return null; })
      .finally(() => promessasFaixasAnalisadas.delete(indice));
    promessasFaixasAnalisadas.set(indice, carregarFaixaAnalisada);
    return carregarFaixaAnalisada;
  }
  function iniciarFaixaAnalisada() {
    if (!(usarFaixaAnalisada() && faixaAnalisada)) return;
    fonteFaixaAnalisada = ac.createBufferSource(); fonteFaixaAnalisada.buffer = faixaAnalisada; fonteFaixaAnalisada.connect(ac.destination);
    fonteFaixaAnalisada.start(T0 + TEMPO_CHEGADA_NOTA); faixaAnalisadaTocando = true;
  }
  function pararFaixaAnalisada() {
    if (fonteFaixaAnalisada) { try { fonteFaixaAnalisada.stop(); } catch {} fonteFaixaAnalisada.disconnect(); fonteFaixaAnalisada = null; }
    faixaAnalisadaTocando = false;
  }

  // ---------- Fundo (desenhado uma vez) ----------
  function criarFundoOriginal() {
    const c = document.createElement('canvas'); c.width = CW; c.height = CH; const x = c.getContext('2d');
    let gr = x.createLinearGradient(0, 0, 0, FLOOR); gr.addColorStop(0, '#150a2e'); gr.addColorStop(.6, '#2c1659'); gr.addColorStop(1, '#6a2a8f');
    x.fillStyle = gr; x.fillRect(0, 0, CW, CH);
    // arcos góticos e pilares
    for (let i = 0; i < 8; i++) {
      const cx = 140 + i * 235; x.strokeStyle = 'rgba(150,110,230,.22)'; x.lineWidth = 6; x.fillStyle = 'rgba(20,8,48,.35)';
      x.beginPath(); x.moveTo(cx - 90, FLOOR - 20); x.lineTo(cx - 90, 330); x.quadraticCurveTo(cx - 90, 210, cx, 150); x.quadraticCurveTo(cx + 90, 210, cx + 90, 330); x.lineTo(cx + 90, FLOOR - 20); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = 'rgba(120,80,200,.28)'; x.fillRect(cx + 112, 300, 26, FLOOR - 320); x.fillRect(cx + 104, 292, 42, 14); x.fillRect(cx + 104, FLOOR - 40, 42, 20);
    }
    // losangos decorativos
    [[1500, 260], [90, 280]].forEach(([dx, dy]) => { x.save(); x.translate(dx, dy); x.rotate(Math.PI / 4); x.strokeStyle = 'rgba(190,150,255,.35)'; x.lineWidth = 5;
      for (let k = 1; k <= 3; k++) x.strokeRect(-40 * k, -40 * k, 80 * k, 80 * k); x.restore(); });
    // estátuas de caveira
    [[930, 0], [1220, 1]].forEach(([sx, piscar]) => {
      x.fillStyle = 'rgba(25,10,55, .24)'; x.beginPath(); x.moveTo(sx - 110, FLOOR - 15); x.lineTo(sx - 110, 380); x.quadraticCurveTo(sx - 110, 260, sx, 230); x.quadraticCurveTo(sx + 110, 260, sx + 110, 380); x.lineTo(sx + 110, FLOOR - 15); x.fill();
      x.fillStyle = 'rgba(170,120,230,.6)'; x.beginPath(); x.arc(sx, 345, 52, 0, 7); x.fill(); x.fillRect(sx - 30, 380, 60, 38);
      x.fillStyle = '#1a0b36'; x.beginPath(); x.arc(sx - 20, 345, 13, 0, 7); x.arc(sx + 20, 345, 13, 0, 7); x.fill();
      x.fillStyle = '#ff5cc8'; x.beginPath(); x.arc(sx - 20, 345, 5, 0, 7); x.arc(sx + 20, 345, 5, 0, 7); x.fill();
      x.strokeStyle = 'rgba(170,120,230, .24)'; x.lineWidth = 8; x.beginPath(); x.moveTo(sx, 420); x.lineTo(sx, 520); x.moveTo(sx - 40, 440); x.quadraticCurveTo(sx, 470, sx + 40, 440); x.stroke();
      x.fillStyle = 'rgba(120,80,200, .24)'; x.fillRect(sx - 80, 535, 160, 75);
    });
    // estandarte com caveira
    x.fillStyle = '#a02a6a'; x.fillRect(1060, 0, 210, 180); x.fillStyle = '#126a88'; x.beginPath(); x.moveTo(1165 - 105, 180); x.lineTo(1165, 250); x.lineTo(1165 + 105, 180); x.fill();
    x.fillStyle = 'rgba(255,170,220,.75)'; x.beginPath(); x.arc(1165, 70, 46, 0, 7); x.fillRect(1140, 100, 50, 28); x.fill();
    x.fillStyle = '#7a1c52'; x.beginPath(); x.arc(1148, 66, 11, 0, 7); x.arc(1182, 66, 11, 0, 7); x.fill();
    // faixa inferior (caveiras escuras) e neon
    x.fillStyle = '#1b0a35'; x.fillRect(0, FLOOR + 50, CW, CH);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 24; i++) { x.fillStyle = 'rgba(70,35,130, .24)'; x.beginPath(); x.ellipse(i * 78 + (r % 2) * 39, FLOOR + 90 + r * 48, 26, 30, 0, 0, 7); x.fill(); }
    gr = x.createLinearGradient(0, FLOOR + 50, 0, CH); gr.addColorStop(0, 'rgba(255,60,190,0)'); gr.addColorStop(1, 'rgba(255,60,190,.85)'); x.fillStyle = gr; x.fillRect(0, FLOOR + 50, CW, CH);
    return c;
  }
  function carregarImagem(url) {
    return new Promise(resolve => {
      const im = new Image();
      im.onload = () => resolve(removerQuadriculado(im));
      im.onerror = () => resolve(null);
      im.src = url;
    });
  }
  function carregarSprite(url) {
    return new Promise(resolve => {
      const im = new Image(); im.onload = () => resolve(im); im.onerror = () => resolve(null); im.src = url;
    });
  }
  const ARQUIVOS_INGREDIENTES = [
    '01_saco_de_farinha.png', '02_pote_de_acucar.png', '03_manteiga.png', '04_leite.png', '05_ovo.png',
    '06_pote_chapeu_de_chef.png', '07_lata_de_cacau.png', '08_barra_de_chocolate.png', '09_chantilly.png',
    '10_morango.png', '11_cereja.png', '12_mirtilo.png', '13_saco_de_confeiteiro.png', '14_tigela_de_massa.png', '15_copo_medidor.png'
  ];
  const ARQUIVOS_OVERLAY = [
    'titulo_pausado.png', 'botao_continuar.png', 'botao_menu.png', 'titulo_fim_de_jogo.png', 'painel_resultado.png',
    'perfeito.png', 'great.png', 'miss.png', 'selo_S.png', 'selo_A.png', 'selo_B.png', 'selo_C.png'
  ];
  async function carregarFundo() {
    const [arcos, plataforma, score, vida, pausa, combo, ingredientes, overlay, vidaChocolate, janelasChocolate, vidaDificil, janelasDificil, ponteChocolate, ponteDificil] = await Promise.all([
      carregarSprite('img/Arcos%20de%20Doces%20com%20Janelas%20Transparentes.png.png'),
      carregarImagem('img/Ponte%20de%20Bolo%20Rosa%20com%20Cora%C3%A7%C3%B5es.png'),
      carregarSprite('img/01_painel_score.png'), carregarSprite('img/Barra%20de%20Vida%20Doce%20com%20Cora%C3%A7%C3%B5es.png'), carregarSprite('img/03_botao_pause.png'),
      carregarSprite('img/Efeito%20Combo%20Candy%20Pastel.png'),
      Promise.all(ARQUIVOS_INGREDIENTES.map(nome => carregarSprite('img/' + encodeURIComponent(nome)))),
      Promise.all(ARQUIVOS_OVERLAY.map(nome => carregarSprite('img/' + encodeURIComponent(nome)))),
      carregarSprite('img/barradevidanormal.png'),
      carregarImagem('img/mapanormaljanelas.png'),
      carregarSprite('img/barradevidadificl-limpa.png'),
      carregarSprite('img/mapadificiljanelas-limpa.png'),
      carregarSprite('img/mapanormalponte.png'),
      carregarSprite('img/mapadificilponte.png')
    ]);
    spriteScore = score; spriteVida = vida; spritePausa = pausa; spriteCombo = combo;
    spritesIngredientes = ingredientes.filter(Boolean);
    spritesOverlay = Object.fromEntries(ARQUIVOS_OVERLAY.map((nome, i) => [nome, overlay[i]]));
    const carregarGrupo = (pasta, prefixo, quantidade) => Promise.all(Array.from({length:quantidade}, (_,i) => carregarSprite(`img/boss_sprites/frames_uniformes/${pasta}/${prefixo}_${String(i+1).padStart(2,'0')}.png`))).then(frames => frames.filter(Boolean).map(prepararQuadroBoss));
    const [idleBoss, danoBoss, derrotaBoss, ataqueBoss, puloBoss, heartShot, starShot, donutShot, heartBoom, starBoom, donutBoom, vidaBoss, bossCakeShot, bossSprinkleShot, bossImpact] = await Promise.all([
      carregarGrupo('idle','idle',5), carregarGrupo('dano','dano',3), carregarGrupo('derrota_desmoronando','derrota_desmoronando',7), carregarGrupo('ataque1_rajada','ataque1_rajada',4), carregarGrupo('pulo','pulo',4),
      carregarSprite('img/ataque_ao_bolo/tiro_coracao.png'), carregarSprite('img/ataque_ao_bolo/estrela_disparo.png'), carregarSprite('img/ataque_ao_bolo/donut_disparo.png'),
      carregarSprite('img/ataque_ao_bolo/coracao_explosao.png'), carregarSprite('img/ataque_ao_bolo/estrela_explosao.png'), carregarSprite('img/ataque_ao_bolo/donut_explosao.png'),
      carregarSprite('img/barradevidaboss.png?v=2').then(im => im && removerQuadriculado(im, true)),
      carregarSprite('img/boss_sprites/recortes/projeteis_efeitos/bolo_medio.png'),
      carregarSprite('img/boss_sprites/recortes/projeteis_efeitos/granulado.png'),
      carregarSprite('img/boss_sprites/recortes/projeteis_efeitos/efeito_explosao.png')
    ]);
    bossSprites = { idle:idleBoss, dano:danoBoss, derrota:derrotaBoss, ataque:ataqueBoss, pulo:puloBoss };
    poderesBoss = { tiros:[heartShot,starShot,donutShot].filter(Boolean), impactos:[heartBoom,starBoom,donutBoom].filter(Boolean), tirosInimigos:[bossCakeShot,bossSprinkleShot].filter(Boolean), impactoInimigo:bossImpact };
    spriteVidaBoss = vidaBoss;
    spritePonteChocolate = ponteChocolate;
    spritePonteDificil = ponteDificil;
    plataformaJogo = plataforma; spriteVidaChocolate = vidaChocolate; spriteJanelasChocolate = janelasChocolate; spriteJanelasDificil = janelasDificil; spriteVidaDificil = vidaDificil;
    if (!arcos) { mapaCarregado = false; return criarFundoOriginal(); }
    mapaCarregado = true;
    return arcos;
  }

  // ---------- Desenho ----------
  function texto(t, px, py, tam, cor, borda, alinha = 'left') {
    g.font = `900 ${tam}px system-ui, sans-serif`; g.textAlign = alinha; g.lineJoin = 'round'; g.lineWidth = tam / 6;
    g.strokeStyle = borda; g.strokeText(t, px, py); g.fillStyle = cor; g.fillText(t, px, py);
  }
  function piso(t) {
    const w = 70, off = (t * VEL * .5) % (w * 2);
    for (let i = -2; i < CW / w + 3; i++) { g.fillStyle = i % 2 ? '#3a6e8e' : '#294d70'; g.fillRect(i * w - off, FLOOR, w, 28); g.fillStyle = i % 2 ? '#294d70' : '#3a6e8e'; g.fillRect(i * w - off, FLOOR + 28, w, 28); }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, FLOOR + 56, CW, 6);
  }
  function pisoDaCorrida(t, dificil) {
    const topo = FLOOR + 40;
    const cores = dificil ? ['#f58cbd', '#ffe2ee'] : ['#b66841', '#ffe0b2'];
    const largura = 150, linhas = 5;
    const deslocamento = ((t * VEL * .65) % (largura * 2) + largura * 2) % (largura * 2);
    g.fillStyle = cores[0];
    g.fillRect(0, topo, CW, CH - topo);
    g.fillStyle = cores[1];
    for (let linha = 0; linha < linhas; linha++) {
      const perto = linha / linhas, longe = (linha + 1) / linhas;
      const y1 = topo + (CH - topo) * perto ** 1.5;
      const y2 = topo + (CH - topo) * longe ** 1.5;
      for (let coluna = -16; coluna <= 16; coluna++) {
        if ((linha + coluna) % 2 === 0) continue;
        const x = coluna * largura - deslocamento;
        const escala1 = .55 + perto * .65, escala2 = .55 + longe * .65;
        g.beginPath();
        g.moveTo(CW / 2 + x * escala1, y1);
        g.lineTo(CW / 2 + (x + largura) * escala1, y1);
        g.lineTo(CW / 2 + (x + largura) * escala2, y2 + 1);
        g.lineTo(CW / 2 + x * escala2, y2 + 1);
        g.fill();
      }
    }
    const sombra = g.createLinearGradient(0, topo, 0, CH);
    sombra.addColorStop(0, 'rgba(62,18,35,.26)');
    sombra.addColorStop(.45, 'rgba(62,18,35,0)');
    g.fillStyle = sombra;
    g.fillRect(0, topo, CW, CH - topo);
  }
  function desenharCenarioCorrendo(imagem, xBase, y, largura, altura, t) {
    if (!imagem) return;
    const deslocamento = ((t * VEL * .65) % largura + largura) % largura;
    let x = xBase - deslocamento;
    while (x + largura < 0) x += largura;
    for (; x < CW; x += largura) g.drawImage(imagem, x, y, largura, altura);
  }
  function ambiente(t) {
    g.save();
    g.globalCompositeOperation = 'screen';
    const pulso = .5 + Math.sin(t * 1.4) * .5;
    const luz = g.createRadialGradient(870 + Math.sin(t * .35) * 170, 390, 8, 870, 390, 470);
    luz.addColorStop(0, `rgba(255,105,205,${.08 + pulso * .07})`);
    luz.addColorStop(1, 'rgba(255,105,205,0)');
    g.fillStyle = luz;
    g.fillRect(250, 80, 1240, 620);
    for (let i = 0; i < 32; i++) {
      const x = (i * 197 + t * (12 + i % 4 * 7)) % (CW + 40) - 20;
      const y = 90 + (i * 89 % 510) + Math.sin(t * 1.3 + i * 2) * 16;
      const brilho = .35 + (Math.sin(t * 2.2 + i * 4) + 1) * .25;
      const r = i % 5 === 0 ? 3.5 : 2;
      g.globalAlpha = brilho;
      g.fillStyle = i % 3 === 0 ? '#ffb8e4' : i % 3 === 1 ? '#91eaff' : '#ffe997';
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
      if (i % 5 === 0) {
        g.globalAlpha = brilho * .65;
        g.fillRect(x - .8, y - 7, 1.6, 14);
        g.fillRect(x - 7, y - .8, 14, 1.6);
      }
    }
    g.restore();
  }
  function inimigo(n, t) {
    const x = HITX + (n.t - t) * VEL, bob = Math.sin(t * 6 + n.t * 3) * 5;
    const y = alturaAlvo(n.lane, t) + bob * Math.min(1, Math.abs(n.t - t) * 4);
    if ((!n.duracao && (x < -90 || x > CW + 90)) || (n.duracao && (x + n.duracao * VEL < 0 || x > CW + 90)) || !spritesIngredientes.length) return;
    const indiceBixinho = indiceDoBixinho(n);
    const im = spritesIngredientes[indiceBixinho];
    const w = 116, h = 116;
    if (n.duracao) {
      const larguraRastro = n.duracao * VEL, comeco = Math.max(0, x), fim = Math.min(CW, x + larguraRastro);
      if (fim > comeco) {
        const cor = corDoBixinho(n), fase = ((t / periodoAnalisado) % 1) * 48;
        g.save();
        g.fillStyle = cor; g.globalAlpha = .22;
        g.beginPath(); g.roundRect(comeco, y - 29, fim - comeco, 58, 29); g.fill();
        g.globalAlpha = .98;
        const grad = g.createLinearGradient(comeco, y, fim, y);
        grad.addColorStop(0, 'rgba(255,255,255,.98)'); grad.addColorStop(.16, cor); grad.addColorStop(.82, cor); grad.addColorStop(1, 'rgba(255,255,255,.92)');
        g.fillStyle = grad; g.beginPath(); g.roundRect(comeco, y - 23, fim - comeco, 46, 23); g.fill();
        g.globalAlpha = .9; g.fillStyle = '#fff';
        for (let px = comeco + ((48 - fase) % 48); px < fim; px += 48) {
          const py = y + Math.sin(px * .045 + t * 7) * 9;
          g.beginPath(); g.arc(px, py, 5 + Math.sin(t * 8 + px), 0, Math.PI * 2); g.fill();
        }
        const ponta = x + larguraRastro;
        if (ponta >= 0 && ponta <= CW) { g.beginPath(); g.arc(ponta, y, 12 + Math.sin(t * Math.PI * 2 / periodoAnalisado) * 3, 0, Math.PI * 2); g.fill(); }
        g.restore();
      }
    }
    if (n.dupla && usarPadraoBringItOn()) {
      g.save(); g.globalAlpha=.72; g.strokeStyle=corAlvo(n.lane); g.lineWidth=5;
      g.beginPath(); g.arc(x, y, 66 + Math.sin(t * 9 + n.t) * 3, 0, Math.PI * 2); g.stroke(); g.restore();
    }
    if (x >= -90 && x <= CW + 90) {
      const escala = n.duracao ? 1 + Math.sin(t * Math.PI * 2 / periodoAnalisado) * .08 : 1;
      g.save(); g.translate(x, y); g.scale(escala, escala); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
    }
  }
  function desenharBoss(t) {
    if (dificuldadeJogo !== 'dificil' || !boss?.ativo) return;
    const levouDano = t - boss.proximoDano < .24, atacando = t < boss.avisoAte, desviando = t < boss.desvioAte;
    const lista = boss.derrotadoEm !== null ? bossSprites.derrota : desviando ? bossSprites.pulo : levouDano ? bossSprites.dano : atacando ? bossSprites.ataque : bossSprites.idle;
    const inicio = boss.derrotadoEm !== null ? boss.derrotadoEm : desviando ? boss.desvioInicio : levouDano ? boss.proximoDano : boss.ataqueInicio;
    const ritmo = desviando || levouDano || boss.derrotadoEm !== null ? 10 : 8;
    const indice = boss.derrotadoEm !== null || atacando || desviando || levouDano
      ? Math.min(lista.length-1,Math.floor(Math.max(0,t-inicio)*ritmo)) : Math.floor(t*5)%lista.length;
    const frame = lista[indice] || bossSprites.idle[0];
    const passo = desviando ? Math.max(0,Math.min(1,boss.desvioAnim ?? (t-boss.desvioInicio)/.58)) : 1;
    const suave = passo*passo*(3-2*passo), origem = boss.desvioDe ?? boss.posicao;
    const y0 = origem ? 365 : 510, y1 = boss.posicao ? 365 : 510;
    const x = 1250 + Math.sin(t*1.5)*7 + (desviando ? Math.sin(passo*Math.PI)*48 : 0);
    const y = (desviando ? y0+(y1-y0)*suave : y1) + Math.sin(t*2.1)*3;
    boss.xAtual=x; boss.yAtual=y;
    const box=320;
    if (frame) {
      g.save(); g.shadowColor='rgba(255,40,145,.35)'; g.shadowBlur=20; g.drawImage(frame,x-box/2,y-box/2,box,box); g.restore();
    }
    if (boss.derrotadoEm === null && atacando) {
      const faixa = ALTURAS_ALVO[boss.lane];
      g.save(); g.fillStyle='rgba(255,45,112,.11)'; g.fillRect(0,faixa-62,CW,124);
      g.strokeStyle='rgba(255,64,131,.8)'; g.lineWidth=4; g.beginPath(); g.moveTo(0,faixa-62); g.lineTo(CW,faixa-62); g.moveTo(0,faixa+62); g.lineTo(CW,faixa+62); g.stroke();
      const aviso=boss.lane ? 'FIQUE NO CHÃO!' : 'PULE AGORA!';
      const centro=CW/2, base=faixa-72, tamanho=44;
      g.font=`900 ${tamanho}px system-ui,sans-serif`;
      const largura=Math.min(CW-80,g.measureText(aviso).width+48);
      const escala=boss.avisoEscala || 1;
      g.translate(centro,base-18); g.scale(escala,escala); g.translate(-centro,-(base-18));
      g.fillStyle='rgba(92,15,54,.94)'; g.beginPath(); g.roundRect(centro-largura/2,base-60,largura,78,26); g.fill();
      texto(aviso,centro,base, tamanho, '#fff', '#a51e5d', 'center'); g.restore();
    }
  }
  function acertarBoss(t,lane) {
    if (!boss || !boss.ativo || boss.derrotadoEm !== null || t-boss.ultimoTiro < .52) return;
    boss.ultimoTiro=t;
    const tipo=Math.floor(Math.random()*poderesBoss.tiros.length), sprite=poderesBoss.tiros[tipo], impacto=poderesBoss.impactos[tipo];
    const yInicio=lane ? 445 : FLOOR-42, yAlvo=lane ? 365 : 510;
    tirosBoss.push({t,inimigo:false,lane,x:PX+105,y:yInicio,tx:boss.xAtual || 1190,ty:yAlvo,duracao:.54,sprite,impacto,espelha:tipo===0,resolvido:false});
    sfx(620,.07,'triangle',.08);
  }
  function atualizarAtaqueBoss(t) {
    if (dificuldadeJogo !== 'dificil' || !boss?.ativo || boss.derrotadoEm !== null) return;
    if (boss.dispararEm && t>=boss.dispararEm) {
      const yInicio=boss.lane ? 380 : 535, yAlvo=ALTURAS_ALVO[boss.lane];
      const sprite=poderesBoss.tirosInimigos[0] || poderesBoss.tirosInimigos[1];
      if (sprite) tirosBoss.push({t,inimigo:true,lane:boss.lane,x:(boss.xAtual || 1250)-95,y:yInicio,tx:PX+76,ty:yAlvo,duracao:.95,sprite,impacto:poderesBoss.impactoInimigo,resolvido:false});
      boss.dispararEm=0;
    }
    if (t < boss.proximoAtaque || boss.dispararEm) return;
    boss.lane=Math.random()<.5 ? 0 : 1; boss.ataqueInicio=t; boss.avisoAte=t+1.05; boss.dispararEm=t+1.05; boss.proximoAtaque=t+boss.intervaloAtaque;
    if (window.gsap) gsap.fromTo(boss,{avisoEscala:.72},{avisoEscala:1,duration:.42,ease:'back.out(2)',overwrite:true});
  }
  function resolverTirosBoss(t) {
    for (const p of tirosBoss) {
      if (p.resolvido || t-p.t < p.duracao) continue;
      p.resolvido=true;
      if (p.inimigo) {
        p.errou=faixaJogador!==p.lane;
        if (!p.errou) { placar.hp=Math.max(0,placar.hp-30); hurtT=t; placar.combo=0; sfx(120,.12,'sawtooth',.09); }
      } else if (boss.derrotadoEm===null && p.lane===boss.posicao) {
        if (Math.random()<.32) {
          boss.intervaloAtaque = Math.max(INTERVALO_MINIMO_BOSS, boss.intervaloAtaque - ACELERACAO_POR_DESVIO);
          if (boss.ataqueInicio >= 0) boss.proximoAtaque = boss.ataqueInicio + boss.intervaloAtaque;
          boss.desvioDe=boss.posicao; boss.posicao=1-boss.posicao; boss.desvioInicio=t; boss.desvioAte=t+.58; boss.desvioAnim=window.gsap ? 0 : null;
          if (window.gsap) gsap.to(boss,{desvioAnim:1,duration:.58,ease:'power2.inOut',overwrite:true});
          p.errou=true;
          popups.push({t0:t,tipo:'great',txt:'O BOLO DESVIOU!',cor:'#ff9c39',y:300});
        } else {
          boss.hp=Math.max(0,boss.hp-2); boss.proximoDano=t; p.errou=false;
          ultimoAcertoPorFaixa[p.lane] = t;
          if (window.gsap) gsap.to(boss,{hpVisual:boss.hp,duration:.38,ease:'power2.out',overwrite:true}); else boss.hpVisual=boss.hp;
          if (boss.hp===0) boss.derrotadoEm=t;
        }
      } else p.errou=true;
    }
  }
  function desenharTirosBoss(t) {
    tirosBoss=tirosBoss.filter(p=>t-p.t<p.duracao+.24);
    for (const p of tirosBoss) {
      const decorrido=t-p.t, progresso=Math.max(0,Math.min(1,decorrido/p.duracao));
      const x=p.x+(p.tx-p.x)*progresso, arco=(p.inimigo?1:-.28)*Math.sin(progresso*Math.PI)*64;
      const y=p.y+(p.ty-p.y)*progresso+arco;
      if (progresso<1 && !p.sprite) {
        g.save(); g.fillStyle = '#ff4a9b'; g.beginPath(); g.arc(x,y,22,0,Math.PI*2); g.fill(); g.restore();
      } else if (progresso<1) {
        const im=p.sprite, altura=p.inimigo?78:66, largura=altura*(im.naturalWidth/im.naturalHeight);
        g.save(); g.translate(x,y); if (p.inimigo || p.espelha) g.scale(-1,1);
        g.shadowColor=p.inimigo?'rgba(255,93,52,.75)':'rgba(255,61,165,.8)'; g.shadowBlur=16;
        g.drawImage(im,-largura/2,-altura/2,largura,altura); g.restore();
      } else if (p.impacto) {
        const fade=Math.max(0,1-(decorrido-p.duracao)/.24), size=p.inimigo?112:130;
      g.save(); g.globalAlpha=fade*(p.errou ? .62 : 1); g.drawImage(p.impacto,x-size/2,y-size/2,size,size); g.restore();
      }
    }
  }
  function jogador(t) {
    const dA = t - ataque.t, dH = t - hurtT, ativo = rodando && !pausado && !fimTela;
    const segurandoRastro = rastroAtivo?.segurando && usarPadraoBringItOn();
    let nome, pulo = 0, dx = 0;
    if (fimTela) nome = fimTela.venceu ? 'jump' : 'hurt';
    else if (pausado) nome = poses?.animacoes?.sleep?.length ? 'sleep' : 'idle';
    else if (segurandoRastro) {
      const balanco = Math.sin(t * Math.PI * 2 / periodoAnalisado) * 7;
      nome = rastroAtivo.lane ? 'jump' : 'kick';
      pulo = rastroAtivo.lane ? 145 + balanco : 0;
      dx = balanco * .45;
    }
    else if (dH >= 0 && dH < .24) { nome = 'hurt'; dx = -24 * Math.sin(dH / .24 * Math.PI); }
    else if (boss?.ativo && faixaJogador === 1) { const arco=Math.min(1,Math.max(0,(t-inicioPuloBoss)/.84)); pulo=(boss.puloValor ?? Math.sin(arco*Math.PI))*180; nome='jump'; }
    else if (ataque.lane === 1 && dA >= 0 && dA < .45) { pulo = Math.sin(dA / .45 * Math.PI) * 190; nome = dA < .08 ? 'run3' : 'jump'; }
    else if (ataque.lane === 0 && dA >= 0 && dA < .26) { nome = 'kick'; dx = 22 * Math.sin(dA / .26 * Math.PI); }
    else nome = 'run' + (Math.floor(Math.max(0, t) * 12) % 4);
    const nomeAnimacao = nome.startsWith('run') ? 'run' : nome;
    const sequencia = poses?.animacoes?.[nomeAnimacao];
    const inicioAnimacao = nomeAnimacao === 'hurt' ? hurtT : (nomeAnimacao === 'kick' || nomeAnimacao === 'jump') ? ataque.t : 0;
    const velocidadeAnimacao = nomeAnimacao === 'run' ? 14 : nomeAnimacao === 'idle' ? 2.5 : nomeAnimacao === 'sleep' ? 1.2 : nomeAnimacao === 'hurt' ? 12 : nomeAnimacao === 'jump' ? 10 : 18;
    const quadroAnimacao = sequencia?.length ? Math.floor(Math.max(0, t - inicioAnimacao) * velocidadeAnimacao) % sequencia.length : 0;
    const im = (sequencia?.length ? sequencia[quadroAnimacao] : null) || (poses && poses[nome]); if (!im) return;
    const baseH = poses.idle.naturalHeight || poses.idle.height, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const esc = 330 / baseH, w = iw * esc, h = ih * esc;
    const quica = nome.startsWith('run') && ativo ? Math.abs(Math.sin(t * 12 * Math.PI / 2)) * 6 : 0;
    const passada = dificuldadeJogo !== 'facil' && nome.startsWith('run') && ativo
      ? Math.sin(t * 6 * Math.PI) * 9 : 0;
    const px = PX + dx + passada, base = FLOOR + 40 - pulo - quica;
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(PX + passada, FLOOR + 42, 80 - pulo / 6, 14, 0, 0, 7); g.fill();
    g.save();
    if (segurandoRastro) {
      const pulso = 1 + Math.sin(t * Math.PI * 2 / periodoAnalisado) * .035;
      g.translate(px, base - h / 2); g.rotate(Math.sin(t * 6) * .035); g.scale(pulso, 1 / pulso);
      g.shadowColor = corDoBixinho(rastroAtivo); g.shadowBlur = 22;
      g.drawImage(im, -w / 2, -h / 2, w, h);
    } else g.drawImage(im, px - w / 2, base - h, w, h);
    g.restore();
    if (ataque.lane === 0 && dA >= 0 && dA < .22 && !fimTela) {     // arco de ataque (chute)
      const a = dA / .22; g.save(); g.globalAlpha = 1 - a; g.strokeStyle = corAlvo(0); g.lineWidth = 26; g.lineCap = 'round';
      g.beginPath(); g.arc(px + 40, base - h * .3, 140 + a * 40, -.9, .9); g.stroke(); g.restore();
    } else if (ataque.lane === 1 && dA >= 0 && dA < .22 && !fimTela) {
      const a = dA / .22; g.save(); g.globalAlpha = 1 - a; g.strokeStyle = corAlvo(1); g.lineWidth = 22; g.lineCap = 'round';
      g.beginPath(); g.arc(px + 40, base - h * .65, 130 + a * 40, -1.1, 1.1); g.stroke(); g.restore();
    }
    if (animacaoSoltarRastro && t - animacaoSoltarRastro.t >= 0 && t - animacaoSoltarRastro.t < .48) {
      const progresso = (t - animacaoSoltarRastro.t) / .48;
      g.save(); g.globalAlpha = 1 - progresso; g.strokeStyle = corDoBixinho(animacaoSoltarRastro); g.lineWidth = 18 * (1 - progresso) + 3;
      g.shadowColor = corDoBixinho(animacaoSoltarRastro); g.shadowBlur = 22;
      g.beginPath(); g.arc(px, base - h * .52, 78 + progresso * 120, 0, Math.PI * 2); g.stroke(); g.restore();
    }
  }
  function hud(t) {
    if (spriteScore) {
      const x = 24, y = 14, w = 360, h = w * spriteScore.naturalHeight / spriteScore.naturalWidth;
      g.drawImage(spriteScore, x, y, w, h);
      texto(String(placar.score), x + w * .72, y + h * .70, 40, '#fff', '#a51e5d', 'center');
    }
    const barraVida = dificuldadeJogo === 'normal' && spriteVidaChocolate ? spriteVidaChocolate : dificuldadeJogo === 'dificil' && spriteVidaDificil ? spriteVidaDificil : spriteVida;
    if (barraVida) {
      const w = 410, h = w * barraVida.naturalHeight / barraVida.naturalWidth, x = CW - w - 130, y = 18;
      const vida = Math.max(0, Math.min(250, placar.hp)) / 250;
      const geometriaVida = dificuldadeJogo === 'dificil' ? { x:.29, y:.48, w:.66, h:.24 } : dificuldadeJogo === 'normal' ? { x:.36, y:.45, w:.56, h:.19 } : { x:.36, y:.45, w:.56, h:.19 };
      const bx = x + w * geometriaVida.x, by = y + h * geometriaVida.y, trilho = w * geometriaVida.w, bh = h * geometriaVida.h;
      g.save(); g.beginPath(); g.roundRect(bx, by, trilho, bh, bh / 2); g.clip();
      g.fillStyle = 'rgba(255,226,238,.96)'; g.fillRect(bx, by, trilho, bh);
      if (vida > 0) {
        const verde = g.createLinearGradient(0, by, 0, by + bh);
        verde.addColorStop(0, '#83e867'); verde.addColorStop(.55, '#59d347'); verde.addColorStop(1, '#39b936');
        g.fillStyle = verde; g.fillRect(bx, by, trilho * vida, bh);
        g.fillStyle = 'rgba(255,255,255,.38)'; g.fillRect(bx + bh * .3, by + bh * .13, Math.max(0, trilho * vida - bh * .6), bh * .16);
      }
      g.restore(); g.drawImage(barraVida, x, y, w, h);
    }
    if (placar.combo >= 2 && spriteCombo && !boss?.ativo) {
      g.save(); const decorrido = Math.max(0, t - (placar.ultimo || t));
      const entrada = Math.exp(-decorrido * 9), escala = .97 + .03 * (1 - entrada);
      const sobe = 9 * entrada + 2 * Math.sin(t * 4);
      g.translate(CW / 2, 70 + sobe); g.scale(escala, escala);
      const w = 300, h = 169;
      g.drawImage(spriteCombo, -w / 2, -h / 2, w, h);
      texto(String(placar.combo), 0, h * .82, 34, '#fff', '#a51e5d', 'center'); g.restore();
    }
    if (boss?.ativo && boss.derrotadoEm === null && spriteVidaBoss) {
      const w = 590, x = (CW - w) / 2, y = 8;
      const h = w * spriteVidaBoss.height / spriteVidaBoss.width;
      const trilho = { x: x + w * .244, y: y + h * .505, w: w * .69, h: h * .183 };
      const vida=Math.max(0,Math.min(1,(boss.hpVisual ?? boss.hp)/boss.hpMax));
      g.save(); g.beginPath(); g.roundRect(trilho.x,trilho.y,trilho.w,trilho.h,trilho.h/2); g.clip();
      g.fillStyle='rgba(75,13,44,.92)'; g.fillRect(trilho.x,trilho.y,trilho.w,trilho.h);
      const grad=g.createLinearGradient(trilho.x,trilho.y,trilho.x+trilho.w,trilho.y); grad.addColorStop(0,'#ff3038'); grad.addColorStop(1,'#b50024');
      g.fillStyle=grad; g.fillRect(trilho.x,trilho.y,trilho.w*vida,trilho.h); g.restore();
      g.drawImage(spriteVidaBoss, x, y, w, h);
    }
    if (spritePausa) desenharBotaoCanvas('pausar', spritePausa, CW - 122, 14, 104, 114);
  }
  function botao(txt, x, y, w, h, cor) { g.fillStyle = cor; g.beginPath(); g.roundRect(x, y, w, h, 20); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); texto(txt, x + w / 2, y + h * .66, 44, '#fff', '#3a1a80', 'center'); }
  const escalasBotoes = { pausar: 1, continuar: 1, menu: 1 };
  let ponteiroCanvas = null, botaoCanvasAtivo = null;

  function desenharBotaoCanvas(id, imagem, x, y, w, h, rotulo, cor) {
    const escala = escalasBotoes[id];
    g.save();
    g.translate(x + w / 2, y + h / 2);
    g.scale(escala, escala);
    if (imagem) g.drawImage(imagem, -w / 2, -h / 2, w, h);
    else botao(rotulo, -w / 2, -h / 2, w, h, cor);
    g.restore();
  }

  const entradaOverlay = { progresso: 1 };
  let overlayAnterior = null;

  function overlay() {
    const tipo = pausado ? 'pausa' : fimTela;
    if (tipo !== overlayAnterior) {
      overlayAnterior = tipo;
      if (window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap.fromTo(entradaOverlay, { progresso: 0 },
          { progresso: 1, duration: .48, ease: 'power3.out', overwrite: true });
      } else entradaOverlay.progresso = 1;
    }
    const progresso = entradaOverlay.progresso;
    g.fillStyle = `rgba(24,8,38,${.62 * progresso})`;
    g.fillRect(0, 0, CW, CH);
    g.save();
    g.globalAlpha = progresso;
    g.translate(CW / 2, CH / 2 + 22 * (1 - progresso));
    g.scale(.9 + .1 * progresso, .84 + .16 * progresso);
    g.translate(-CW / 2, -CH / 2);
    desenharOverlay();
    g.restore();
  }

  function desenharOverlay() {
    const img = (nome, x, y, w, h) => { const im = spritesOverlay[nome]; if (im) g.drawImage(im, x, y, w, h); };
    if (pausado) {
      img('titulo_pausado.png', 456, 10, 760, 381);
      desenharBotaoCanvas('continuar', spritesOverlay['botao_continuar.png'], 551, 425, 570, 154, 'CONTINUAR', '#ff2fa8');
      desenharBotaoCanvas('menu', spritesOverlay['botao_menu.png'], 551, 600, 570, 143, 'MENU', '#6a4be0');
      if (!spritesOverlay['titulo_pausado.png']) texto('PAUSADO', CW / 2, 330, 100, '#fff', '#a51e5d', 'center');
      return;
    }
    const p = placar, tot = p.perfect + p.great + p.miss;
    const pc = tot ? Math.round((p.perfect + p.great * .6) / tot * 100) : 0;
    const rank = !fimTela.venceu ? 'D' : pc > 95 ? 'S' : pc > 85 ? 'A' : pc > 70 ? 'B' : 'C';
    img('titulo_fim_de_jogo.png', 484, 0, 704, 352);
    img('painel_resultado.png', 451, 300, 770, 416);
    if (!spritesOverlay['titulo_fim_de_jogo.png']) texto('FIM DE JOGO', CW / 2, 185, 84, '#fff', '#a51e5d', 'center');
    if (!spritesOverlay['painel_resultado.png']) { g.fillStyle = 'rgba(255,238,247,.94)'; g.fillRect(451, 300, 770, 416); }
    const xValor = 1012, yNota = 575;
    g.save();
    g.textBaseline = 'middle';
    texto(p.score.toLocaleString('pt-BR'), xValor, 366, 34, '#a51e5d', '#fff', 'center');
    texto(String(p.maxCombo), xValor, 436, 34, '#a51e5d', '#fff', 'center');
    texto(pc + '%', xValor, 505, 34, '#a51e5d', '#fff', 'center');
    const selo = spritesOverlay['selo_' + rank + '.png'];
    if (selo) {
      const altura = 48, largura = altura * selo.naturalWidth / selo.naturalHeight;
      g.drawImage(selo, xValor - largura / 2, yNota - altura / 2, largura, altura);
    } else texto(rank, xValor, yNota, 44, '#a51e5d', '#fff', 'center');
    g.restore();
    const centroBotoes = 822;
    desenharBotaoCanvas('continuar', spritesOverlay['botao_continuar.png'], 330, centroBotoes - 123 / 2, 455, 123, 'JOGAR DE NOVO', '#ff2fa8');
    desenharBotaoCanvas('menu', spritesOverlay['botao_menu.png'], 887, centroBotoes - 114 / 2, 455, 114, 'MENU', '#6a4be0');
  }
  let botoesArcadePressionados = new Set();

  function lerBotoesArcade() {
    const pressionados = new Set();
    for (const controle of navigator.getGamepads?.() || []) {
      if (!controle?.connected) continue;
      // Botões 1 e 2 no Windows correspondem aos índices 0 e 1.
      for (const faixa of [0, 1]) {
        if (!controle.buttons[faixa]?.pressed) continue;
        const entrada = `arcade:${controle.index}:${faixa}`;
        pressionados.add(entrada);
        if (!botoesArcadePressionados.has(entrada)) bater(faixa, entrada);
      }
    }
    for (const entrada of botoesArcadePressionados) {
      if (!pressionados.has(entrada)) soltarRastro(entrada);
    }
    botoesArcadePressionados = pressionados;
  }

  function quadro() {
    raf = requestAnimationFrame(quadro);
    const t = tempo();
    if (!pausado && !fimTela) {
      lerBotoesArcade();
      logica(t);
    }
    atualizarHoverCanvas();
    g.clearRect(0, 0, CW, CH);
    g.save();
    if (dificuldadeJogo === 'normal' || dificuldadeJogo === 'dificil') {
      const dificil = dificuldadeJogo === 'dificil';
      const janelas = dificil ? spriteJanelasDificil : spriteJanelasChocolate;
      const topo = FLOOR + 40;
      if (janelas) {
        g.save();
        g.beginPath();
        g.rect(0, 0, CW, topo);
        g.clip();
        g.drawImage(janelas, 0, 14, CW, CH);
        g.restore();
      }
      const ponte = dificil ? spritePonteDificil : spritePonteChocolate;
      if (ponte) {
        const superficie = dificil ? 150 : 135;
        desenharCenarioCorrendo(ponte, -64, topo - superficie, 1800, 500, t);
      } else {
        pisoDaCorrida(t, dificil);
      }
    } else {
      g.drawImage(bgPronto, 0, 0, CW, CH); if (!mapaCarregado) piso(t);
      if (plataformaJogo) {
        const largura = CW * 1.08, altura = largura * plataformaJogo.height / plataformaJogo.width;
        const superficie = altura * .26;
        desenharCenarioCorrendo(plataformaJogo, (CW - largura) / 2, FLOOR + 40 - superficie, largura, altura, t);
      }
    }
    ambiente(t);
    for (let i = primeiraNotaPendente; i < notas.length; i++) {
      const nota = notas[i];
      if (nota.t > t + ANTECEDENCIA_VISIVEL) break;
      if (!nota.feito) inimigo(nota, t);
    }
    desenharBoss(t); desenharTirosBoss(t);
    alturasAlvo().forEach((_, lane) => {
      const y = alturaAlvo(lane, t);
      const avisado = boss?.ativo && t < boss.avisoAte && lane === boss.lane;
      const progresso = Math.min(1, Math.max(0, (t - ultimoAcertoPorFaixa[lane]) / .30));
      const pulso = Math.sin(progresso * 2 * Math.PI) * (1 - progresso);
      const respiracao = Math.cos(t * 5 + lane * Math.PI) * .05;
      const espessura = (avisado ? 10 : 7) + 5 * Math.max(0, pulso);
      const x = HITX + 24 * pulso;
      const raio = RAIO_ALVO * (1 + respiracao + .44 * pulso);
      const cor = avisado ? '#ff477e' : corAlvo(lane);
      g.save();
      g.lineCap = 'round';
      g.beginPath();
      for (const angulo of [0, Math.PI]) {
        const inicio = angulo - Math.PI / 4;
        g.moveTo(x + raio * Math.cos(inicio), y + raio * Math.sin(inicio));
        g.arc(x, y, raio, inicio, angulo + Math.PI / 4);
      }
      g.strokeStyle = 'rgba(99,31,67,.65)';
      g.lineWidth = espessura + 4;
      g.stroke();
      g.strokeStyle = cor;
      g.lineWidth = espessura;
      g.stroke();
      const centro = raio * .28;
      g.beginPath();
      g.moveTo(x, y - centro);
      g.lineTo(x + centro, y);
      g.lineTo(x, y + centro);
      g.lineTo(x - centro, y);
      g.closePath();
      g.fillStyle = cor;
      g.fill();
      g.strokeStyle = '#fff4fc';
      g.lineWidth = 2;
      g.stroke();
      g.restore();
    });
    jogador(t);
    efeitos = efeitos.filter(e => t - e.t0 < .5);
    for (const e of efeitos) {
      const a = (t - e.t0) / .5, px = e.x + e.vx * a, py = e.y + e.vy * a + 200 * a * a;
      g.fillStyle = e.cor; g.globalAlpha = 1 - a;
      if (e.confete) { g.save(); g.translate(px, py); g.rotate(e.rotacao + a * 5); g.fillRect(-e.tamanho / 2, -e.tamanho, e.tamanho, e.tamanho * 2); g.restore(); }
      else { g.beginPath(); g.arc(px, py, 9 * (1 - a) + 2, 0, 7); g.fill(); }
      g.globalAlpha = 1;
    }
    popups = popups.filter(p => t - p.t0 < .6);
    for (const p of popups) { const a = (t - p.t0) / .6, badge = spritesOverlay[p.tipo === 'perfect' ? 'perfeito.png' : p.tipo === 'great' ? 'great.png' : 'miss.png']; g.globalAlpha = 1 - a; if (badge) g.drawImage(badge, HITX - 75, p.y - 48 - a * 55, 150, 96); else texto(p.txt, HITX - 120, p.y - a * 60, 64, p.cor, '#7a1052', 'center'); g.globalAlpha = 1; }
    g.restore();

    hud(t);
    if (boss?.ativo && boss.derrotadoEm === null) {
      g.save();
      g.fillStyle='rgba(74,12,38,.92)'; g.beginPath(); g.roundRect(426,CH-94,820,74,24); g.fill();
      texto('F  PULAR E ATIRAR     J  ABAIXAR E ATIRAR',836,CH-47,27,'#fff','#9f174f','center');
      g.restore();
    }
    if (pausado || fimTela) overlay();
    else overlayAnterior = null;
    if (auto) texto('AUTO (A)', CW - 60, 140, 34, '#ffe94a', '#7a1052', 'right');
  }

  // ---------- Lógica ----------
  function acertar(n, dt, t) {
    n.feito = true; const perf = Math.abs(dt) <= PERF, p = placar;
    ultimoAcertoPorFaixa[n.lane] = t;
    p.combo++; p.maxCombo = Math.max(p.maxCombo, p.combo); p.ultimo = t; p.fever = Math.min(100, p.fever + 3);
    p.score += 1;
    perf ? p.perfect++ : p.great++; p.hp = Math.min(250, p.hp + 2);
    ataque = { t, lane: n.lane }; popups.push({ t0: t, tipo: perf ? 'perfect' : 'great', txt: perf ? 'PERFECT' : 'GREAT', cor: perf ? '#ff7bd5' : '#7be0ff', y: alturaAlvo(n.lane, t) - 78 });
    if (dificuldadeJogo === 'dificil' && boss && !boss.ativo) boss.ingredientesDerrotados++;
    const y = alturaAlvo(n.lane, t);
    for (let i = 0; i < 14; i++) efeitos.push({ t0: t, x: HITX, y, vx: (Math.random() - .3) * 260, vy: (Math.random() - .8) * 200, cor: ['#ff7bd5', '#7be0ff', '#ffe94a'][i % 3] });
    sfx(n.lane ? 880 : 440, .09, 'square', .1);
  }
  function emitirConfeteRastro(n, t, quantidade = 5) {
    const y = alturaAlvo(n.lane, t), cores = [corDoBixinho(n), '#ff1688', '#00dcff', '#ffd400', '#9f2bff', '#42f000'];
    for (let i = 0; i < quantidade; i++) efeitos.push({
      t0:t, x:HITX + (Math.random() - .5) * 34, y:y + (Math.random() - .5) * 26,
      vx:(Math.random() - .5) * 290, vy:-70 - Math.random() * 230,
      cor:cores[Math.floor(Math.random() * cores.length)], confete:true,
      rotacao:Math.random() * Math.PI, tamanho:5 + Math.random() * 6
    });
  }
  function completarRastro(n, t) {
    if (!n || n.feito) return;
    emitirConfeteRastro(n, t, 12);
    n.segurando = false; n.feito = true; rastroAtivo = null;
    animacaoSoltarRastro = { t, lane:n.lane, notaT:n.t };
    acertar(n, (n.inicioPressao ?? n.t) - n.t, t);
  }
  function falharRastro(n, t) {
    if (!n || n.feito) return;
    n.segurando = false; n.feito = true; rastroAtivo = null;
    placar.combo = 0; placar.miss++; placar.hp -= dificuldadeJogo === 'dificil' && usarFaixaAnalisada() ? 5 : 20; hurtT = t;
    placar.fever = Math.max(0, placar.fever - 10);
    popups.push({ t0:t, tipo:'miss', txt:'RASTRO!', cor:corAlvo(n.lane), y:alturaAlvo(n.lane, t) - 78 });
    sfx(110, .15, 'sawtooth', .08);
  }
  function soltarRastro(entrada) {
    const n = rastroAtivo;
    if (!n || n.entrada !== entrada || pausado) return;
    const t = tempo();
    if (t >= n.t + n.duracao - JAN) completarRastro(n, t);
    else falharRastro(n, t);
  }
  function logica(t) {
    if (boss?.ativo && faixaJogador===1 && t-inicioPuloBoss>=.84) { faixaJogador=0; inicioPuloBoss=-9; }
    for (let i = primeiraNotaPendente; i < notas.length; i++) {
      const n = notas[i];
      if (n.t > t) break;
      if (n.feito) continue;
      if (n.segurando) {
        if (t >= n.proximoConfete) { emitirConfeteRastro(n, t, 4); n.proximoConfete = t + .12; }
        if (t >= n.t + n.duracao) completarRastro(n, n.t + n.duracao);
        continue;
      }
      if (n.duracao && auto && t >= n.t) { n.segurando=true; n.entrada='auto'; n.inicioPressao=n.t; rastroAtivo=n; continue; }
      if (auto && t >= n.t) { acertar(n, 0, t); continue; }
      if (t > n.t + JAN) { n.feito = true; placar.combo = 0; placar.miss++; popups.push({ t0:t, tipo:'miss', txt:'MISS', cor:'#72aaff', y:alturaAlvo(n.lane, t) - 78 }); placar.hp -= dificuldadeJogo === 'dificil' && usarFaixaAnalisada() ? 5 : 20; hurtT = t; placar.fever = Math.max(0, placar.fever - 10); sfx(110, .15, 'sawtooth', .08); }
    }
    while (notas[primeiraNotaPendente]?.feito) primeiraNotaPendente++;
    const bossAposMusica = dificuldadeJogo === 'dificil' && usarFaixaAnalisada();
    if (dificuldadeJogo === 'dificil' && boss && !boss.ativo && (bossAposMusica ? t >= FIM : boss.ingredientesDerrotados >= INGREDIENTES_ANTES_DO_BOSS)) {
      boss.ativo = true; boss.proximoAtaque = t + 2; popups.push({t0:t,tipo:'great',txt:'O BOSS CHEGOU!',cor:'#ff4a9b',y:270});
      primeiraNotaPendente = notas.length;
      rastroAtivo = null;
      mostrarVideoBoss();
    }
    atualizarAtaqueBoss(t);
    resolverTirosBoss(t);
    if (placar.hp <= 0) fimTela = { venceu: false };
    else if ((boss?.derrotadoEm != null && t - boss.derrotadoEm > 1.4) || (t > FIM && dificuldadeJogo !== 'dificil')) fimTela = { venceu:true };
    if (fimTela && !auto) {
      formNomeRanking.reset();
      nomePartida.disabled = botaoSalvarRanking.disabled = false;
      botaoSalvarRanking.textContent = 'Salvar no ranking';
      formNomeRanking.hidden = false;
    }
    musica(t);
  }
  function bater(lane, entrada = 'pointer') {
    if (!rodando || pausado || fimTela) return;
    const t = tempo();
    if (boss?.ativo) {
      faixaJogador=lane;
      if (lane===1) {
        inicioPuloBoss=t; boss.puloValor=window.gsap ? 0 : null;
        if (window.gsap) gsap.to(boss,{puloValor:1,duration:.34,repeat:1,yoyo:true,ease:'power1.out',overwrite:true,onComplete:()=>{faixaJogador=0;inicioPuloBoss=-9;}});
      } else inicioPuloBoss=-9;
      ataque = { t, lane };
      acertarBoss(t, lane);
      return;
    }
    else faixaJogador=lane;
    if (!rastroAtivo) {
      const rastro = notas.find(n => !n.feito && n.duracao && n.lane === lane && Math.abs(n.t - t) <= JAN);
      if (rastro) {
        rastro.segurando = true; rastro.entrada = entrada; rastro.inicioPressao = t; rastro.proximoConfete = t + .12; rastroAtivo = rastro;
        emitirConfeteRastro(rastro, t, 10);
        ataque = { t, lane }; return;
      }
    }
    let alvo = null;
    for (const n of notas) if (!n.feito && !n.duracao && n.lane === lane && Math.abs(n.t - t) <= JAN && (!alvo || n.t < alvo.t)) alvo = n;
    if (alvo) acertar(alvo, t - alvo.t, t); else { ataque = { t, lane }; sfx(200, .05, 'triangle', .05); }
  }

  // ---------- Áudio (música e efeitos sintetizados) ----------
  function sfx(f, d, tipo, vol, quando) {
    const o = ac.createOscillator(), v = ac.createGain(), s = quando || ac.currentTime;
    o.type = tipo; o.frequency.value = f; v.gain.setValueAtTime(vol, s); v.gain.exponentialRampToValueAtTime(.001, s + d);
    o.connect(v); v.connect(ac.destination); o.start(s); o.stop(s + d);
  }
  function ruido(s, d, vol, filtro) {
    const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), v = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = filtro;
    src.buffer = b; v.gain.setValueAtTime(vol, s); v.gain.exponentialRampToValueAtTime(.001, s + d); src.connect(f); f.connect(v); v.connect(ac.destination); src.start(s);
  }
  const MUSICAS = [{ raiz:[110,110,130.8,98], arp:[1,1.5,2,1.5,1.25,1.5,2,2.5], tipo:'sawtooth', brilho:'square' }, { raiz:[146.8,130.8,110,98], arp:[1,1.25,1.5,2,2.5,2,1.5,1.25], tipo:'triangle', brilho:'sine' }, { raiz:[98,123.5,146.8,123.5], arp:[1,1.5,1.25,2,1.5,2.5,2,1.5], tipo:'sine', brilho:'triangle' }, { raiz:[130.8,164.8,146.8,123.5], arp:[1,1.25,1.5,2,1.5,2.5,2,1.25], tipo:'sawtooth', brilho:'square' }, { raiz:[164.8,146.8,196,130.8], arp:[1,1.5,2,2.5,1.25,2,1.5,2.5], tipo:'sawtooth', brilho:'square' }, { raiz:[196,164.8,146.8,174.6], arp:[1,1.5,2,1.25,2.5,2,1.5,2.5], tipo:'triangle', brilho:'square' }];
  function musica() {   // agenda colcheias com antecedência
    if (faixaAnalisadaTocando) return;
    const passo = SPB / 2, ate = ac.currentTime + .35;
    while (T0 + proxStep * passo < ate) {
      const s = proxStep, quando = T0 + s * passo, beat = Math.floor(s / 2), barra = Math.floor(beat / 4), arranjo = MUSICAS[musicaJogo] || MUSICAS[0];
      if (quando >= ac.currentTime - .05) {
        if (s % 2 === 0) { const o = ac.createOscillator(), v = ac.createGain(); o.frequency.setValueAtTime(150, quando); o.frequency.exponentialRampToValueAtTime(40, quando + .15);
          v.gain.setValueAtTime(.35, quando); v.gain.exponentialRampToValueAtTime(.001, quando + .2); o.connect(v); v.connect(ac.destination); o.start(quando); o.stop(quando + .2); }
        if (s % 4 === 2) ruido(quando, .12, .18, 1500);
        ruido(quando, .04, .05, 7000);
        const raiz = arranjo.raiz[barra % 4]; sfx(raiz, passo * .9, arranjo.tipo, .09, quando);
        if (barra >= 2) sfx(raiz * 4 * arranjo.arp[s % 8], passo * .8, arranjo.brilho, .035, quando);
      }
      proxStep++;
    }
  }

  // ---------- Controle ----------
  const avisoInicio = document.getElementById('inicio-corrida');
  const contagemInicio = document.getElementById('contagem-corrida');
  let inicioPendente = null;

  async function contarInicio(inicio) {
    contagemInicio.textContent = '3';
    contagemInicio.dataset.contando = '';
    avisoInicio.hidden = false;
    for (const passo of ['2', '1', '']) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      if (inicioPendente !== inicio) return;
      contagemInicio.textContent = passo;
    }
    delete contagemInicio.dataset.contando;
  }

  function configurar(dificuldade, musica) {
    dificuldadeJogo = ['facil','normal','dificil'].includes(dificuldade) ? dificuldade : 'normal';
    musicaJogo = Math.max(0, Math.min(5, Number(musica) || 0));
    const faixaEspecialNormal = dificuldadeJogo === 'normal' && usarFaixaAnalisada();
    const faixaEspecialDificil = dificuldadeJogo === 'dificil' && usarFaixaAnalisada();
    JAN = dificuldadeJogo === 'facil' ? 0.19 : faixaEspecialDificil ? 0.065 : dificuldadeJogo === 'dificil' ? 0.10 : faixaEspecialNormal ? 0.12 : 0.14;
    PERF = dificuldadeJogo === 'facil' ? 0.09 : faixaEspecialDificil ? 0.03 : dificuldadeJogo === 'dificil' ? 0.05 : faixaEspecialNormal ? 0.06 : 0.07;
    const videoSrc = dificuldadeJogo === 'normal' ? 'img/syncolatie_fundo_chocolate.mp4' : 'img/fundo_janela.mp4';
    if (videoJogo.getAttribute('src') !== videoSrc) videoJogo.src = videoSrc;
  }
  async function iniciar() {
    if (rodando || inicioPendente) return;
    const inicio = Symbol();
    inicioPendente = inicio;
    const contagem = contarInicio(inicio);
    esconderVideoBoss();
    if (dificuldadeJogo !== 'facil') videoJogo.play().catch(() => {});
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') await ac.resume();
    const precisaFaixaAnalisada = usarFaixaAnalisada();
    const carregarFaixa = precisaFaixaAnalisada ? prepararFaixaAnalisada() : Promise.resolve(null);
    const [fundo, , , faixaCarregada] = await Promise.all([bgPronto || carregarFundo(), carregarPoses(), contagem, carregarFaixa]);
    if (inicioPendente !== inicio) return;
    if (precisaFaixaAnalisada && !faixaCarregada) {
      inicioPendente = null; avisoInicio.hidden = true;
      const avisoAudio = document.getElementById('aviso');
      const arquivo = ARQUIVOS_FAIXAS_ANALISADAS.get(musicaJogo);
      avisoAudio.textContent = `Não consegui carregar a música. Confira o arquivo musics/${arquivo}.`;
      avisoAudio.classList.add('mostrar');
      setTimeout(() => avisoAudio.classList.remove('mostrar'), 4000);
      irPara('config-musica');
      return;
    }
    bgPronto = fundo;
    botoesArcadePressionados.clear();
    novoJogo(); pararFaixaAnalisada();
    T0 = ac.currentTime + .4; iniciarFaixaAnalisada(); rodando = true; cancelAnimationFrame(raf); clearTimeout(timer); quadro();
    inicioPendente = null;
    avisoInicio.hidden = true;
  }
  function salvarResultado() {
    if (formNomeRanking.hidden || pontuacaoRegistrada) return;
    if (!registrarPontuacao(placar.score, nomePartida.value)) {
      botaoSalvarRanking.textContent = 'Tentar salvar de novo';
      return;
    }
    pontuacaoRegistrada = true;
    nomePartida.disabled = botaoSalvarRanking.disabled = true;
    botaoSalvarRanking.textContent = 'Pontuação salva';
  }
  formNomeRanking.addEventListener('submit', e => { e.preventDefault(); salvarResultado(); });

  function fecharResultado() {
    salvarResultado();
    formNomeRanking.hidden = true;
  }
  function parar() { fecharResultado(); esconderVideoBoss(); videoJogo.pause(); inicioPendente = null; avisoInicio.hidden = true; rodando = false; rastroAtivo = null; cancelAnimationFrame(raf); pararFaixaAnalisada(); if (ac && ac.state === 'running') ac.suspend().then(() => ac.resume()); proxStep = 1e9; }
  function reiniciar() { fecharResultado(); rodando = false; cancelAnimationFrame(raf); proxStep = 0; iniciar(); }
  function pausar() { if (fimTela) return; pausado = !pausado; pausado ? ac.suspend() : ac.resume(); }
  function tecla(e) {
    if (formNomeRanking.contains(e.target) && e.key !== 'Escape') return;
    if (inicioPendente) return;
    const k = e.key.toLowerCase();
    if (e.repeat) return;
    if (k === 'escape' || k === 'p') { fimTela ? irPara('inicial') : pausar(); }
    else if (k === 'a') auto = !auto;
    else if (k === 'enter' && fimTela) reiniciar();
    else if (['arrowdown', 's', 'd', 'j'].includes(k) || (k===' ' && !boss?.ativo)) { e.preventDefault(); bater(0, e.code || k); }
    else if (['arrowup', 'w', 'f', 'k'].includes(k)) { e.preventDefault(); bater(1, e.code || k); }
  }
  function posicaoCanvas(e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * CW, y: (e.clientY - r.top) / r.height * CH };
  }

  function botaoNaPosicao({ x, y }) {
    if (pausado && x > 540 && x < 1132) {
      if (y > 415 && y < 585) return 'continuar';
      if (y > 590 && y < 760) return 'menu';
    } else if (fimTela && y > 750 && y < 900) {
      if (x > 320 && x < 795) return 'continuar';
      if (x > 875 && x < 1350) return 'menu';
    } else if (!pausado && !fimTela && x > CW - 136 && y < 140) return 'pausar';
    return null;
  }

  function atualizarHoverCanvas() {
    const ativo = ponteiroCanvas && botaoNaPosicao(ponteiroCanvas);
    if (ativo === botaoCanvasAtivo) return;
    botaoCanvasAtivo = ativo;
    cv.style.cursor = ativo ? 'pointer' : '';
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const destino = { pausar: 1, continuar: 1, menu: 1 };
    if (ativo && !reduzir) destino[ativo] = 1.08;
    if (window.gsap && !reduzir) gsap.to(escalasBotoes, { ...destino, duration: .22, ease: 'power2.out', overwrite: true });
    else {
      window.gsap?.killTweensOf(escalasBotoes);
      Object.assign(escalasBotoes, destino);
    }
  }

  cv.addEventListener('pointermove', e => { ponteiroCanvas = e.pointerType === 'touch' ? null : posicaoCanvas(e); });
  cv.addEventListener('pointerleave', () => { ponteiroCanvas = null; });
  cv.addEventListener('pointerdown', e => {
    const posicao = posicaoCanvas(e);
    const botaoClicado = botaoNaPosicao(posicao);
    if (botaoClicado === 'pausar') pausar();
    else if (botaoClicado === 'continuar') pausado ? pausar() : reiniciar();
    else if (botaoClicado === 'menu') {
      if (pausado) { pausado = false; ac.resume(); }
      irPara('inicial');
    } else if (!pausado && !fimTela) bater(posicao.y < 500 ? 1 : 0, 'pointer');
  });
  document.addEventListener('keyup', e => soltarRastro(e.code || e.key.toLowerCase()));
  document.addEventListener('pointerup', () => soltarRastro('pointer'));
  document.addEventListener('pointercancel', () => soltarRastro('pointer'));
  return { iniciar, parar, tecla, configurar };
})();






