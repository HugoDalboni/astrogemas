/* Tela da partida: placar no alto, tabuleiro no meio e reforços embaixo.
   Vidas: quando os movimentos acabam, gastar 1 vida dá +10 movimentos e a partida continua; sem vidas
   ou desistindo, a fase recomeça. Os reforços só são gastos quando você vence (perder, recomeçar ou sair
   devolve os usados) e, depois de 3 derrotas seguidas, o jogo oferece 5 movimentos extras de graça. */
(function (CC) {
  'use strict';
  const U = CC.ui, I = U.ICONES, T = () => CC.telas;
  const fmt = (n) => Math.round(n).toLocaleString('pt-BR');

  U.registrar('partida', {
    montar(el, dados) {
      this.el = el; this.n = dados.n; this.fase = CC.fases[this.n - 1];
      CC.ceu.mudarTema(CC.capitulos[this.fase.capitulo].ceu);
      el.innerHTML = `<div class="partida">
        <header class="hud">
          <div class="hud-esq"><button class="bt-ic" id="pausa" aria-label="Pausa">${I.pausa}</button><button class="vida-hud" id="vidahud" aria-label="Vidas">${I.vida}<b></b></button></div>
          <div class="hud-meio"><small>${CC.capitulos[this.fase.capitulo].nome}</small><b>Fase ${this.n}</b></div>
          <div class="movs" id="movs"><b>0</b><small>movimentos</small></div>
        </header>
        <ul class="objetivos" id="objs"></ul>
        <div class="barra" id="barra"><div class="enchendo"></div><span class="marca" data-i="2"></span><span class="marca" data-i="3"></span><b class="pontos">0</b></div>
        <div class="area-tab"><canvas id="tab"></canvas><div class="faixa-modo" hidden></div></div>
        <footer class="reforcos">
          ${['martelo', 'troca', 'embaralhar'].map((k) => `<button class="ref" data-ref="${k}"><span class="ref-ic">${I[k]}</span><span class="ref-nome">${{ martelo: 'Martelo', troca: 'Troca livre', embaralhar: 'Embaralhar' }[k]}</span><b class="qtd"></b></button>`).join('')}
        </footer></div>`;
      U.$('#pausa', el).onclick = () => { CC.som.tocar('botao'); this.pausa(); };
      U.$('#vidahud', el).onclick = () => { CC.som.tocar('botao'); T().semVidas(true); };
      U.$$('.ref', el).forEach((b) => (b.onclick = () => this.reforco(b.dataset.ref)));
      U.$('#objs', el).onclick = () => { CC.som.tocar('botao'); this.mostrarObjetivo(); };
      this.iniciar();
    },
    iniciar() {
      if (this.vista) this.vista.destruir();
      this.m = new CC.Motor(this.fase, ((Date.now() * 2654435761) ^ (Math.random() * 1e9)) >>> 0);
      this.usados = { martelo: 0, troca: 0, embaralhar: 0 }; this.ajudaUsada = false; this.fim = false; this.modo = null;
      const primeira = this.n === 1 && !CC.jogador.fase(1);
      this.vista = new CC.Vista(U.$('#tab', this.el), this.m, {
        aoTrocar: (a, b) => this.trocar(a, b), aoMartelo: (r, c) => this.martelo(r, c), aoTocarEspecial: (r, c) => this.tocarEspecial(r, c),
        aoBonus: (b) => { this.movMostrado = b.resta; const mv = U.$('#movs', this.el); U.$('b', mv).textContent = b.resta; mv.classList.remove('pulsa'); void mv.offsetWidth; mv.classList.add('pulsa'); },
        aoPasso: (p) => { if (this.mostrado != null) this.mostrado += p.pontos || 0; this.hud(); }, dicaDepois: primeira ? 1200 : CC.config.dicaDepoisDe
      });
      this.montarObjetivos(); this.hud(); this.mostrarObjetivo();
    },
    /* Quadro do objetivo no começo da fase; some sozinho ou com um toque. */
    mostrarObjetivo() {
      const area = U.$('.area-tab', this.el), velho = U.$('.banner-obj', area); if (velho) velho.remove();
      const b = document.createElement('div'); b.className = 'banner-obj';
      b.innerHTML = `<h3>Objetivo</h3>${CC.telas.objetivosHTML(this.m.objetivos)}<p><b>${this.m.mov}</b> movimentos</p><small>Toque para jogar</small>`;
      area.appendChild(b); requestAnimationFrame(() => b.classList.add('visivel'));
      const fechar = () => { b.classList.remove('visivel'); setTimeout(() => b.remove(), 300); };
      b.onclick = fechar; setTimeout(fechar, 3200);
    },
    async tocarEspecial(r, c) {
      if (this.fim || this.vista.travado) return;
      if (this.modo === 'troca') { this.vista.sel = [r, c]; return; }
      const res = this.m.ativarToque(r, c); if (!res.ok) return;
      CC.som.vibrar(20);
      await this.animar(res.passos); this.hud(); this.conferir();
    },
    montarObjetivos() {
      U.$('#objs', this.el).innerHTML = this.m.objetivos.map((o, i) => `<li data-i="${i}" title="${U.esc(T().textoObjetivo(o))}"><img src="${T().iconeObjetivo(o)}" alt=""><b></b><span class="ok">${I.check}</span></li>`).join('');
      const [, s2, s3] = this.fase.estrelas, max = s3 * 1.12;
      U.$('.marca[data-i="2"]', this.el).style.left = (s2 / max) * 100 + '%';
      U.$('.marca[data-i="3"]', this.el).style.left = (s3 / max) * 100 + '%';
      U.$$('.marca', this.el).forEach((m) => { m.innerHTML = I.estrela; });
      this.max = max;
    },
    /* anima e faz o placar subir passo a passo (o motor já sabe o total, mas a tela só soma o que já estourou) */
    async animar(passos) {
      this.mostrado = this.m.pontos - passos.reduce((s, p) => s + (p.pontos || 0), 0);
      try { await this.vista.animar(passos); } finally { this.mostrado = null; this.movMostrado = null; }
    },
    hud() {
      const m = this.m, el = this.el, pts = this.mostrado != null ? this.mostrado : m.pontos, movs = this.movMostrado != null ? this.movMostrado : m.mov;
      U.$('#vidahud b', el).textContent = CC.jogador.vidas();
      const mv = U.$('#movs', el), b = U.$('b', mv), antes = +b.textContent;
      b.textContent = movs; mv.classList.toggle('poucos', movs <= 5);
      if (antes !== movs) { mv.classList.remove('pulsa'); void mv.offsetWidth; mv.classList.add('pulsa'); }
      m.objetivos.forEach((o, i) => {
        const li = U.$(`#objs li[data-i="${i}"]`, el), falta = Math.max(0, o.n - m.progresso(o));
        U.$('b', li).textContent = o.tipo === 'pontos' ? fmt(falta) : falta;
        if (!falta && !li.classList.contains('feito')) { li.classList.add('feito'); CC.som.tocar('estrelaGanha', 2); }
      });
      U.$('.enchendo', el).style.width = Math.min(100, (pts / this.max) * 100) + '%';
      U.$('.pontos', el).textContent = fmt(pts);
      const [, s2, s3] = this.fase.estrelas;
      U.$('.marca[data-i="2"]', el).classList.toggle('on', pts >= s2);
      U.$('.marca[data-i="3"]', el).classList.toggle('on', pts >= s3);
      const R = CC.jogador.d.reforcos;
      U.$$('.ref', el).forEach((bt) => { const k = bt.dataset.ref; U.$('.qtd', bt).textContent = R[k]; bt.classList.toggle('vazio', !R[k]); bt.classList.toggle('ativo', this.modo === k); });
    },

    async trocar(a, b) {
      if (this.fim || this.vista.travado) return;
      const livre = this.modo === 'troca';
      const r = this.m.trocar(a[0], a[1], b[0], b[1], livre);
      if (!r.ok) { if (r.troca) await this.vista.animInvalida(a, b); return; }
      if (livre) this.gastar('troca');
      await this.animar(r.passos); this.hud(); this.conferir();
    },
    async martelo(r, c) {
      if (this.fim || this.vista.travado) return;
      const res = this.m.martelo(r, c); if (!res.ok) return;
      this.gastar('martelo');
      await this.animar(res.passos); this.hud(); this.conferir();
    },
    gastar(k) { CC.jogador.usar(k); this.usados[k]++; this.modo = null; this.vista.modo = null; this.faixa(null); this.hud(); },
    async reforco(k) {
      if (this.fim || this.vista.travado) return;
      CC.som.tocar('botao');
      if (this.modo === k) { this.modo = null; this.vista.modo = null; this.faixa(null); this.hud(); return; }
      if (!CC.jogador.d.reforcos[k]) { U.avisar('Você ganha mais reforços a cada 5 fases concluídas.'); return; }
      if (k === 'embaralhar') {
        this.gastar('embaralhar');
        const r = this.m.reforcoEmbaralhar(); await this.animar(r.passos); this.hud(); this.conferir(); return;
      }
      this.modo = k; this.vista.modo = k === 'martelo' ? 'martelo' : null; this.vista.sel = null;
      this.faixa(k === 'martelo' ? 'Toque numa casa para quebrar' : 'Troque duas joias vizinhas, mesmo sem combinar');
      this.hud();
    },
    faixa(txt) { const f = U.$('.faixa-modo', this.el); f.hidden = !txt; if (txt) f.innerHTML = `${U.esc(txt)} <button id="cancela-modo">Cancelar</button>`; if (txt) U.$('#cancela-modo', f).onclick = () => this.reforco(this.modo); },
    devolverReforcos() { CC.jogador.devolver(this.usados); this.usados = { martelo: 0, troca: 0, embaralhar: 0 }; },

    async conferir() {
      if (this.fim) return;
      if (this.m.completo()) { this.fim = true; await this.vitoria(); }
      else if (this.m.mov <= 0) { this.fim = true; this.derrota(); }
    },
    async vitoria() {
      const v = this.vista;
      CC.som.tocar('vitoria'); CC.som.vibrar([30, 40, 30]);
      v.texto(v.ox + v.L * this.m.W / 2, v.oy + v.L * this.m.H * 0.4, 'Fase concluída!', '#ffe58a', true); v.fogos(6);
      await new Promise((r) => setTimeout(r, 900));
      if (this.m.mov > 0 || this.m.especiaisNoTabuleiro().length) {
        v.texto(v.ox + v.L * this.m.W / 2, v.oy + v.L * this.m.H * 0.4, this.m.mov > 0 ? 'Movimentos viram especiais!' : 'Estourando os especiais!', '#bfe8ff', true);
        this.movMostrado = this.m.mov; const passos = this.m.bonusFinal(); await this.animar(passos); this.hud();
      }
      if (CC.gerador) CC.gerador.garantir(this.n + 10);   // abre o próximo capítulo gerado
      const nova = !CC.jogador.fase(this.n), est = this.m.estrelas(), presente = CC.jogador.vitoria(this.n, est, this.m.pontos), ultima = this.n === CC.fases.length;
      const recorde = CC.jogador.fase(this.n).pontos;
      const p = U.folha(`<div class="resultado"><h2>${ultima ? 'Você acendeu o céu inteiro!' : 'Fase concluída!'}</h2>
        <div class="ests gigantes">${U.estrelasHTML(0)}</div>
        <p class="pontos-final"><b>${fmt(this.m.pontos)}</b> pontos${recorde > this.m.pontos ? ` <small>recorde ${fmt(recorde)}</small>` : ''}</p>
        ${nova ? `<p class="presente-aviso vida-ganha">${I.vida} +1 vida (agora você tem ${CC.jogador.vidas()})</p>` : ''}
        ${presente ? `<p class="presente-aviso">${I.presente} Presente: +1 martelo, +1 troca livre e +1 embaralhar</p>` : ''}
        <div class="dupla"><button class="bt claro" id="mapa">Mapa</button>${ultima ? '' : '<button class="bt" id="prox">Próxima fase</button>'}</div></div>`, { fechar: false, classe: 'vitoria' });
      U.$$('.est', p).forEach((s, i) => { if (i < est) setTimeout(() => { s.classList.add('on', 'surge'); CC.som.tocar('estrelaGanha', i); }, 350 + i * 380); });
      confete(p);
      U.$('#mapa', p).onclick = () => { CC.som.tocar('botao'); U.fecharFolha(); U.mostrar('mapa'); };
      if (!ultima) U.$('#prox', p).onclick = () => { CC.som.tocar('botao'); U.fecharFolha(); CC.telas.preFase(this.n + 1); };
    },
    /* Acabaram os movimentos: gastar 1 vida dá +10 e a partida continua; sem vidas (ou desistindo), a fase acaba. */
    derrota() {
      const J = CC.jogador, vidas = J.vidas(), V = CC.config.vidaMovimentos;
      CC.som.tocar('derrota');
      if (!vidas) { this.perdeu(true); return; }
      const p = U.folha(`<div class="resultado"><h2>Acabaram os movimentos</h2><ul class="objs">${this.faltaHTML()}</ul>
        <div class="continuar"><div class="coracao-grande">${I.vida}<b>${vidas}</b></div>
        <p>Gaste 1 vida e ganhe <b>+${V} movimentos</b> para continuar daqui.</p>
        <button class="bt grande" id="continuar">Continuar com +${V}</button></div>
        <button class="bt claro" id="desistir">Desistir</button></div>`, { fechar: false });
      U.$('#continuar', p).onclick = () => {
        J.perderVida(); CC.som.tocar('ajuda'); U.fecharFolha();
        this.m.mov += V; this.fim = false; this.hud();
        const vv = U.$('#vidahud', this.el); vv.classList.remove('pulsa'); void vv.offsetWidth; vv.classList.add('pulsa');
        this.vista.texto(this.vista.ox + this.vista.L * this.m.W / 2, this.vista.oy + this.vista.L * this.m.H * 0.4, `+${V} movimentos`, '#bfe8ff', true);
      };
      U.$('#desistir', p).onclick = () => { CC.som.tocar('botao'); U.fecharFolha(); this.perdeu(false); };
    },
    faltaHTML() {
      return this.m.objetivos.filter((o) => this.m.progresso(o) < o.n)
        .map((o) => `<li><img src="${T().iconeObjetivo(o)}" alt=""><span>faltou ${o.tipo === 'pontos' ? fmt(o.n - this.m.pontos) + ' pontos' : o.n - this.m.progresso(o)}</span></li>`).join('');
    },
    /* A fase acabou sem cumprir o objetivo: recomeça do zero (os reforços usados voltam). */
    perdeu(semVidas) {
      const usou = Object.values(this.usados).some(Boolean), seguidas = CC.jogador.derrota(this.n); this.devolverReforcos(); this.hud();
      const ajuda = seguidas >= CC.config.ajudaDepoisDe && !this.ajudaUsada;
      const p = U.folha(`<div class="resultado"><h2>${semVidas ? 'Acabaram as vidas' : 'Fase perdida'}</h2><ul class="objs">${this.faltaHTML()}</ul>
        ${ajuda ? `<div class="ajuda"><p>Esta fase está difícil. Quer continuar daqui com mais ${CC.config.ajudaMovimentos} movimentos, de graça?</p><button class="bt" id="ajuda">Continuar com +${CC.config.ajudaMovimentos}</button></div>` : ''}
        <p class="nota" id="prox-vida">${semVidas ? 'Você ganha 1 vida a cada fase nova vencida, e elas voltam com o tempo.' : ''}</p>
        ${usou ? '<p class="nota">Os reforços usados voltaram.</p>' : ''}
        <div class="dupla"><button class="bt claro" id="mapa">Mapa</button><button class="bt ${ajuda ? 'claro' : ''}" id="denovo">Recomeçar</button></div></div>`, { fechar: false });
      U.$('#mapa', p).onclick = () => { CC.som.tocar('botao'); U.fecharFolha(); U.mostrar('mapa'); };
      U.$('#denovo', p).onclick = () => { CC.som.tocar('botao'); U.fecharFolha(); this.iniciar(); };
      if (ajuda) U.$('#ajuda', p).onclick = () => {
        CC.som.tocar('ajuda'); U.fecharFolha(); this.ajudaUsada = true; this.m.mov += CC.config.ajudaMovimentos; this.fim = false; this.hud();
        this.vista.texto(this.vista.ox + this.vista.L * this.m.W / 2, this.vista.oy + this.vista.L * this.m.H * 0.4, `+${CC.config.ajudaMovimentos} movimentos`, '#bfe8ff', true);
      };
    },
    pausa() {
      if (this.fim) return;
      const J = CC.jogador;
      const p = U.folha(`<h2>Pausa</h2><div class="opcoes">
        <label class="opcao"><span>Efeitos sonoros</span><input type="checkbox" data-aj="som" ${J.ajuste('som') ? 'checked' : ''}><i></i></label>
        <label class="opcao"><span>Música</span><input type="checkbox" data-aj="musica" ${J.ajuste('musica') ? 'checked' : ''}><i></i></label></div>
        <button class="bt" data-fechar>Continuar</button><div class="dupla"><button class="bt claro" id="mapa">Mapa</button><button class="bt claro" id="recomecar">Recomeçar</button></div>
        <p class="nota">Sair ou recomeçar não gasta vida; reforços usados voltam.</p>`);
      U.$$('[data-aj]', p).forEach((c) => (c.onchange = () => { J.ajuste(c.dataset.aj, c.checked); if (c.dataset.aj === 'musica') CC.som.musica(c.checked); }));
      U.$('#mapa', p).onclick = () => { CC.som.tocar('botao'); this.devolverReforcos(); U.fecharFolha(); U.mostrar('mapa'); };
      U.$('#recomecar', p).onclick = () => { CC.som.tocar('botao'); this.devolverReforcos(); U.fecharFolha(); this.iniciar(); };
    },
    sair() { if (this.vista) { this.vista.destruir(); this.vista = null; } },
    voltar() { if (!this.fim) this.pausa(); return true; }
  });

  function confete(folha) {
    const c = document.createElement('canvas'); c.className = 'confete'; folha.parentElement.appendChild(c);
    const ctx = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight, cores = CC.arte.JOIAS.map((j) => j.base);
    const ps = Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: -20 - Math.random() * H * 0.5, vx: (Math.random() - 0.5) * 60, vy: 120 + Math.random() * 160, r: Math.random() * 6, vr: (Math.random() - 0.5) * 8, cor: cores[Math.floor(Math.random() * cores.length)], t: 4 + Math.random() * 5 }));
    let ult = performance.now();
    const q = (ms) => {
      const dt = Math.min(0.05, (ms - ult) / 1000); ult = ms; ctx.clearRect(0, 0, W, H); let vivos = 0;
      for (const p of ps) { p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; if (p.y < H + 20) vivos++; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.cor; ctx.fillRect(-p.t / 2, -p.t, p.t, p.t * 2); ctx.restore(); }
      if (vivos && c.isConnected) requestAnimationFrame(q); else c.remove();
    };
    requestAnimationFrame(q);
  }
})(globalThis.CC = globalThis.CC || {});
