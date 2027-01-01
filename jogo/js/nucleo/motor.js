/* Motor do tabuleiro: só regras, nada de tela. Roda no navegador e no Node (testes e robô).
   Cada jogada devolve uma lista de "passos" (troca, explosão, queda, coleta, embaralhar) que a tela anima.
   Princípios de jogo justo: nenhum obstáculo se regenera ou se espalha, o sorteio das peças é uniforme
   (não há ajuste escondido de dificuldade) e, se o tabuleiro ficar sem jogada, ele é embaralhado de graça. */
(function (CC) {
  'use strict';

  /* Sorteio com semente (mulberry32). O estado fica num número, para dar para copiar o motor. */
  class Sorteio {
    constructor(semente) { this.s = semente >>> 0; }
    prox() {
      this.s = (this.s + 0x6D2B79F5) | 0; let t = this.s;
      t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    int(n) { return Math.floor(this.prox() * n); }
    um(lista) { return lista[this.int(lista.length)]; }
  }

  const PONTOS = { peca: 10, camada: 20, estrela: 500, tesouro: 300, criar: { lh: 60, lv: 60, cometa: 40, bomba: 80, prisma: 120 }, sobra: 250, faxina: 200 };
  const VIZ = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const chave = (r, c) => r * 64 + c;

  /* Legenda do mapa de cada fase (uma letra por casa):
     ' ' sem casa · '.' casa normal · n/N nuvem com 1/2 camadas (some quando a peça em cima estoura)
     g/G gelo com 1/2 camadas (prende a peça; quebra com combinação nela ou ao lado, ou com especial)
     b/B/X cristal bruto com 1/2/3 camadas (ocupa a casa; quebra com combinação ao lado ou explosão)
     t/T tesouro escondido sob nuvem de 1/2 camadas · k tesouro dentro de cristal de 2 camadas (sai quando a casa fica limpa)
     p/P bichinho preso no gelo de 1/2 camadas (combinação ao lado ou explosão quebra o gelo; depois ele desce até o rodapé) */
  function lerCasa(ch) {
    if (ch === ' ') return null;
    const c = { peca: null, nuvem: 0, gelo: 0, bloco: 0, tesouro: 0, preso: false };
    if (ch === 'n') c.nuvem = 1; else if (ch === 'N') c.nuvem = 2;
    else if (ch === 'g') c.gelo = 1; else if (ch === 'G') c.gelo = 2;
    else if (ch === 't') { c.nuvem = 1; c.tesouro = 1; } else if (ch === 'T') { c.nuvem = 2; c.tesouro = 1; } else if (ch === 'k') { c.bloco = 2; c.tesouro = 1; }
    else if (ch === 'p') { c.gelo = 1; c.preso = true; } else if (ch === 'P') { c.gelo = 2; c.preso = true; }
    else if (ch === 'b') c.bloco = 1; else if (ch === 'B') c.bloco = 2; else if (ch === 'X') c.bloco = 3;
    return c;
  }

  class Motor {
    constructor(fase, semente) {
      this.fase = fase;
      this.sorte = new Sorteio(semente || 1);
      this.H = fase.mapa.length; this.W = Math.max(...fase.mapa.map((l) => l.length));
      this.cores = fase.cores || 5;
      this.mov = fase.movimentos; this.pontos = 0; this.proxId = 1; this.jogadas = 0;
      this.g = fase.mapa.map((l) => Array.from({ length: this.W }, (_, c) => lerCasa(l[c] === undefined ? ' ' : l[c])));
      this.estrelasColetadas = 0;
      this.objetivos = fase.objetivos.map((o) => Object.assign({}, o, { feito: 0 }));
      for (const o of this.objetivos) {
        if (o.tipo === 'nuvem' || o.tipo === 'gelo' || o.tipo === 'bloco') o.n = this.somaCamadas(o.tipo);
        if (o.tipo === 'tesouro') o.n = this.somaCamadas('tesouro');
        if (o.tipo === 'estrela') { let presos = 0; this.cada((x) => { if (x.preso) presos++; }); o.presos = presos; if (!o.n) o.n = presos; }
      }
      this.preencherInicio();
    }

    /* ---------- utilidades ---------- */
    casa(r, c) { return r >= 0 && r < this.H && c >= 0 && c < this.W ? this.g[r][c] : null; }
    somaCamadas(t) { let s = 0; this.cada((x) => { s += x[t]; }); return s; }
    cada(fn) { for (let r = 0; r < this.H; r++) for (let c = 0; c < this.W; c++) if (this.g[r][c]) fn(this.g[r][c], r, c); }
    novaPeca(cor, esp, tipo) { return { id: this.proxId++, cor, esp: esp || null, tipo: tipo || 'joia' }; }
    movel(x) { return !!(x && x.peca && !x.gelo && !x.bloco); }
    /* cor que conta para combinar: só joias (o prisma e a estrela cadente não combinam) */
    corDe(x) { return x && x.peca && !x.bloco && x.peca.tipo === 'joia' && x.peca.esp !== 'prisma' ? x.peca.cor : -1; }
    objetivo(t) { return this.objetivos.find((o) => o.tipo === t); }
    completo() { return this.objetivos.every((o) => (o.tipo === 'pontos' ? this.pontos >= o.n : o.feito >= o.n)); }
    progresso(o) { return o.tipo === 'pontos' ? Math.min(this.pontos, o.n) : Math.min(o.feito, o.n); }
    ePonto(r, c) { return !this.casa(r - 1, c); }            // casa onde nascem peças novas
    eSaida(r, c) { return !this.casa(r + 1, c); }            // casa por onde a estrela cadente sai

    corSegura(r, c) {
      const ruins = new Set(), cor = (rr, cc) => this.corDe(this.casa(rr, cc));
      if (cor(r, c - 1) >= 0 && cor(r, c - 1) === cor(r, c - 2)) ruins.add(cor(r, c - 1));
      if (cor(r - 1, c) >= 0 && cor(r - 1, c) === cor(r - 2, c)) ruins.add(cor(r - 1, c));
      if (cor(r, c - 1) >= 0 && cor(r, c - 1) === cor(r - 1, c) && cor(r - 1, c) === cor(r - 1, c - 1)) ruins.add(cor(r, c - 1));
      const ok = []; for (let k = 0; k < this.cores; k++) if (!ruins.has(k)) ok.push(k);
      return ok.length ? this.sorte.um(ok) : this.sorte.int(this.cores);
    }

    preencherInicio() {
      for (let tent = 0; tent < 50; tent++) {
        this.cada((x, r, c) => { x.peca = x.bloco ? null : x.preso ? this.novaPeca(-1, null, 'estrela') : this.novaPeca(this.corSegura(r, c)); });
        if (this.temJogada()) break;
      }
      const e = this.objetivo('estrela');
      if (e) this.colocarEstrela(true);
    }

    estrelasNaTela() { let n = 0; this.cada((x) => { if (x.peca && x.peca.tipo === 'estrela') n++; }); return n; }
    precisaEstrela() {
      const e = this.objetivo('estrela'); if (!e) return false;
      const naTela = this.estrelasNaTela();
      return naTela < (this.fase.estrelasNaTela || 1) && this.estrelasColetadas + naTela < e.n;
    }
    colocarEstrela(inicio) {
      if (!this.precisaEstrela()) return;
      const topo = []; this.cada((x, r, c) => { if (this.ePonto(r, c) && this.movel(x) && !x.peca.esp) topo.push([r, c]); });
      if (!topo.length) return;
      const [r, c] = this.sorte.um(topo); this.g[r][c].peca = this.novaPeca(-1, null, 'estrela');
      return inicio;
    }

    /* ---------- combinações ---------- */
    acharGrupos() {
      const corridas = [];
      for (let r = 0; r < this.H; r++) {
        for (let c = 0; c < this.W;) {
          const k = this.corDe(this.casa(r, c)); let f = c + 1;
          if (k >= 0) while (this.corDe(this.casa(r, f)) === k) f++;
          if (k >= 0 && f - c >= 3) corridas.push({ dir: 'h', cor: k, cels: Array.from({ length: f - c }, (_, i) => [r, c + i]) });
          c = f;
        }
      }
      for (let c = 0; c < this.W; c++) {
        for (let r = 0; r < this.H;) {
          const k = this.corDe(this.casa(r, c)); let f = r + 1;
          if (k >= 0) while (this.corDe(this.casa(f, c)) === k) f++;
          if (k >= 0 && f - r >= 3) corridas.push({ dir: 'v', cor: k, cels: Array.from({ length: f - r }, (_, i) => [r + i, c]) });
          r = f;
        }
      }
      for (let r = 0; r < this.H - 1; r++) for (let c = 0; c < this.W - 1; c++) {
        const k = this.corDe(this.casa(r, c));
        if (k >= 0 && this.corDe(this.casa(r, c + 1)) === k && this.corDe(this.casa(r + 1, c)) === k && this.corDe(this.casa(r + 1, c + 1)) === k)
          corridas.push({ dir: 'q', cor: k, cels: [[r, c], [r, c + 1], [r + 1, c], [r + 1, c + 1]] });
      }
      if (!corridas.length) return [];
      /* junta corridas que dividem casas (mesma cor) num grupo só */
      const pai = corridas.map((_, i) => i), raiz = (i) => (pai[i] === i ? i : (pai[i] = raiz(pai[i])));
      const dono = new Map();
      corridas.forEach((cr, i) => cr.cels.forEach(([r, c]) => {
        const k = chave(r, c); if (dono.has(k)) pai[raiz(i)] = raiz(dono.get(k)); else dono.set(k, i);
      }));
      const grupos = new Map();
      corridas.forEach((cr, i) => { const p = raiz(i); if (!grupos.has(p)) grupos.set(p, []); grupos.get(p).push(cr); });
      return [...grupos.values()].map((crs) => {
        const cels = new Map(); crs.forEach((cr) => cr.cels.forEach(([r, c]) => cels.set(chave(r, c), [r, c])));
        const linhas = crs.filter((x) => x.dir !== 'q'), maior = linhas.reduce((m, x) => Math.max(m, x.cels.length), 0);
        let cruz = null;
        for (const a of linhas) if (a.dir === 'h') for (const b of linhas) if (b.dir === 'v') {
          const x = a.cels.find(([r, c]) => b.cels.some(([r2, c2]) => r2 === r && c2 === c)); if (x) cruz = x;
        }
        let esp = null;
        if (maior >= 5) esp = 'prisma';
        else if (cruz) esp = 'bomba';
        else if (maior === 4) esp = linhas.find((x) => x.cels.length === 4).dir === 'h' ? 'lh' : 'lv';
        else if (crs.some((x) => x.dir === 'q')) esp = 'cometa';
        const longa = linhas.slice().sort((a, b) => b.cels.length - a.cels.length)[0] || crs[0];
        return { cor: crs[0].cor, cels: [...cels.values()], esp, cruz, meio: longa.cels[Math.floor((longa.cels.length - 1) / 2)] };
      });
    }

    /* ---------- golpes e especiais ---------- */
    novoPasso(tipo, cascata) { return { tipo, removidas: [], efeitos: [], criadas: [], camadas: [], convertidas: [], coletadas: [], pontos: 0, cascata: cascata || 0, golpeadas: new Set(), fila: [] }; }
    ganhar(p, n) { this.pontos += n; p.pontos += n; }
    marcarCamada(p, r, c, x, tipo) {
      let achou = false;
      if (x.tesouro && !x.nuvem && !x.bloco) {   // a casa ficou limpa: o tesouro escondido aparece
        x.tesouro = 0; achou = true;
        const t = this.objetivo('tesouro'); if (t) t.feito++;
        this.ganhar(p, PONTOS.tesouro);
      }
      p.camadas.push({ r, c, nuvem: x.nuvem, gelo: x.gelo, bloco: x.bloco, tesouro: x.tesouro, achou, tipo });
      const o = this.objetivo(tipo); if (o) o.feito++;
      this.ganhar(p, PONTOS.camada);
    }
    atingir(p, r, c) {
      const x = this.casa(r, c); if (!x) return;
      const k = chave(r, c); if (p.golpeadas.has(k)) return; p.golpeadas.add(k);
      if (x.bloco > 0) { x.bloco--; this.marcarCamada(p, r, c, x, 'bloco'); return; }
      if (x.gelo > 0) { x.gelo--; this.marcarCamada(p, r, c, x, 'gelo'); return; }
      const pc = x.peca; if (!pc || pc.tipo === 'estrela') return;
      x.peca = null;
      p.removidas.push({ r, c, id: pc.id, cor: pc.cor, esp: pc.esp });
      this.ganhar(p, PONTOS.peca * Math.max(1, p.cascata));
      const oc = this.objetivo('cor'); if (oc && pc.cor === oc.cor && pc.esp !== 'prisma') oc.feito++;
      if (x.nuvem > 0) { x.nuvem--; this.marcarCamada(p, r, c, x, 'nuvem'); }
      if (pc.esp) { p.fila.push({ esp: pc.esp, cor: pc.cor, r, c }); this.contarEspecial(); }
    }
    contarEspecial(n) { const o = this.objetivo('especial'); if (o) o.feito += n || 1; }
    rodarFila(p) {
      while (p.fila.length) { const a = p.fila.shift(); this.ativar(p, a.esp, a.r, a.c, a.cor); }
    }
    corMaisComum(evitar) {
      const n = new Array(this.cores).fill(0); this.cada((x) => { const k = this.corDe(x); if (k >= 0) n[k]++; });
      let melhor = -1, m = -1; for (let k = 0; k < this.cores; k++) if (k !== evitar && n[k] > m) { m = n[k]; melhor = k; }
      return melhor;
    }
    /* Asteroide (especial do quadrado 2x2): mira no que mais ajuda o objetivo da fase. */
    alvoCometa(p, r0, c0) {
      const livre = (r, c) => !(r === r0 && c === c0) && !p.golpeadas.has(chave(r, c));
      const o = this.objetivos.find((x) => this.progresso(x) < x.n) || this.objetivos[0], prio = [];
      const por = (fn) => { const l = []; this.cada((x, r, c) => { if (livre(r, c) && fn(x, r, c)) l.push([r, c]); }); return l; };
      if (o) {
        if (o.tipo === 'estrela') {
          /* para cada bichinho: o gelo que o prende, senão o primeiro obstáculo (ou peça) logo abaixo dele */
          const fixos = [], pecas = [];
          this.cada((x, r, c) => {
            if (!x.peca || x.peca.tipo !== 'estrela') return;
            if (x.gelo) { if (livre(r, c)) fixos.push([r, c]); return; }
            for (let rr = r + 1; rr < this.H; rr++) {
              const y = this.casa(rr, c); if (!y) break;
              if (y.peca && y.peca.tipo === 'estrela') break;
              if ((y.bloco || y.gelo) && livre(rr, c)) { fixos.push([rr, c]); break; }
              if (rr === r + 1 && y.peca && livre(rr, c)) pecas.push([rr, c]);
            }
          });
          prio.push(fixos, pecas);
        } else if (o.tipo === 'tesouro') prio.push(por((x) => x.tesouro));
        else if (o.tipo === 'nuvem') prio.push(por((x) => x.nuvem > 1 && x.peca), por((x) => x.nuvem && x.peca));
        else if (o.tipo === 'gelo') prio.push(por((x) => x.gelo));
        else if (o.tipo === 'bloco') prio.push(por((x) => x.bloco));
        else if (o.tipo === 'cor') prio.push(por((x) => x.peca && x.peca.cor === o.cor && !x.gelo));
        else if (o.tipo === 'especial') prio.push(por((x) => x.peca && x.peca.esp && !x.gelo));
      }
      prio.push(por((x) => x.bloco || x.gelo || x.tesouro), por((x) => x.peca && x.peca.tipo === 'joia'));
      const cat = prio.find((l) => l.length); return cat ? this.sorte.um(cat) : null;
    }
    ativar(p, esp, r, c, cor, carga) {
      if (esp === 'lh' || esp === 'lv') {
        p.efeitos.push({ tipo: 'raio', r, c, dir: esp === 'lh' ? 'h' : 'v', cor });
        for (let i = 0; i < (esp === 'lh' ? this.W : this.H); i++) esp === 'lh' ? this.atingir(p, r, i) : this.atingir(p, i, c);
      } else if (esp === 'bomba') {
        p.efeitos.push({ tipo: 'onda', r, c, raio: 2, cor });
        for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) if (Math.abs(dr) + Math.abs(dc) <= 2) this.atingir(p, r + dr, c + dc);
      } else if (esp === 'cometa') {
        VIZ.forEach(([dr, dc]) => this.atingir(p, r + dr, c + dc));
        const alvo = this.alvoCometa(p, r, c);
        if (alvo) {
          p.efeitos.push({ tipo: 'cometa', de: [r, c], para: alvo, carga: carga || null, cor });
          if (carga) this.ativar(p, carga, alvo[0], alvo[1], cor); else this.atingir(p, alvo[0], alvo[1]);
        }
      } else if (esp === 'prisma') {
        const k = this.corMaisComum(-1), alvos = [];
        this.cada((x, rr, cc) => { if (this.corDe(x) === k) alvos.push([rr, cc]); });
        p.efeitos.push({ tipo: 'prisma', r, c, alvos, cor: k });
        alvos.forEach(([rr, cc]) => this.atingir(p, rr, cc));
      }
    }

    /* Combinação de dois especiais (ou prisma com qualquer peça) trocados entre si. */
    combinar(p, a, b, r, c) {
      const ea = a.esp, eb = b.esp, tem = (e) => ea === e || eb === e, raio = (e) => e === 'lh' || e === 'lv';
      if (ea === 'prisma' && eb === 'prisma') {
        p.efeitos.push({ tipo: 'supernova', r, c });
        this.cada((x, rr, cc) => this.atingir(p, rr, cc));
      } else if (tem('prisma')) {
        const outro = ea === 'prisma' ? b : a;
        if (outro.tipo !== 'joia') { this.ativar(p, 'prisma', r, c); return; }
        const alvos = [];
        this.cada((x, rr, cc) => { if (this.corDe(x) === outro.cor) alvos.push([rr, cc]); });
        p.efeitos.push({ tipo: 'prisma', r, c, alvos, cor: outro.cor });
        if (outro.esp) {
          for (const [rr, cc] of alvos) {
            const pc = this.g[rr][cc].peca; if (!pc || this.g[rr][cc].gelo) continue;
            pc.esp = raio(outro.esp) ? (this.sorte.prox() < 0.5 ? 'lh' : 'lv') : outro.esp;
            p.convertidas.push({ id: pc.id, esp: pc.esp });
          }
        }
        alvos.forEach(([rr, cc]) => this.atingir(p, rr, cc));
      } else if (raio(ea) && raio(eb)) {
        this.ativar(p, 'lh', r, c); this.ativar(p, 'lv', r, c);
      } else if ((raio(ea) && eb === 'bomba') || (ea === 'bomba' && raio(eb))) {
        for (let d = -1; d <= 1; d++) { if (r + d >= 0 && r + d < this.H) this.ativar(p, 'lh', r + d, c); if (c + d >= 0 && c + d < this.W) this.ativar(p, 'lv', r, c + d); }
      } else if (ea === 'bomba' && eb === 'bomba') {
        p.efeitos.push({ tipo: 'onda', r, c, raio: 4 });
        for (let dr = -3; dr <= 3; dr++) for (let dc = -3; dc <= 3; dc++) if (Math.abs(dr) + Math.abs(dc) <= 4) this.atingir(p, r + dr, c + dc);
      } else if (ea === 'cometa' && eb === 'cometa') {
        for (let i = 0; i < 3; i++) this.ativar(p, 'cometa', r, c);
      } else if (tem('cometa')) {
        const outro = ea === 'cometa' ? eb : ea;
        this.ativar(p, 'cometa', r, c, -1, outro);
      }
    }

    /* Remove os grupos achados, cria os especiais e devolve o passo de explosão. */
    explodir(grupos, cascata, preferidas) {
      const p = this.novoPasso('explosao', cascata), novos = [];
      for (const gr of grupos) {
        let pos = null;
        if (gr.esp) {
          const livre = ([r, c]) => !this.g[r][c].gelo;
          pos = (preferidas || []).find(([r, c]) => gr.cels.some(([a, b]) => a === r && b === c) && livre([r, c]))
            || (gr.cruz && livre(gr.cruz) ? gr.cruz : null) || (livre(gr.meio) ? gr.meio : null) || gr.cels.find(livre) || null;
        }
        if (pos) novos.push({ r: pos[0], c: pos[1], esp: gr.esp, cor: gr.esp === 'prisma' ? -1 : gr.cor });
      }
      const vizinhos = new Set();
      for (const gr of grupos) for (const [r, c] of gr.cels) {
        this.atingir(p, r, c);
        VIZ.forEach(([dr, dc]) => { const x = this.casa(r + dr, c + dc); if (x && (x.bloco || x.gelo)) vizinhos.add(chave(r + dr, c + dc)); });
      }
      for (const k of vizinhos) this.atingir(p, Math.floor(k / 64), k % 64);
      this.rodarFila(p);
      for (const n of novos) {
        const x = this.g[n.r][n.c]; if (x.peca || x.bloco) continue;
        x.peca = this.novaPeca(n.cor, n.esp); p.criadas.push({ r: n.r, c: n.c, peca: Object.assign({}, x.peca) });
        this.ganhar(p, PONTOS.criar[n.esp]);
      }
      return p;
    }

    /* ---------- queda e peças novas ---------- */
    cair() {
      const reg = new Map(), novas = [], nasceu = new Array(this.W).fill(0);
      const mover = (r1, c1, r2, c2) => {
        const pc = this.g[r1][c1].peca; this.g[r2][c2].peca = pc; this.g[r1][c1].peca = null;
        if (!reg.has(pc.id)) reg.set(pc.id, { id: pc.id, de: [r1, c1], para: [r2, c2] }); else reg.get(pc.id).para = [r2, c2];
      };
      for (let volta = 0; volta < 400; volta++) {
        let mudou = false;
        for (let r = this.H - 1; r >= 0; r--) for (let c = 0; c < this.W; c++) {
          const x = this.g[r][c]; if (!x || x.bloco || x.peca) continue;
          const a = this.casa(r - 1, c);
          if (a && this.movel(a)) { mover(r - 1, c, r, c); mudou = true; }
          else if (!a && this.ePonto(r, c)) {
            const estrela = this.precisaEstrela() && (this.estrelasNaTela() === 0 || this.sorte.prox() < 0.2);
            x.peca = estrela ? this.novaPeca(-1, null, 'estrela') : this.novaPeca(this.sorte.int(this.cores));
            nasceu[c]++;
            const n = { id: x.peca.id, peca: Object.assign({}, x.peca), de: [r - nasceu[c], c], para: [r, c], nova: true };
            novas.push(n); reg.set(x.peca.id, n);
            mudou = true;
          }
        }
        if (mudou) continue;
        /* diagonal: casa vazia embaixo de algo preso puxa a peça de uma coluna vizinha */
        for (let r = this.H - 1; r >= 1 && !mudou; r--) for (let c = 0; c < this.W && !mudou; c++) {
          const x = this.g[r][c]; if (!x || x.bloco || x.peca) continue;
          const a = this.casa(r - 1, c); if (a && this.movel(a)) continue;
          for (const dc of [-1, 1]) {
            const d = this.casa(r - 1, c + dc), embaixo = this.casa(r, c + dc);
            if (d && this.movel(d) && !(embaixo && !embaixo.bloco && !embaixo.peca)) { mover(r - 1, c + dc, r, c); mudou = true; break; }
          }
        }
        if (!mudou) break;
      }
      const movs = [...reg.values()].filter((m) => !m.nova && (m.de[0] !== m.para[0] || m.de[1] !== m.para[1]));
      return { tipo: 'queda', movs, novas };
    }

    coletar() {
      const p = this.novoPasso('coleta');
      this.cada((x, r, c) => {
        if (x.peca && x.peca.tipo === 'estrela' && !x.gelo && this.eSaida(r, c)) {
          p.coletadas.push({ id: x.peca.id, r, c }); x.peca = null;
          this.estrelasColetadas++; const o = this.objetivo('estrela'); if (o) o.feito++;
          this.ganhar(p, PONTOS.estrela);
        }
      });
      return p.coletadas.length ? p : null;
    }

    /* Resolve cascatas até o tabuleiro parar. */
    resolver(passos, preferidas, primeiro) {
      let cascata = 0;
      if (primeiro) { passos.push(primeiro); passos.push(this.cair()); cascata = 1; }
      for (let i = 0; i < 200; i++) {
        const gr = this.acharGrupos();
        if (!gr.length) {
          const col = this.coletar();
          if (col) { passos.push(col); passos.push(this.cair()); continue; }
          break;
        }
        cascata++;
        passos.push(this.explodir(gr, cascata, cascata === 1 ? preferidas : null));
        passos.push(this.cair());
      }
      if (!this.temJogada()) passos.push(this.embaralhar());
      for (const p of passos) { delete p.golpeadas; delete p.fila; }
      return passos;
    }

    /* ---------- jogadas ---------- */
    podeTrocar(r1, c1, r2, c2) {
      if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return false;
      return this.movel(this.casa(r1, c1)) && this.movel(this.casa(r2, c2));
    }
    eCombo(a, b) { return (a.esp && b.esp) || a.esp === 'prisma' || b.esp === 'prisma'; }
    trocarPecas(r1, c1, r2, c2) { const t = this.g[r1][c1].peca; this.g[r1][c1].peca = this.g[r2][c2].peca; this.g[r2][c2].peca = t; }

    /* Jogada do jogador. livre = reforço de troca livre (vale mesmo sem combinar e não gasta movimento). */
    trocar(r1, c1, r2, c2, livre) {
      if (this.mov <= 0 && !livre) return { ok: false };
      if (!this.podeTrocar(r1, c1, r2, c2)) return { ok: false };
      const a = this.g[r1][c1].peca, b = this.g[r2][c2].peca;
      const combo = this.eCombo(a, b);
      this.trocarPecas(r1, c1, r2, c2);
      const solta = !combo && (a.esp || b.esp);   // especial arrastada para qualquer lado: estoura no destino
      if (!combo && !solta && !livre && !this.acharGrupos().length) { this.trocarPecas(r1, c1, r2, c2); return { ok: false, troca: [[r1, c1], [r2, c2]] }; }
      if (!livre) this.mov--;
      this.jogadas++;
      const passos = [{ tipo: 'troca', a: [r1, c1], b: [r2, c2] }];
      if (combo) {
        const p = this.novoPasso('explosao', 1);
        this.g[r1][c1].peca = null; this.g[r2][c2].peca = null;
        p.removidas.push({ r: r2, c: c2, id: a.id, cor: a.cor, esp: a.esp }, { r: r1, c: c1, id: b.id, cor: b.cor, esp: b.esp });
        p.golpeadas.add(chave(r1, c1)); p.golpeadas.add(chave(r2, c2));
        this.contarEspecial((a.esp ? 1 : 0) + (b.esp ? 1 : 0));
        this.combinar(p, a, b, r2, c2);
        this.rodarFila(p);
        return { ok: true, passos: this.resolver(passos, null, p) };
      }
      if (solta) {
        const p = this.novoPasso('explosao', 1);
        if (a.esp) this.atingir(p, r2, c2);
        if (b.esp) this.atingir(p, r1, c1);
        this.rodarFila(p);
        return { ok: true, passos: this.resolver(passos, null, p) };
      }
      return { ok: true, passos: this.resolver(passos, [[r2, c2], [r1, c1]]) };
    }

    /* Toque numa joia especial: ela estoura na hora e gasta um movimento. */
    ativarToque(r, c) {
      const x = this.casa(r, c);
      if (this.mov <= 0 || !this.movel(x) || !x.peca.esp) return { ok: false };
      this.mov--; this.jogadas++;
      const p = this.novoPasso('explosao', 1);
      this.atingir(p, r, c); this.rodarFila(p);
      return { ok: true, passos: this.resolver([], null, p) };
    }

    /* Reforço martelo: um golpe numa casa, sem gastar movimento. */
    martelo(r, c) {
      const x = this.casa(r, c); if (!x || (!x.peca && !x.bloco)) return { ok: false };
      const p = this.novoPasso('explosao', 1); p.efeitos.push({ tipo: 'martelo', r, c });
      this.atingir(p, r, c); this.rodarFila(p);
      return { ok: true, passos: this.resolver([], null, p) };
    }

    embaralhar() {
      const casas = [], pecas = [];
      this.cada((x, r, c) => { if (this.movel(x)) { casas.push([r, c]); pecas.push(x.peca); } });
      for (let t = 0; t < 200; t++) {
        for (let i = pecas.length - 1; i > 0; i--) { const j = this.sorte.int(i + 1); [pecas[i], pecas[j]] = [pecas[j], pecas[i]]; }
        casas.forEach(([r, c], i) => { this.g[r][c].peca = pecas[i]; });
        if (!this.acharGrupos().length && this.temJogada()) break;
        if (t > 100) casas.forEach(([r, c]) => { const pc = this.g[r][c].peca; if (pc.tipo === 'joia' && !pc.esp) pc.cor = this.sorte.int(this.cores); });
      }
      return { tipo: 'embaralhar', posicoes: casas.map(([r, c]) => ({ id: this.g[r][c].peca.id, para: [r, c], cor: this.g[r][c].peca.cor })) };
    }
    reforcoEmbaralhar() { const p = this.embaralhar(); return { ok: true, passos: this.resolver([p]) }; }

    /* Procura jogadas válidas. Devolve a melhor (maior combinação) para a dica. */
    listarJogadas() {
      const lista = [];
      const testar = (r1, c1, r2, c2) => {
        if (!this.podeTrocar(r1, c1, r2, c2)) return;
        const a = this.g[r1][c1].peca, b = this.g[r2][c2].peca;
        if (this.eCombo(a, b)) { lista.push({ a: [r1, c1], b: [r2, c2], peso: 20 }); return; }
        if (a.esp || b.esp) { lista.push({ a: [r1, c1], b: [r2, c2], peso: 8 }); return; }
        this.trocarPecas(r1, c1, r2, c2);
        const gr = this.acharGrupos(); let peso = 0;
        for (const g of gr) peso += g.cels.length + (g.esp ? 5 : 0);
        this.trocarPecas(r1, c1, r2, c2);
        if (peso) lista.push({ a: [r1, c1], b: [r2, c2], peso });
      };
      for (let r = 0; r < this.H; r++) for (let c = 0; c < this.W; c++) { testar(r, c, r, c + 1); testar(r, c, r + 1, c); }
      return lista;
    }
    temJogada() {
      for (let r = 0; r < this.H; r++) for (let c = 0; c < this.W; c++) {
        for (const [r2, c2] of [[r, c + 1], [r + 1, c]]) {
          if (!this.podeTrocar(r, c, r2, c2)) continue;
          const a = this.g[r][c].peca, b = this.g[r2][c2].peca;
          if (this.eCombo(a, b) || a.esp || b.esp) return true;
          this.trocarPecas(r, c, r2, c2); const ok = this.acharGrupos().length > 0; this.trocarPecas(r, c, r2, c2);
          if (ok) return true;
        }
      }
      return false;
    }
    dica() { const l = this.listarJogadas(); return l.length ? l.sort((x, y) => y.peso - x.peso)[0] : null; }

    /* Chuva de estrelas: no fim da fase, cada movimento que sobrou vira um raio que estoura. */
    /* Movimentos que sobram viram especiais que estouram sozinhos, um de cada vez. */
    bonusFinal() {
      const passos = [], tipos = ['lh', 'lv', 'bomba', 'cometa'];
      for (let volta = 0; this.mov > 0 && volta < 6; volta++) {   // até 6 um a um; o resto estoura junto no fim
        const cand = []; this.cada((x, r, c) => { if (this.movel(x) && x.peca.tipo === 'joia' && !x.peca.esp) cand.push([r, c]); });
        if (!cand.length) break;
        const [r, c] = this.sorte.um(cand), pc = this.g[r][c].peca;
        this.mov--;
        const p = this.novoPasso('explosao', 1); p.bonus = { r, c, resta: this.mov };
        pc.esp = this.sorte.um(tipos); p.convertidas.push({ id: pc.id, esp: pc.esp });
        this.ganhar(p, PONTOS.sobra);
        this.atingir(p, r, c); this.rodarFila(p);
        this.resolver(passos, null, p);
      }
      if (this.mov > 0) {   // chuva final: os movimentos restantes viram especiais de uma vez
        const p = this.novoPasso('explosao', 1), cand = []; p.bonus = { resta: 0 };
        this.cada((x, r, c) => { if (this.movel(x) && x.peca.tipo === 'joia' && !x.peca.esp) cand.push([r, c]); });
        for (let i = 0; i < Math.min(this.mov, cand.length, 10); i++) {
          const [r, c] = cand.splice(this.sorte.int(cand.length), 1)[0], pc = this.g[r][c].peca;
          pc.esp = this.sorte.um(tipos); p.convertidas.push({ id: pc.id, esp: pc.esp }); this.atingir(p, r, c);
        }
        this.ganhar(p, this.mov * PONTOS.sobra); this.mov = 0;
        this.rodarFila(p); this.resolver(passos, null, p);
      }
      /* faxina final: todo especial que sobrou no tabuleiro (inclusive os das cascatas) estoura, um a um, até não restar nenhum */
      for (let volta = 0; volta < 80; volta++) {
        const esp = this.especiaisNoTabuleiro(); if (!esp.length) break;
        const [r, c] = this.sorte.um(esp);
        const p = this.novoPasso('explosao', 1); p.bonus = { r, c, resta: 0, faxina: esp.length };
        this.ganhar(p, PONTOS.faxina);   // cada especial que sobra vale um extra
        this.atingir(p, r, c); this.rodarFila(p);
        this.resolver(passos, null, p);
      }
      return passos;
    }
    especiaisNoTabuleiro() { const l = []; this.cada((x, r, c) => { if (this.movel(x) && x.peca.esp) l.push([r, c]); }); return l; }

    /* Estrelas da fase: 1 por vencer, 2 e 3 pela pontuação. */
    estrelas() {
      if (!this.completo()) return 0;
      const [, s2, s3] = this.fase.estrelas || [0, Infinity, Infinity];
      return this.pontos >= s3 ? 3 : this.pontos >= s2 ? 2 : 1;
    }

    clonar() {
      const m = Object.create(Motor.prototype);
      Object.assign(m, this);
      m.sorte = new Sorteio(0); m.sorte.s = this.sorte.s;
      m.g = this.g.map((l) => l.map((x) => (x ? { peca: x.peca ? Object.assign({}, x.peca) : null, nuvem: x.nuvem, gelo: x.gelo, bloco: x.bloco, tesouro: x.tesouro, preso: x.preso } : null)));
      m.objetivos = this.objetivos.map((o) => Object.assign({}, o));
      return m;
    }
  }

  CC.Motor = Motor; CC.Sorteio = Sorteio; CC.PONTOS = PONTOS;
  if (typeof module !== 'undefined') module.exports = CC;
})(globalThis.CC = globalThis.CC || {});
