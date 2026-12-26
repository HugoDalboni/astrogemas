/* Telas de início e mapa, e as janelas de antes da fase, ajustes e "como jogar". */
(function (CC) {
  'use strict';
  const U = CC.ui, I = U.ICONES, A = CC.arte;
  const icones = {};
  const ic = (tipo, cor) => { const k = tipo + (cor || 0); if (!icones[k]) icones[k] = A.icone(tipo, cor, 96); return icones[k]; };

  const PLURAIS = ['diamantes azuis', 'hexágonos rosa', 'gotas douradas', 'triângulos verdes', 'joias redondas violeta', 'joias quadradas coral'];
  const NOMES_ESP = { lh: 'Estrela cadente', lv: 'Estrela cadente', cometa: 'Asteroide', bomba: 'Sol', prisma: 'Buraco negro' };
  function textoObjetivo(o) {
    switch (o.tipo) {
      case 'pontos': return `Faça ${o.n.toLocaleString('pt-BR')} pontos`;
      case 'cor': return `Junte ${o.n} ${PLURAIS[o.cor]}`;
      case 'especial': return `Estoure ${o.n} joias especiais`;
      case 'nuvem': return 'Limpe todas as nuvens';
      case 'gelo': return 'Quebre todo o gelo';
      case 'bloco': return 'Quebre todo o cristal bruto';
      case 'estrela': return o.presos ? 'Liberte os bichinhos presos no gelo e leve à liberdade' : 'Leve os bichinhos à liberdade';
      case 'tesouro': return 'Encontre os tesouros';
    }
    return '';
  }
  function iconeObjetivo(o) { return ic(o.tipo === 'cor' ? 'cor' : o.tipo, o.cor); }
  /* Quadro grande com os objetivos, mostrado no começo da fase (e ao tocar nos objetivos do alto). */
  function objetivosHTML(objs) { return `<ul class="objs">${objs.map((o) => `<li><img src="${iconeObjetivo(o)}" alt=""><span>${textoObjetivo(o)}</span></li>`).join('')}</ul>`; }

  const ENSINOS = {
    troca: { titulo: 'Como jogar', texto: 'Arraste uma joia para trocar com a vizinha (ou toque numa e depois na outra). Junte 3 ou mais iguais em linha para estourar.', icones: [['cor', 0], ['cor', 0], ['cor', 0]] },
    cor: { titulo: 'Juntar cores', texto: 'Estoure as joias da cor pedida. O contador no alto mostra quantas faltam.', icones: [['cor', 0]] },
    especiais: { titulo: 'Joias especiais', especiais: true },
    nuvem: { titulo: 'Nuvens', texto: 'Estoure as joias que estão em cima das nuvens para limpar o céu. A nuvem rosa tem duas camadas.', icones: [['nuvem']] },
    estrela: { titulo: 'Bichinhos', texto: 'Leve os bichinhos à liberdade: abra caminho embaixo deles até a saída brilhante no fim da coluna. Eles não estouram.', icones: [['estrela']] },
    preso: { titulo: 'Bichinhos presos', texto: 'Alguns bichinhos estão presos no gelo. Faça combinações ao lado ou use especiais para quebrar o gelo, e depois leve cada um à liberdade.', icones: [['estrela'], ['gelo']] },
    tesouro: { titulo: 'Tesouros escondidos', texto: 'O baú no canto da casa mostra um tesouro escondido embaixo da nuvem ou do cristal. Limpe a casa até o fim para pegar o tesouro.', icones: [['tesouro'], ['nuvem']] },
    gelo: { titulo: 'Gelo', texto: 'O gelo prende a joia. Qualquer combinação ao lado quebra o gelo, assim como usar a joia presa numa combinação ou acertar com um especial.', icones: [['gelo']] },
    bloco: { titulo: 'Cristal bruto', texto: 'Ele ocupa a casa. Faça combinações ao lado dele ou use especiais. Depois de quebrado, nunca volta.', icones: [['bloco']] }
  };
  function tabelaEspeciais() {
    const linhas = [
      ['lh', 0, '4 em linha', 'Estrela cadente: cruza a linha ou a coluna'],
      ['cometa', 3, 'Quadrado 2x2', 'Asteroide: cai onde mais ajuda o objetivo'],
      ['bomba', 2, 'Forma de L ou T', 'Sol: explode tudo em volta'],
      ['prisma', 0, '5 em linha', 'Buraco negro: suga todas as joias de uma cor']
    ];
    return `<ul class="especiais">${linhas.map(([e, c, como, faz]) => `<li><img src="${ic(e, c)}" alt=""><div><b>${como}</b><span>${faz}</span></div></li>`).join('')}</ul>
      <p class="nota">Toque numa joia especial para estourar na hora, ou arraste para qualquer lado e ela estoura na casa de destino (gasta um movimento). Troque dois especiais entre si para uma combinação ainda maior; dois buracos negros limpam o tabuleiro inteiro. Movimentos que sobram no fim viram especiais que estouram sozinhos.</p>`;
  }
  function ensinoHTML(k) {
    const e = ENSINOS[k]; if (!e) return '';
    return `<div class="ensino"><h3>${e.titulo}</h3>${e.especiais ? tabelaEspeciais() : `<div class="ens-icones">${e.icones.map(([t, c]) => `<img src="${ic(t, c)}" alt="">`).join('')}</div><p>${e.texto}</p>`}</div>`;
  }

  /* ---------- início ---------- */
  U.registrar('inicio', {
    montar(el) {
      CC.ceu.mudarTema('aurora');
      el.innerHTML = `<div class="inicio">
        <div class="logo"><canvas id="logo-joias" width="320" height="170" aria-hidden="true"></canvas>
          <h1>Astro<span class="h1b">gemas</span></h1><p class="slogan">Junte cristais e acenda o céu</p></div>
        <button class="bt grande" id="jogar">Jogar</button>
        <div class="linha-bts"><button class="bt-ic" id="como" aria-label="Como jogar">${I.ajuda}</button><button class="bt-ic" id="aj" aria-label="Ajustes">${I.ajustes}</button></div>
        <p class="rodape">versão ${CC.config.versao} · sem anúncios e sem compras</p></div>`;
      U.$('#jogar', el).onclick = () => { CC.som.iniciar(); CC.som.tocar('botao'); U.mostrar('mapa'); };
      U.$('#como', el).onclick = () => { CC.som.iniciar(); CC.som.tocar('botao'); comoJogar(); };
      U.$('#aj', el).onclick = () => { CC.som.iniciar(); CC.som.tocar('botao'); ajustes(); };
      this.logo(U.$('#logo-joias', el));
    },
    logo(cv) {
      const ctx = cv.getContext('2d'), d = Math.min(2, devicePixelRatio || 1); cv.width = 320 * d; cv.height = 170 * d;
      let vivo = true; this.sair = () => { vivo = false; };
      const quadro = (ms) => {
        if (!vivo) return; requestAnimationFrame(quadro);
        const t = ms / 1000; ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, 320, 170);
        const lista = [0, 1, 2, 3, 4, 5].map((k, i) => { const a = t * 0.5 + (i / 6) * Math.PI * 2; return { k, x: 160 + Math.cos(a) * 110, y: 85 + Math.sin(a) * 38, z: Math.sin(a) }; }).sort((a, b) => a.z - b.z);
        for (const j of lista) A.desenharPeca(ctx, { cor: j.k, tipo: 'joia' }, j.x, j.y, 62 * (0.75 + 0.25 * (j.z + 1) / 2) , t, 1, 0.6 + 0.4 * (j.z + 1) / 2);
        A.desenharPeca(ctx, { cor: -1, esp: 'prisma', tipo: 'joia' }, 160, 85, 78, t, 1 + Math.sin(t * 2) * 0.04, 1);
      };
      requestAnimationFrame(quadro);
    },
    voltar() { return false; }
  });

  /* ---------- mapa ---------- */
  U.registrar('mapa', {
    montar(el) {
      const J = CC.jogador, atual = J.atual();
      CC.ceu.mudarTema(CC.capitulos[CC.fases[atual - 1].capitulo].ceu);
      const R = J.d.reforcos;
      el.innerHTML = `<header class="topo-mapa"><button class="bt-ic" id="volta" aria-label="Voltar">${I.voltar}</button>
        <div class="placar vidas" id="vidas"></div>
        <div class="placar"><span class="est on">${I.estrela}</span><b>${J.totalEstrelas()}</b><small>/ ${CC.fases.length * 3}</small></div>
        <div class="mini-ref"><span>${I.martelo}<b>${R.martelo}</b></span><span>${I.troca}<b>${R.troca}</b></span><span>${I.embaralhar}<b>${R.embaralhar}</b></span></div>
        <button class="bt-ic" id="aj" aria-label="Ajustes">${I.ajustes}</button></header>
        <div class="rolagem"><div class="mapa"></div></div>`;
      U.$('#volta', el).onclick = () => { CC.som.tocar('botao'); U.mostrar('inicio'); };
      U.$('#aj', el).onclick = () => { CC.som.tocar('botao'); ajustes(); };
      const vv = U.$('#vidas', el); vv.onclick = () => { CC.som.tocar('botao'); semVidas(true); };
      const pintar = () => { if (!document.body.contains(vv)) return clearInterval(relogioMapa); vv.innerHTML = vidasHTML(); }; clearInterval(relogioMapa); pintar(); relogioMapa = setInterval(pintar, 1000);
      const mapa = U.$('.mapa', el), PASSO = 96;
      CC.capitulos.forEach((cap, ci) => {
        const fases = CC.fases.filter((f) => f.capitulo === ci);
        const sec = document.createElement('section'); sec.className = 'capitulo ceu-' + cap.ceu; sec.dataset.ceu = cap.ceu;
        const alt = fases.length * PASSO + 40, pts = fases.map((f, i) => [50 + 30 * Math.sin(i * 1.15 + ci), 40 + i * PASSO]);
        const d = pts.map(([x, y], i) => (i ? `S ${pts[i][0] + (pts[i - 1][0] - pts[i][0]) * 0.1} ${y - PASSO / 2} ${x} ${y}` : `M ${x} ${y}`)).join(' ');
        sec.innerHTML = `<div class="cap-titulo"><small>Capítulo ${ci + 1}</small><h2>${cap.nome}</h2><p>${cap.descricao}</p></div>
          <div class="trilha" style="height:${alt}px"><svg viewBox="0 0 100 ${alt}" preserveAspectRatio="none"><path d="${d}"/></svg>
          ${fases.map((f, i) => {
            const est = J.estrelas(f.n), livre = J.liberada(f.n), eAtual = f.n === atual && !J.fase(f.n);
            const presente = J.temPresente(f.n) && !J.d.presentes[f.n];
            return `<button class="no ${livre ? '' : 'trancado'} ${eAtual ? 'atual' : ''} ${f.dificil ? 'dificil' : ''} ${J.fase(f.n) ? 'feito' : ''}" data-n="${f.n}" style="left:${pts[i][0]}%;top:${pts[i][1]}px" aria-label="Fase ${f.n}${livre ? '' : ', trancada'}">
              <span class="num">${livre ? f.n : I.cadeado}</span>${J.fase(f.n) ? `<span class="ests">${U.estrelasHTML(est)}</span>` : ''}
              ${f.dificil ? '<span class="selo">Difícil</span>' : ''}${presente ? `<span class="pres" title="Presente ao concluir">${I.presente}</span>` : ''}</button>`;
          }).join('')}</div>`;
        mapa.appendChild(sec);
      });
      U.$$('.no', el).forEach((b) => (b.onclick = () => {
        const n = +b.dataset.n; CC.som.tocar('botao');
        if (!J.liberada(n)) { U.avisar('Conclua a fase anterior para liberar esta.'); return; }
        preFase(n);
      }));
      const rol = U.$('.rolagem', el), alvo = U.$(`.no[data-n="${atual}"]`, el);
      requestAnimationFrame(() => { if (alvo) rol.scrollTop = alvo.offsetTop + alvo.closest('.capitulo').offsetTop - rol.clientHeight / 2; CC.ceu.rolar(rol.scrollTop); });
      /* nave: fica ao lado da fase atual; quando uma fase nova abre, ela voa da anterior até lá */
      CC.ceu.modoMapa(true);
      const posNo = (n) => { const b = U.$(`.no[data-n="${n}"]`, el); return b ? { cap: b.closest('.trilha'), x: b.style.left, y: parseFloat(b.style.top) } : null; };
      const destino = posNo(atual), antes = J.d.naveEm && J.d.naveEm < atual ? posNo(J.d.naveEm) : null;
      if (destino) {
        const nave = document.createElement('div'); nave.className = 'nave'; nave.innerHTML = `<img src="${ic('nave', 0)}" alt=""><i class="chama"></i>`;
        const por = (p) => { if (nave.parentElement !== p.cap) p.cap.appendChild(nave); nave.style.left = `calc(${p.x} + 44px)`; nave.style.top = (p.y - 30) + 'px'; };
        if (antes && antes.cap === destino.cap) {
          por(antes); nave.classList.add('voando');
          setTimeout(() => { por(destino); CC.som.tocar('estrela'); }, 700);
          setTimeout(() => nave.classList.remove('voando'), 2000);
        } else por(destino);
        if (J.d.naveEm !== atual) { J.d.naveEm = atual; J.salvar(); }
      }
      const caps = U.$$('.capitulo', el);
      rol.addEventListener('pointerdown', (ev) => { if (!ev.target.closest('button')) CC.ceu.toque(ev.clientX, ev.clientY); });
      rol.addEventListener('scroll', () => {
        CC.ceu.rolar(rol.scrollTop);
        const meio = rol.scrollTop + rol.clientHeight / 2;
        const c = caps.find((s) => s.offsetTop <= meio && s.offsetTop + s.offsetHeight > meio); if (c) CC.ceu.mudarTema(c.dataset.ceu);
      }, { passive: true });
    },
    sair() { CC.ceu.modoMapa(false); },
    voltar() { U.mostrar('inicio'); return true; }
  });

  function preFase(n) {
    const f = CC.fases[n - 1], J = CC.jogador, est = J.estrelas(n);
    const ens = f.ensina && !J.d.vistos['ensino-' + f.ensina] ? ensinoHTML(f.ensina) : '';
    const p = U.folha(`<div class="pre"><small class="cap">${CC.capitulos[f.capitulo].nome}</small>
      <h2>Fase ${n}${f.dificil ? ' <span class="selo-txt">Difícil</span>' : ''}</h2>
      <div class="ests grandes">${U.estrelasHTML(est)}</div>
      ${objetivosHTML(new CC.Motor(f, 1).objetivos)}
      <p class="movs"><b>${f.movimentos}</b> movimentos</p>${ens}
      ${J.temPresente(n) && !J.d.presentes[n] ? `<p class="presente-aviso">${I.presente} Ao concluir: +1 de cada reforço</p>` : ''}
      <button class="bt grande" id="comecar">Jogar</button></div>`);
    U.$('#comecar', p).onclick = () => {
      CC.som.tocar('botao'); if (f.ensina) J.viu('ensino-' + f.ensina);
      U.fecharFolha(); U.mostrar('partida', { n });
    };
  }

  function ajustes() {
    const J = CC.jogador, dentroDoApp = CC.atualizacao && CC.atualizacao.disponivel();
    const linha = (k, nome) => `<label class="opcao"><span>${nome}</span><input type="checkbox" data-aj="${k}" ${J.ajuste(k) ? 'checked' : ''}><i></i></label>`;
    const p = U.folha(`<h2>Ajustes</h2><div class="opcoes">${linha('som', 'Efeitos sonoros')}${linha('musica', 'Música')}${linha('vibrar', 'Vibração')}${linha('tremor', 'Tremor da tela nas explosões')}</div>
      ${dentroDoApp ? '<button class="bt claro" id="procurar">Procurar versão nova</button>' : ''}
      <button class="bt claro" id="apagar">Apagar progresso</button>
      <p class="sobre">Astrogemas ${CC.config.versao}. Sem anúncios e sem compras. As vidas voltam sozinhas com o tempo.</p>`);
    U.$$('[data-aj]', p).forEach((c) => (c.onchange = () => {
      J.ajuste(c.dataset.aj, c.checked); CC.som.tocar('botao');
      if (c.dataset.aj === 'musica') CC.som.musica(c.checked);
    }));
    if (dentroDoApp) U.$('#procurar', p).onclick = () => { U.fecharFolha(); CC.atualizacao.procurar(true); };
    U.$('#apagar', p).onclick = () => {
      const q = U.folha(`<h2>Apagar progresso?</h2><p>Todas as estrelas e fases concluídas somem deste aparelho. Isso não dá para desfazer.</p>
        <div class="dupla"><button class="bt claro" data-fechar>Cancelar</button><button class="bt perigo" id="sim">Apagar</button></div>`);
      U.$('#sim', q).onclick = () => { J.apagar(); U.fecharFolha(); U.avisar('Progresso apagado.'); U.mostrar('inicio'); };
    };
  }
  /* Vidas: coração com o número e o tempo até a próxima. */
  let relogioMapa = 0;
  function tempo(ms) { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  function vidasHTML() {
    const J = CC.jogador, n = J.vidas(), prox = J.proximaVida();
    return `<span class="coracao">${I.vida}<b>${n}</b></span><small>${prox ? tempo(prox) : 'Cheio'}</small>`;
  }
  function semVidas(info) {
    const J = CC.jogador, n = J.vidas();
    const p = U.folha(`<div class="pre"><div class="coracao-grande">${I.vida}<b>${n}</b></div>
      <h2>${n ? 'Suas vidas' : 'Sem vidas'}</h2>
      <p>Quando os movimentos acabam, você pode gastar 1 vida para ganhar +${CC.config.vidaMovimentos} movimentos e continuar a mesma partida. Sem vidas, a fase recomeça do zero.</p>
      <p class="movs" id="prox-vida"></p><p class="nota">Você ganha 1 vida a cada fase nova vencida. Abaixo de ${CC.config.vidasMax}, uma vida volta sozinha a cada ${CC.config.vidaMinutos} minutos, e a cada ${CC.config.presenteACada} fases novas elas enchem.</p>
      <button class="bt" data-fechar>Ok</button></div>`);
    const at = () => { const ms = J.proximaVida(), e = U.$('#prox-vida', p); if (!e || !document.body.contains(e)) return clearInterval(r); e.innerHTML = ms ? `Próxima vida em <b>${tempo(ms)}</b>` : ''; };
    const r = setInterval(at, 1000); at();
  }
  function comoJogar() {
    U.folha(`<h2>Como jogar</h2>${ensinoHTML('troca')}${ensinoHTML('especiais')}
      <div class="ensino"><h3>Vidas</h3><p>Acabaram os movimentos? Gaste 1 vida para ganhar +10 movimentos e seguir na mesma partida, ou desista. Sem vidas, a fase recomeça. Você ganha 1 vida a cada fase nova vencida, e abaixo de 5 elas voltam sozinhas com o tempo. Não há compra de vidas.</p></div>
      <div class="ensino"><h3>Jogo justo</h3><p>Nenhum obstáculo volta depois de quebrado. Se não houver jogada, o tabuleiro é embaralhado de graça. Depois de 3 derrotas seguidas na mesma fase, o céu oferece 5 movimentos extras. Os reforços só são gastos quando você vence: se perder, eles voltam.</p></div>`, { classe: 'longa' });
  }

  CC.telas = { textoObjetivo, iconeObjetivo, objetivosHTML, preFase, semVidas, vidasHTML, ajustes, comoJogar, ic, NOMES_ESP };
})(globalThis.CC = globalThis.CC || {});
