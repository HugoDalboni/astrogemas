/* Tabuleiro na tela: desenha o motor num canvas, anima os passos de cada jogada e recebe os toques.
   Tudo o que muda as regras fica no motor; aqui só há desenho, tempo e efeitos. */
(function (CC) {
  'use strict';
  const A = CC.arte, TAU = Math.PI * 2;
  const ease = {
    lin: (p) => p, saida: (p) => 1 - Math.pow(1 - p, 3), entrada: (p) => p * p,
    queda: (p) => { if (p < 0.8) { const q = p / 0.8; return q * q; } const q = (p - 0.8) / 0.2; return 1 - Math.sin(q * Math.PI) * 0.06; },
    pulo: (p) => { const c = 1.7; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); }
  };
  const TEXTOS_COMBO = ['', '', 'Brilhante!', 'Radiante!', 'Estelar!', 'Cósmico!', 'Supernova!'];
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const ESPECIAIS = ['raio', 'onda', 'cometa', 'prisma', 'supernova'];

  class Vista {
    constructor(canvas, motor, eventos) {
      this.cv = canvas; this.ctx = canvas.getContext('2d'); this.m = motor; this.ev = eventos || {};
      /* palco: canvas das joias + véu escuro + camada de luz (WebGL); a câmera (zoom e tremor) move o palco inteiro */
      let palco = canvas.parentElement;
      if (!palco.classList.contains('palco')) { const d = document.createElement('div'); d.className = 'palco'; palco.insertBefore(d, canvas); d.appendChild(canvas); palco = d; }
      [...palco.children].forEach((x) => { if (x !== canvas) x.remove(); });
      this.palco = palco; this.veu = document.createElement('div'); this.veu.className = 'veu'; palco.appendChild(this.veu);
      const lc = document.createElement('canvas'); lc.className = 'luz'; palco.appendChild(lc);
      this.luz = CC.Luz ? new CC.Luz(lc) : null; if (!this.luz || !this.luz.ok) { lc.remove(); this.luz = null; }
      this.cam = { zoom: 1, alvo: 1, fx: 0, fy: 0 }; this.escuro = 0; this.alvoEscuro = 0; this.transf = '';
      this.sprites = new Map(); this.ids = []; this.anims = []; this.parts = []; this.textos = []; this.efeitos = [];
      this.tremor = 0; this.sel = null; this.dica = null; this.travado = false; this.modo = null; this.vivo = true; this.flash = 0;
      this.ultimoToque = performance.now();
      this.camadas = motor.g.map((l) => l.map((x) => (x ? { nuvem: x.nuvem, gelo: x.gelo, bloco: x.bloco, tesouro: x.tesouro } : null)));
      this.sincronizar(); this.medir(); this.ligarToques();
      this.aoRedimensionar = () => this.medir(); addEventListener('resize', this.aoRedimensionar);
      requestAnimationFrame((t) => this.quadro(t));
    }
    destruir() { this.vivo = false; removeEventListener('resize', this.aoRedimensionar); if (this.luz) this.luz.destruir(); this.palco.style.transform = ''; }

    medir() {
      const pai = this.palco.parentElement, w = pai.clientWidth, h = pai.clientHeight;
      this.dpr = Math.min(2.5, devicePixelRatio || 1);
      if (this.luz) this.luz.medir(w, h, Math.min(2, this.dpr));
      this.cv.width = Math.round(w * this.dpr); this.cv.height = Math.round(h * this.dpr); this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px';
      const L = Math.floor(Math.min((w - 8) / this.m.W, (h - 8) / this.m.H));
      this.L = L; this.ox = Math.round((w - L * this.m.W) / 2); this.oy = Math.round((h - L * this.m.H) / 2);
      A.limparCache(); this.fundoTab = null;
      this.topo = []; for (let c = 0; c < this.m.W; c++) { let r = 0; while (r < this.m.H && !this.m.g[r][c]) r++; this.topo[c] = r; }
    }
    /* Painel de vidro e casas, desenhados uma vez (só mudam se a tela mudar de tamanho). */
    pintarFundoTab() {
      const m = this.m, L = this.L, c = document.createElement('canvas'); c.width = this.cv.width; c.height = this.cv.height;
      const ctx = c.getContext('2d'); ctx.scale(this.dpr, this.dpr);
      const caixa = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); };
      ctx.save(); ctx.strokeStyle = 'rgba(200,180,255,0.5)'; ctx.lineWidth = 3; ctx.shadowColor = 'rgba(150,120,255,0.8)'; ctx.shadowBlur = 18;
      for (let r = 0; r < m.H; r++) for (let cc = 0; cc < m.W; cc++) if (m.g[r][cc]) { caixa(this.ox + cc * L - 6, this.oy + r * L - 6, L + 12, L + 12, L * 0.32); ctx.stroke(); }
      ctx.restore();
      ctx.save(); ctx.fillStyle = 'rgba(14,10,48,0.92)'; ctx.shadowColor = 'rgba(120,100,255,0.35)'; ctx.shadowBlur = 24;
      for (let r = 0; r < m.H; r++) for (let cc = 0; cc < m.W; cc++) if (m.g[r][cc]) { caixa(this.ox + cc * L - 5, this.oy + r * L - 5, L + 10, L + 10, L * 0.3); ctx.fill(); }
      ctx.restore();
      for (let r = 0; r < m.H; r++) for (let cc = 0; cc < m.W; cc++) {
        if (!m.g[r][cc]) continue;
        const x0 = this.ox + cc * L + 1.5, y0 = this.oy + r * L + 1.5, g = ctx.createLinearGradient(0, y0, 0, y0 + L);
        g.addColorStop(0, (r + cc) % 2 ? 'rgba(40,30,110,0.75)' : 'rgba(50,40,130,0.75)'); g.addColorStop(1, (r + cc) % 2 ? 'rgba(90,80,190,0.45)' : 'rgba(105,95,210,0.5)');
        caixa(x0, y0, L - 3, L - 3, L * 0.18); ctx.fillStyle = g; ctx.fill();   // casa em baixo relevo: sombra em cima, luz embaixo
        ctx.save(); caixa(x0, y0, L - 3, L - 3, L * 0.18); ctx.clip();
        ctx.strokeStyle = 'rgba(0,0,30,0.45)'; ctx.lineWidth = L * 0.08; caixa(x0 - L * 0.02, y0 - L * 0.03, L - 3 + L * 0.04, L - 3 + L * 0.02, L * 0.2); ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = 'rgba(190,180,255,0.22)'; ctx.lineWidth = 1; caixa(x0, y0, L - 3, L - 3, L * 0.18); ctx.stroke();
      }
      if (m.objetivo('estrela')) {   // saídas dos bichinhos: setinhas brilhantes no fim de cada coluna
        ctx.save(); ctx.fillStyle = 'rgba(140,255,200,0.9)'; ctx.shadowColor = '#7dffc0'; ctx.shadowBlur = L * 0.3;
        for (let r = 0; r < m.H; r++) for (let cc = 0; cc < m.W; cc++) {
          if (!m.g[r][cc] || !m.eSaida(r, cc)) continue;
          const x = this.ox + (cc + 0.5) * L, y = this.oy + (r + 1) * L + L * 0.02, s2 = L * 0.13;
          ctx.beginPath(); ctx.moveTo(x - s2 * 1.4, y); ctx.lineTo(x + s2 * 1.4, y); ctx.lineTo(x, y + s2 * 1.2); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      }
      this.fundoTab = c;
    }
    px(c) { return this.ox + (c + 0.5) * this.L; }
    py(r) { return this.oy + (r + 0.5) * this.L; }

    sincronizar() {
      const vistos = new Set();
      this.ids = this.m.g.map((l, r) => l.map((x, c) => {
        if (!x || !x.peca) return null;
        const pc = x.peca; vistos.add(pc.id);
        let s = this.sprites.get(pc.id);
        if (!s) { s = { pc: Object.assign({}, pc), x: c, y: r, es: 1, al: 1, rot: 0, dx: 0 }; this.sprites.set(pc.id, s); }
        s.pc = Object.assign({}, pc); s.x = c; s.y = r; s.es = 1; s.al = 1; s.rot = 0;
        return pc.id;
      }));
      for (const id of [...this.sprites.keys()]) if (!vistos.has(id)) this.sprites.delete(id);
      this.camadas = this.m.g.map((l) => l.map((x) => (x ? { nuvem: x.nuvem, gelo: x.gelo, bloco: x.bloco, tesouro: x.tesouro } : null)));
    }

    /* ---------- animação ---------- */
    tween(dur, fn, e) {
      return new Promise((res) => { this.anims.push({ t0: performance.now(), dur, fn, e: e || ease.saida, res }); });
    }
    particulas(x, y, cor, n, forca, tipo) {
      if (this.luz && tipo !== 'rocha') {   // brilho de verdade na camada de luz
        const L = this.L;
        for (let i = 0; i < n; i++) {
          const a = Math.random() * TAU, v = (0.4 + Math.random()) * forca, t = tipo || (Math.random() < 0.35 ? 'faisca' : 'ponto');
          const o = { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - forca * 0.2, vida: 0.45 + Math.random() * 0.5, cor, arrasto: 2.2 };
          if (t === 'faisca') Object.assign(o, { forma: 'faisca', tam: L * (0.1 + Math.random() * 0.08) });
          else if (t === 'caco') Object.assign(o, { forma: 'rastro', estica: 0.06, tam: L * 0.1, grav: L * 9 });
          else if (t === 'brasa') Object.assign(o, { tam: L * 0.16, grav: -L * 3, arrasto: 1.2, vida: 0.9 });
          else Object.assign(o, { forma: Math.random() < 0.5 ? 'rastro' : 'brilho', estica: 0.05, tam: L * (0.08 + Math.random() * 0.07) });
          this.luz.emitir(o);
        }
        return;
      }
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, v = (0.4 + Math.random()) * forca;
        this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - forca * 0.3, vida: 1, dec: 1.2 + Math.random() * 1.2, cor, tam: (0.05 + Math.random() * 0.07) * this.L, tipo: tipo || (Math.random() < 0.35 ? 'faisca' : 'ponto') });
      }
    }
    texto(x, y, txt, cor, grande) { this.textos.push({ x, y, txt, cor: cor || '#fff', vida: 1, grande: !!grande }); }
    tremer(n) { if (CC.jogador && !CC.jogador.ajuste('tremor')) return; this.tremor = Math.max(this.tremor, n); }

    async animar(passos) {
      this.travado = true; this.dica = null;
      for (const p of passos) {
        if (p.tipo === 'troca') await this.animTroca(p.a, p.b);
        else if (p.tipo === 'explosao') await this.animExplosao(p);
        else if (p.tipo === 'queda') await this.animQueda(p);
        else if (p.tipo === 'coleta') await this.animColeta(p);
        else if (p.tipo === 'embaralhar') await this.animEmbaralhar(p);
        if (this.ev.aoPasso) this.ev.aoPasso(p);
      }
      this.sincronizar();
      this.travado = false; this.ultimoToque = performance.now();
    }
    animTroca(a, b) {
      const sa = this.sprites.get(this.ids[a[0]][a[1]]), sb = this.sprites.get(this.ids[b[0]][b[1]]);
      [this.ids[a[0]][a[1]], this.ids[b[0]][b[1]]] = [this.ids[b[0]][b[1]], this.ids[a[0]][a[1]]];
      CC.som.tocar('troca');
      return this.tween(170, (p) => {
        if (sa) { sa.x = a[1] + (b[1] - a[1]) * p; sa.y = a[0] + (b[0] - a[0]) * p; sa.es = 1 + Math.sin(p * Math.PI) * 0.12; }
        if (sb) { sb.x = b[1] + (a[1] - b[1]) * p; sb.y = b[0] + (a[0] - b[0]) * p; sb.es = 1 - Math.sin(p * Math.PI) * 0.08; }
      });
    }
    async animInvalida(a, b) {
      this.travado = true;
      const sa = this.sprites.get(this.ids[a[0]][a[1]]), sb = this.sprites.get(this.ids[b[0]][b[1]]);
      CC.som.tocar('invalida'); CC.som.vibrar(15);
      await this.tween(240, (p) => {
        const k = Math.sin(p * Math.PI) * 0.45;
        if (sa) { sa.x = a[1] + (b[1] - a[1]) * k; sa.y = a[0] + (b[0] - a[0]) * k; }
        if (sb) { sb.x = b[1] + (a[1] - b[1]) * k; sb.y = b[0] + (a[0] - b[0]) * k; }
      }, ease.lin);
      if (sa) { sa.x = a[1]; sa.y = a[0]; } if (sb) { sb.x = b[1]; sb.y = b[0]; }
      this.travado = false;
    }
    async animExplosao(p) {
      if (p.bonus) { if (this.ev.aoBonus) this.ev.aoBonus(p.bonus); }
      const grande = p.efeitos.some((e) => e.tipo === 'supernova' || e.tipo === 'prisma' || (e.tipo === 'onda' && e.raio > 2));
      if (this.luz && p.efeitos.some((e) => ESPECIAIS.includes(e.tipo)) && (p.cascata <= 1 || p.bonus)) await this.carga(p, p.bonus && p.bonus.faxina ? 0.55 : 1);
      else if (grande) { CC.som.vibrar(40); await espera(70); }   // pequena pausa antes do estouro grande
      if (this.luz) for (const e of p.efeitos) this.coreografia(e);
      for (const c of p.convertidas) { const s = this.sprites.get(c.id); if (s) { s.pc.esp = c.esp; this.particulas(this.px(s.x), this.py(s.y), '#ffffff', 6, this.L * 3); } }
      if (p.convertidas.length) { CC.som.tocar('criar'); await espera(p.bonus ? 220 : 260); }   // deixa ver o especial surgir antes de estourar
      const sons = new Set();
      for (const e of p.efeitos) { this.efeitos.push(Object.assign({ vida: 1 }, e)); sons.add(e.tipo); }
      if (sons.has('supernova')) { CC.som.tocar('supernova'); this.tremer(18); this.flash = 1; }
      else if (sons.has('prisma')) { CC.som.tocar('prisma'); this.tremer(8); }
      if (sons.has('onda')) { CC.som.tocar('onda'); this.tremer(10); CC.som.vibrar(30); }
      if (sons.has('raio')) { CC.som.tocar('raio'); this.tremer(5); CC.som.vibrar(20); }
      if (sons.has('cometa')) CC.som.tocar('cometa');
      if (sons.has('martelo')) { CC.som.tocar('martelo'); this.tremer(7); }
      if (p.removidas.length) CC.som.tocar('estouro', p.cascata);
      if (p.efeitos.length) await espera(60);
      /* tempo até cada casa ser atingida: o raio varre a linha, a onda se espalha, o cometa chega voando */
      const atraso = (r, c) => {
        let t = Infinity;
        for (const e of p.efeitos) {
          if (e.tipo === 'raio') { if (e.dir === 'h' && r === e.r) t = Math.min(t, 60 + Math.abs(c - e.c) * 60); if (e.dir === 'v' && c === e.c) t = Math.min(t, 60 + Math.abs(r - e.r) * 60); }
          else if (e.tipo === 'onda') { const d = Math.abs(r - e.r) + Math.abs(c - e.c); if (d <= e.raio) t = Math.min(t, 180 + d * 230); }
          else if (e.tipo === 'cometa') { if (r === e.para[0] && c === e.para[1]) t = Math.min(t, 640); else if (Math.abs(r - e.de[0]) + Math.abs(c - e.de[1]) === 1) t = Math.min(t, 90); }
          else if (e.tipo === 'supernova') t = Math.min(t, Math.hypot(r - e.r, c - e.c) * 70);
        }
        return t === Infinity ? 0 : t;
      };
      const soma = [0, 0, 0], puxadas = new Map();
      for (const e of p.efeitos) if (e.tipo === 'prisma') for (const [r, c] of e.alvos) puxadas.set(r * 64 + c, [e.r, e.c]);
      const sumir = p.removidas.map((rm) => {
        const s = this.sprites.get(rm.id); if (this.ids[rm.r] && this.ids[rm.r][rm.c] === rm.id) this.ids[rm.r][rm.c] = null;
        soma[0] += rm.c; soma[1] += rm.r; soma[2]++;
        if (!s) return null;
        const cor = rm.cor >= 0 ? A.JOIAS[rm.cor].base : '#ffffff', buraco = puxadas.get(rm.r * 64 + rm.c), dt = buraco ? 0 : atraso(rm.r, rm.c);
        return espera(dt).then(() => {
        this.particulas(this.px(rm.c), this.py(rm.r), cor, rm.esp ? 18 : dt ? 12 : 8, this.L * (dt ? 5 : 4));
        const x0 = s.es;
        if (buraco) {   // a joia é sugada em espiral para o buraco negro
          const sx = s.x, sy = s.y;
          return this.tween(520, (q) => { const k = q * q; s.x = sx + (buraco[1] - sx) * k; s.y = sy + (buraco[0] - sy) * k; s.rot = q * 6; s.es = x0 * (1 - k * 0.85); s.al = 1 - Math.max(0, q - 0.7) * 3.3; }, (q) => q).then(() => this.sprites.delete(rm.id));
        }
        if (dt) return this.tween(300, (q) => { s.es = x0 * (q < 0.25 ? 1 + q * 1.2 : 1.3 * (1 - (q - 0.25) / 0.75)); s.rot = q * 2.5; s.al = 1 - Math.max(0, q - 0.4) * 1.6; }).then(() => this.sprites.delete(rm.id));
        return this.tween(200, (q) => { s.es = x0 * (q < 0.3 ? 1 + q * 0.8 : (1.24 * (1 - (q - 0.3) / 0.7))); s.al = 1 - Math.max(0, q - 0.5) * 2; }).then(() => this.sprites.delete(rm.id));
        });
      });
      const camadasProm = p.camadas.map((c) => espera(atraso(c.r, c.c)).then(() => {
        this.camadas[c.r][c.c] = { nuvem: c.nuvem, gelo: c.gelo, bloco: c.bloco, tesouro: c.tesouro }; CC.som.tocar(c.tipo);
        const x = this.px(c.c), y = this.py(c.r);
        if (c.tipo === 'gelo') this.particulas(x, y, '#dff6ff', 10, this.L * 3.5, 'caco');
        else if (c.tipo === 'bloco') this.particulas(x, y, '#a99ff0', 12, this.L * 3.5, 'caco');
        else this.particulas(x, y, c.nuvem ? '#ffc4ee' : '#d6ceff', 8, this.L * 1.6, 'ponto');
        if (c.achou) {   // tesouro achado: o baú pula para fora e brilha
          this.efeitos.push({ tipo: 'tesouro', r: c.r, c: c.c, vida: 1 });
          this.particulas(x, y, '#ffd35a', 24, this.L * 5, 'faisca'); this.texto(x, y - this.L * 0.4, 'Tesouro!', '#ffe58a');
          CC.som.tocar('estrela'); CC.som.vibrar(25);
        }
      }));
      await Promise.all(sumir.concat(camadasProm));
      this.soltarCamera();
      if (soma[2] && p.pontos) this.texto(this.px(soma[0] / soma[2]), this.py(soma[1] / soma[2]), '+' + p.pontos, '#ffe58a');
      if (p.cascata >= 2) {
        const tx = TEXTOS_COMBO[Math.min(TEXTOS_COMBO.length - 1, p.cascata)];
        if (tx) this.texto(this.ox + this.L * this.m.W / 2, this.oy + this.L * this.m.H * 0.42, tx, '#ffffff', true);
      }
      if (p.criadas.length) {
        CC.som.tocar('criar');
        await Promise.all(p.criadas.map((cr) => {
          const s = { pc: Object.assign({}, cr.peca), x: cr.c, y: cr.r, es: 0, al: 1, rot: 0 };
          this.sprites.set(cr.peca.id, s); this.ids[cr.r][cr.c] = cr.peca.id;
          this.particulas(this.px(cr.c), this.py(cr.r), '#ffffff', 10, this.L * 3);
          return this.tween(260, (q) => { s.es = ease.pulo(q); });
        }));
      }
    }
    animQueda(p) {
      const prom = [];
      for (const m of p.movs) { if (this.ids[m.de[0]] && this.ids[m.de[0]][m.de[1]] === m.id) this.ids[m.de[0]][m.de[1]] = null; }
      const todos = p.movs.map((m) => ({ id: m.id, de: m.de, para: m.para, nova: false }))
        .concat(p.novas.map((n) => ({ id: n.id, de: n.de, para: n.para, nova: true, pc: n.peca })));
      for (const m of todos) {
        let s = this.sprites.get(m.id);
        if (m.nova) {
          s = { pc: Object.assign({}, m.pc), x: m.de[1], y: m.de[0], es: 1, al: 1, rot: 0 };
          this.sprites.set(m.id, s);
        }
        if (!s) continue;
        this.ids[m.para[0]][m.para[1]] = m.id;
        const x0 = s.x, y0 = s.y, dist = Math.hypot(m.para[0] - y0, m.para[1] - x0);
        const atraso = m.para[1] * 8;
        prom.push(espera(atraso).then(() => this.tween(120 + 60 * Math.sqrt(dist) * 1.6, (q) => { s.x = x0 + (m.para[1] - x0) * q; s.y = y0 + (m.para[0] - y0) * q; }, ease.queda)));
      }
      return Promise.all(prom);
    }
    async animColeta(p) {
      CC.som.tocar('estrela'); CC.som.vibrar(25);
      await Promise.all(p.coletadas.map((c) => {
        const s = this.sprites.get(c.id); if (this.ids[c.r][c.c] === c.id) this.ids[c.r][c.c] = null; if (!s) return null;
        this.particulas(this.px(c.c), this.py(c.r), '#fff2a8', 22, this.L * 5);
        this.texto(this.px(c.c), this.py(c.r), '+500', '#fff2a8');
        return this.tween(520, (q) => { s.es = 1 + q * 0.6; s.al = 1 - q; s.y = c.r - q * 1.2; s.rot = q * 3; }).then(() => this.sprites.delete(c.id));
      }));
    }
    async animEmbaralhar(p) {
      CC.som.tocar('embaralhar');
      this.texto(this.ox + this.L * this.m.W / 2, this.oy + this.L * this.m.H / 2, 'Embaralhando…', '#ffffff', true);
      const ini = p.posicoes.map((q) => { const s = this.sprites.get(q.id); return s ? { s, x: s.x, y: s.y, q } : null; }).filter(Boolean);
      const cx = (this.m.W - 1) / 2, cy = (this.m.H - 1) / 2;
      await this.tween(700, (k) => {
        for (const o of ini) {
          const a = k < 0.5 ? k * 2 : 1, b = k < 0.5 ? 0 : (k - 0.5) * 2;
          const mx = o.x + (cx - o.x) * a * 0.7, my = o.y + (cy - o.y) * a * 0.7;
          o.s.x = mx + (o.q.para[1] - mx) * b; o.s.y = my + (o.q.para[0] - my) * b; o.s.rot = Math.sin(k * Math.PI) * 2;
          if (k > 0.5 && o.q.cor !== undefined) o.s.pc.cor = o.q.cor;
        }
      }, ease.lin);
      this.ids = this.m.g.map((l) => l.map(() => null));
      for (const o of ini) { o.s.rot = 0; this.ids[o.q.para[0]][o.q.para[1]] = o.q.id; }
    }

    /* ---------- câmera e coreografias dos especiais (camada de luz) ---------- */
    focar(x, y, zoom, escuro) { this.cam.fx = x; this.cam.fy = y; this.cam.alvo = Math.max(this.cam.alvo, zoom); this.alvoEscuro = Math.max(this.alvoEscuro, escuro); }
    soltarCamera() { this.cam.alvo = 1; this.alvoEscuro = 0; }
    camera(dt) {
      const c = this.cam; c.zoom += (c.alvo - c.zoom) * Math.min(1, dt * 7); this.escuro += (this.alvoEscuro - this.escuro) * Math.min(1, dt * 6);
      if (this.tremor > 0.2) this.tremor *= Math.pow(0.02, dt); else this.tremor = 0;
      const tx = (Math.random() - 0.5) * this.tremor, ty = (Math.random() - 0.5) * this.tremor;
      const mx = this.palco.clientWidth / 2, my = this.palco.clientHeight / 2;
      const t = Math.abs(c.zoom - 1) < 0.002 && !this.tremor ? '' : `translate(${(-(c.fx - mx) * (c.zoom - 1) + tx).toFixed(1)}px, ${(-(c.fy - my) * (c.zoom - 1) + ty).toFixed(1)}px) scale(${c.zoom.toFixed(4)})`;
      if (t !== this.transf) { this.transf = t; this.palco.style.transform = t; }
      const v = this.escuro > 0.01 ? `rgba(4,2,22,${this.escuro.toFixed(3)})` : '';
      if (v !== this.veuCor) { this.veuCor = v; this.veu.style.background = v; }
    }
    /* antes de estourar: a joia especial junta energia (cada tema do seu jeito) */
    async carga(p, ritmo) {
      const L = this.L, luz = this.luz, ord = ['supernova', 'prisma', 'onda', 'cometa', 'raio'];
      const e = ord.map((t) => p.efeitos.find((x) => x.tipo === t)).find(Boolean); if (!e) return;
      const r = e.de ? e.de[0] : e.r, c = e.de ? e.de[1] : e.c, x = this.px(c), y = this.py(r);
      const rm = p.removidas.find((q) => q.r === r && q.c === c && q.esp), s = rm && this.sprites.get(rm.id), j = A.JOIAS[e.cor] || { base: '#ffffff', claro: '#ffffff' };
      const dur = { supernova: 650, prisma: 520, onda: 560, cometa: 420, raio: 380 }[e.tipo] * (ritmo || 1);   // na faxina final a carga é mais curta
      this.focar(x, y, e.tipo === 'raio' ? 1.05 : 1.08, e.tipo === 'raio' ? 0.3 : e.tipo === 'cometa' ? 0.28 : 0.45);
      CC.som.vibrar(20);
      if (e.tipo === 'raio') {
        for (let i = 0; i < 34; i++) { const a = Math.random() * TAU, d = L * (2 + Math.random() * 1.5); luz.emitir({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: -Math.cos(a) * d * 2.4, vy: -Math.sin(a) * d * 2.4, vida: 0.42, tam: L * 0.1, cor: j.claro, forma: 'rastro', estica: 0.06, atraso: Math.random() * dur / 1400 }); }
        luz.clarao(x, y, L * 1.4, j.base, dur / 1000 + 0.2, 0.7);
      } else if (e.tipo === 'onda') {
        for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, d = L * (0.5 + Math.random()); luz.emitir({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vy: -L * (1 + Math.random()), vida: 0.8, tam: L * 0.14, cor: Math.random() < 0.5 ? '#ffb347' : '#ff7a2a', arrasto: 0.5, atraso: Math.random() * dur / 1000 }); }
        luz.emitir({ x, y, vida: dur / 1000 + 0.15, tam: L, cresce: L * 2.5, cor: '#ffcf5a', alfa: 0.7 });
      } else if (e.tipo === 'cometa') {
        for (let i = 0; i < 14; i++) luz.emitir({ x: x + (Math.random() - 0.5) * L, y: y + L * 0.4, vx: (Math.random() - 0.5) * L * 2, vy: -L * Math.random(), vida: 0.8, tam: L * 0.35, cor: '#8f84a8', alfa: 0.4, arrasto: 2 });
      } else {   // buraco negro e supernova: poeira entrando em espiral
        for (let i = 0; i < 70; i++) {
          const a = Math.random() * TAU, d = L * (1.5 + Math.random() * 2.5);
          luz.emitir({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vida: 0.9, tam: L * 0.08, cor: Math.random() < 0.5 ? '#c79bff' : '#ff9ad5', forma: 'rastro', estica: 0.05, atraso: Math.random() * dur / 1000,
            segue: (q) => { const dx = x - q.x, dy = y - q.y, dd = Math.hypot(dx, dy) + 1; q.vx = (dx / dd) * L * 2.5 - (dy / dd) * L * 5; q.vy = (dy / dd) * L * 2.5 + (dx / dd) * L * 5; if (dd < L * 0.3) q.t = q.vida; } });
        }
      }
      const es0 = s ? s.es : 1;
      await this.tween(dur, (q) => {
        this.tremor = Math.max(this.tremor, e.tipo === 'onda' || e.tipo === 'supernova' ? q * 3 : 0.5);
        if (!s) return;
        if (e.tipo === 'cometa') { s.y = r - q * 0.3 + Math.sin(q * 50) * 0.03; s.es = es0 * (1 + q * 0.3); }
        else s.es = es0 * (1 + q * (e.tipo === 'raio' ? 0.3 : 0.7) + Math.sin(q * 40) * 0.04);
      }, (q) => q * q);
    }
    /* o estouro de cada especial */
    coreografia(e) {
      const L = this.L, luz = this.luz, j = A.JOIAS[e.cor] || { base: '#cfd8ff', claro: '#ffffff' };
      if (e.tipo === 'raio') {   // duas estrelas cadentes cruzam a linha
        const x = this.px(e.c), y = this.py(e.r), vel = L / 0.06, h = e.dir === 'h';
        luz.clarao(x, y, L * 2, '#ffffff', 0.35, 0.7); this.tremer(6);
        luz.emitir({ x, y, vx: h ? 1 : 0, vy: h ? 0 : 1, vida: 1, tam: L * 0.75, cor: j.base, forma: 'rastro', estica: L * (h ? this.m.W : this.m.H) * 0.6, alfa: 0.5 });
        for (const s of [-1, 1]) {
          const vida = (L * Math.max(this.m.W, this.m.H)) / vel + 0.15;
          const cab = luz.emitir({ x, y, vx: h ? s * vel : 0, vy: h ? 0 : s * vel, vida, tam: L * 0.5, cor: '#ffffff', forma: 'faisca' });
          const aura = luz.emitir({ x, y, vx: h ? s * vel : 0, vy: h ? 0 : s * vel, vida, tam: L * 1, cor: j.base, alfa: 0.8 });
          if (!cab) continue; void aura;
          cab.segue = (q) => {
            for (let i = 0; i < 2; i++) luz.emitir({ x: q.x - (h ? s * Math.random() * L * 0.4 : (Math.random() - 0.5) * L * 0.25), y: q.y - (h ? (Math.random() - 0.5) * L * 0.25 : s * Math.random() * L * 0.4), vx: h ? -s * vel * 0.08 : (Math.random() - 0.5) * L, vy: h ? (Math.random() - 0.5) * L : -s * vel * 0.08, vida: 0.5, tam: L * 0.3, cor: Math.random() < 0.5 ? j.base : j.claro, forma: 'rastro', estica: 0.25 });
            if (Math.random() < 0.5) luz.emitir({ x: q.x, y: q.y, vx: (Math.random() - 0.5) * L * 3, vy: (Math.random() - 0.5) * L * 3, vida: 1, tam: L * 0.1, cor: '#ffffff', forma: 'faisca', arrasto: 1.5 });
          };
        }
      } else if (e.tipo === 'onda') {   // explosão solar
        const x = this.px(e.c), y = this.py(e.r), R = e.raio + 1;
        this.tremer(14); this.flash = 0.25; this.focar(x, y, 1.12, 0.45);
        luz.clarao(x, y, L * 1.6 * R, '#ffe7b0', 0.5, 0.6); luz.clarao(x, y, L * 1.5 * R, '#ff7a2a', 1.1, 0.5);
        luz.anel(x, y, L * 2.1 * R, '#ffe3a0', 0.55); luz.anel(x, y, L * 3.2 * R, '#ff8a3d', 0.9, { atraso: 0.08 }); luz.anel(x, y, L * 1.4 * R, '#ffffff', 0.35);
        for (let i = 0; i < 70; i++) { const a = (i / 70) * TAU, v = L * (4 + Math.random() * 5) * R / 2; luz.emitir({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0.5 + Math.random() * 0.5, tam: L * (0.16 + Math.random() * 0.16), cor: i % 3 ? '#ffb347' : '#fff2c0', forma: 'rastro', estica: 0.06, arrasto: 2.5 }); }
        for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, v = L * (1 + Math.random() * 2) * R / 2; luz.emitir({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1.2 + Math.random() * 0.6, tam: L * (0.4 + Math.random() * 0.4), cor: Math.random() < 0.5 ? '#ff6a2a' : '#ffb347', arrasto: 2, grav: -L * 2, alfa: 0.3 }); }
        espera(700).then(() => { for (let i = 0; i < 18; i++) luz.emitir({ x: x + (Math.random() - 0.5) * L * 4, y: y + (Math.random() - 0.5) * L * 4, vx: (Math.random() - 0.5) * L, vy: -L * (0.6 + Math.random()), vida: 1.4, tam: L * 0.08, cor: '#ffcf7a' }); });
      } else if (e.tipo === 'cometa') {   // o impacto do asteroide (a queda é desenhada no 2D com rastro de luz)
        const x = this.px(e.para[1]), y = this.py(e.para[0]);
        this.focar(x, y, 1.06, 0.35);
        espera(540).then(() => {
          this.tremer(16); this.flash = 0.2;
          luz.clarao(x, y, L * 2.6, '#fff1d0', 0.45, 0.65); luz.clarao(x, y, L * 2.2, '#ff7a2a', 1, 0.55);
          luz.anel(x, y, L * 3.2, '#ffd8a0', 0.5); luz.anel(x, y, L * 2, '#c9b8e8', 0.8, { atraso: 0.05 });
          luz.explosao(x, y, '#a99ff0', 18, L * 9, { forma: 'faisca', grav: L * 12 }); luz.explosao(x, y, j.base, 22, L * 8);
          for (let i = 0; i < 14; i++) { const a = Math.random() * TAU, v = L * (1 + Math.random() * 2); luz.emitir({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1.3, tam: L * 0.6, cor: '#6d6385', alfa: 0.28, arrasto: 1.5, cresce: L }); }
        });
      } else if (e.tipo === 'prisma') {   // buraco negro: espiral, sucção e estouro de luz no fim
        const x = this.px(e.c), y = this.py(e.r);
        this.focar(x, y, 1.1, 0.6); this.tremer(4);
        for (const [r, c] of e.alvos || []) {
          const x0 = this.px(c), y0 = this.py(r);
          luz.emitir({ x: x0, y: y0, vida: 0.6, tam: L * 0.22, cor: (A.JOIAS[e.cor] || j).base, forma: 'rastro', estica: 0.12, segue: (q) => { const dx = x - q.x, dy = y - q.y, dd = Math.hypot(dx, dy) + 1; q.vx = (dx / dd) * L * 6 - (dy / dd) * L * 6; q.vy = (dy / dd) * L * 6 + (dx / dd) * L * 6; if (dd < L * 0.3) q.t = q.vida; } });
        }
        espera(620).then(() => {
          this.tremer(12); this.flash = 0.3;
          luz.clarao(x, y, L * 3.5, '#ffffff', 0.5, 0.65); luz.clarao(x, y, L * 3, '#c79bff', 1.2, 0.55);
          luz.anel(x, y, L * 5, '#ffd6ff', 0.7); luz.anel(x, y, L * 3.4, '#9a72ff', 0.5, { atraso: 0.06 });
          luz.explosao(x, y, (A.JOIAS[e.cor] || j).base, 40, L * 11, { vida: 0.9 }); luz.explosao(x, y, '#ffffff', 20, L * 9, { forma: 'faisca' });
        });
      } else if (e.tipo === 'supernova') {
        const x = this.px(e.c), y = this.py(e.r);
        this.focar(x, y, 1.14, 0.6); this.tremer(18);
        luz.clarao(x, y, L * 5, '#ffffff', 0.7, 0.7); luz.clarao(x, y, L * 5, '#ff9ad5', 1.4, 0.5);
        luz.anel(x, y, L * 9, '#ffffff', 0.9); luz.anel(x, y, L * 7, '#c79bff', 1.2, { atraso: 0.1 }); luz.anel(x, y, L * 5, '#7fd8ff', 0.8, { atraso: 0.2 });
        luz.explosao(x, y, '#ffffff', 60, L * 14, { forma: 'faisca', vida: 1.2 }); luz.explosao(x, y, '#ff9ad5', 60, L * 12, { vida: 1.1 });
      }
    }
    /* vitória: fogos de luz sobre o tabuleiro */
    fogos(n) {
      if (!this.luz) return;
      const L = this.L, cores = A.JOIAS.map((j) => j.base);
      for (let i = 0; i < (n || 6); i++) espera(i * 260).then(() => {
        const x = this.ox + L * (1 + Math.random() * (this.m.W - 2)), y = this.oy + L * (1 + Math.random() * (this.m.H - 3)), k = cores[i % cores.length];
        this.luz.clarao(x, y, L * 1.6, k, 0.6, 0.6); this.luz.anel(x, y, L * 2.2, k, 0.6);
        this.luz.explosao(x, y, k, 30, L * 8, { grav: L * 3, vida: 1.1 }); this.luz.explosao(x, y, '#ffffff', 10, L * 6, { forma: 'faisca', grav: L * 3 });
      });
    }

    /* ---------- toques ---------- */
    celula(ev) {
      const b = this.cv.getBoundingClientRect(), k = this.cv.clientWidth / (b.width || 1), x = (ev.clientX - b.left) * k, y = (ev.clientY - b.top) * k;   // desfaz o zoom da câmera
      const c = Math.floor((x - this.ox) / this.L), r = Math.floor((y - this.oy) / this.L);
      return this.m.casa(r, c) ? [r, c] : null;
    }
    ligarToques() {
      let ini = null, pos = null;
      this.cv.addEventListener('pointerdown', (ev) => {
        CC.som.iniciar(); this.ultimoToque = performance.now(); this.dica = null;
        if (this.travado) return;
        const cel = this.celula(ev); if (!cel) { this.sel = null; return; }
        if (this.modo === 'martelo') { if (this.ev.aoMartelo) this.ev.aoMartelo(cel[0], cel[1]); return; }
        ini = cel; pos = [ev.clientX, ev.clientY];
        try { this.cv.setPointerCapture(ev.pointerId); } catch (e) { /* ok */ }
      });
      this.cv.addEventListener('pointermove', (ev) => {
        if (!ini || this.travado) return;
        const dx = ev.clientX - pos[0], dy = ev.clientY - pos[1];
        if (Math.max(Math.abs(dx), Math.abs(dy)) < this.L * 0.32) return;
        const alvo = Math.abs(dx) > Math.abs(dy) ? [ini[0], ini[1] + Math.sign(dx)] : [ini[0] + Math.sign(dy), ini[1]];
        const a = ini; ini = null; this.sel = null;
        if (this.m.casa(alvo[0], alvo[1])) this.pedirTroca(a, alvo);
      });
      const fim = (ev) => {
        if (!ini) return;
        const cel = ini; ini = null; void ev;
        if (this.sel && Math.abs(this.sel[0] - cel[0]) + Math.abs(this.sel[1] - cel[1]) === 1) { const a = this.sel; this.sel = null; this.pedirTroca(a, cel); }
        else if (this.sel && this.sel[0] === cel[0] && this.sel[1] === cel[1]) this.sel = null;
        else if (this.ehEspecial(cel) && this.ev.aoTocarEspecial) { this.sel = null; this.ev.aoTocarEspecial(cel[0], cel[1]); }
        else { this.sel = cel; CC.som.tocar('selecionar'); }
      };
      this.cv.addEventListener('pointerup', fim); this.cv.addEventListener('pointercancel', () => { ini = null; });
    }
    ehEspecial([r, c]) { const x = this.m.casa(r, c); return !!(x && x.peca && x.peca.esp && !x.gelo); }
    pedirTroca(a, b) { if (this.ev.aoTrocar) this.ev.aoTrocar(a, b); }

    /* ---------- desenho ---------- */
    quadro(ms) {
      if (!this.vivo) return;
      requestAnimationFrame((t) => this.quadro(t));
      if (globalThis.CC_CONGELAR) return;   // usado só pelos testes de tela, para tirar fotos
      const agora = performance.now(), dt = Math.min(0.05, (ms - (this.ms || ms)) / 1000); this.ms = ms;
      for (const a of this.anims.slice()) {
        const p = Math.min(1, (agora - a.t0) / a.dur); a.fn(a.e(p));
        if (p >= 1) { this.anims.splice(this.anims.indexOf(a), 1); a.res(); }
      }
      if (!this.travado && !this.dica && this.ev.dicaDepois && agora - this.ultimoToque > this.ev.dicaDepois && !this.modo) { this.dica = this.m.dica(); this.dicaT = agora; }
      this.desenhar(ms / 1000, dt);
    }
    desenhar(t, dt) {
      const ctx = this.ctx, L = this.L, m = this.m;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); ctx.clearRect(0, 0, this.cv.width, this.cv.height);
      this.camera(dt);
      if (!this.fundoTab) this.pintarFundoTab();
      ctx.drawImage(this.fundoTab, 0, 0, this.cv.width / this.dpr, this.cv.height / this.dpr);
      for (let r = 0; r < m.H; r++) for (let c = 0; c < m.W; c++) { const k = this.camadas[r][c]; if (k && k.nuvem) A.obstaculo(ctx, 'nuvem', this.px(c), this.py(r), L * 0.98, k.nuvem, this.dpr); }
      for (let r = 0; r < m.H; r++) for (let c = 0; c < m.W; c++) { const k = this.camadas[r][c]; if (k && k.bloco) A.obstaculo(ctx, 'bloco', this.px(c), this.py(r), L, k.bloco, this.dpr); }
      if (this.sel) {
        const [r, c] = this.sel; ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3; ctx.shadowColor = '#fff'; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(this.ox + c * L + 3, this.oy + r * L + 3, L - 6, L - 6, L * 0.2) : ctx.rect(this.ox + c * L + 3, this.oy + r * L + 3, L - 6, L - 6); ctx.stroke(); ctx.restore();
      }
      /* peças */
      const tam = L * 0.9 * this.dpr;
      for (const [id, s] of this.sprites) {
        let x = this.px(s.x), y = this.py(s.y), es = s.es;
        const topo = this.topo[Math.round(s.x)] || 0, al = s.al * Math.max(0, Math.min(1, s.y - topo + 1));
        if (this.sel && this.ids[this.sel[0]] && this.ids[this.sel[0]][this.sel[1]] === id) es *= 1 + Math.sin(t * 8) * 0.06;
        if (this.dica && ((this.ids[this.dica.a[0]][this.dica.a[1]] === id) || (this.ids[this.dica.b[0]][this.dica.b[1]] === id))) {
          const lado = this.ids[this.dica.a[0]][this.dica.a[1]] === id ? 1 : -1, k = Math.sin(t * 9) * 0.08 * L * lado;
          if (this.dica.a[0] === this.dica.b[0]) x += k; else y += k;
        }
        ctx.save(); ctx.translate(x, y); if (s.rot) ctx.rotate(s.rot); ctx.scale(1 / this.dpr, 1 / this.dpr);
        A.desenharPeca(ctx, s.pc, 0, 0, tam, t + id * 0.37, es, al);
        ctx.restore();
      }
      for (let r = 0; r < m.H; r++) for (let c = 0; c < m.W; c++) { const k = this.camadas[r][c]; if (k && k.tesouro) A.obstaculo(ctx, 'tesouro', this.px(c), this.py(r), L, 1, this.dpr); }
      for (let r = 0; r < m.H; r++) for (let c = 0; c < m.W; c++) { const k = this.camadas[r][c]; if (k && k.gelo) A.obstaculo(ctx, 'gelo', this.px(c), this.py(r), L, k.gelo, this.dpr); }
      if (!this.travado && Math.random() < dt * 1.5 && this.sprites.size) {   // brilho de vez em quando numa joia
        const lista = [...this.sprites.values()], s = lista[Math.floor(Math.random() * lista.length)];
        this.parts.push({ x: this.px(s.x) + (Math.random() - 0.5) * L * 0.4, y: this.py(s.y) - L * 0.2, vx: 0, vy: 0, vida: 1, dec: 1.6, cor: '#fff', tam: L * 0.16, tipo: 'faisca' });
      }
      this.desenharEfeitos(ctx, dt);
      this.desenharParticulas(ctx, dt);
      this.desenharTextos(ctx, dt);
      if (this.flash > 0) { ctx.fillStyle = `rgba(255,250,235,${this.flash * 0.8})`; ctx.fillRect(-50, -50, this.cv.width, this.cv.height); this.flash -= dt * 1.8; }
      if (this.luz) this.luz.quadro(dt);
    }
    desenharEfeitos(ctx, dt) {
      const L = this.L;
      for (const e of this.efeitos) {
        e.vida -= dt * ({ prisma: 1.4, supernova: 1.0, raio: 1.05, onda: 1.05, cometa: 1.15, tesouro: 1.1, martelo: 2.6 }[e.tipo] || 3.2);
        const v = Math.max(0, e.vida);
        if (this.luz && (e.tipo === 'raio' || e.tipo === 'onda' || e.tipo === 'supernova')) continue;   // a camada de luz desenha estes
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        if (e.tipo === 'raio') {   // estrela cadente: duas estrelas saem da joia e cruzam a linha deixando um rastro
          const j = A.JOIAS[e.cor] || { base: '#bfe8ff', claro: '#ffffff', escuro: '#5aa0ff' }, q = 1 - v, alc = Math.min(1, q / 0.62);
          const x0 = this.px(e.c), y0 = this.py(e.r), max = L * (e.dir === 'h' ? this.m.W : this.m.H) * 1.05;
          const ponto = (k, s) => (e.dir === 'h' ? [x0 + s * k * max, y0] : [x0, y0 + s * k * max]);
          for (const s of [-1, 1]) {
            const [hx, hy] = ponto(alc, s), [tx, ty] = ponto(Math.max(0, alc - 0.55), s);
            const g = ctx.createLinearGradient(tx, ty, hx, hy); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, j.base); g.addColorStop(1, '#ffffff');
            ctx.strokeStyle = g; ctx.lineCap = 'round'; ctx.globalAlpha = Math.min(1, v * 2.2);
            ctx.lineWidth = L * 0.34; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
            ctx.lineWidth = L * 0.1; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.moveTo((tx + hx) / 2, (ty + hy) / 2); ctx.lineTo(hx, hy); ctx.stroke();
            if (alc < 1) {
              ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.translate(hx, hy); ctx.rotate(q * 9 * s);
              const sp = A.corpoEstrela; ctx.shadowColor = j.base; ctx.shadowBlur = L * 0.5; sp(ctx, L * 0.32, j); ctx.restore();
              if (Math.random() < 0.7) this.parts.push({ x: hx, y: hy, vx: (Math.random() - 0.5) * L, vy: (Math.random() - 0.5) * L, vida: 0.8, dec: 2.2, cor: j.claro, tam: L * 0.12, tipo: 'faisca' });
            }
          }
          ctx.globalAlpha = 1;
        } else if (e.tipo === 'onda') {   // sol: cresce, solta uma explosão solar e anéis de fogo que se espalham
          const j = A.JOIAS[e.cor] || A.JOIAS[2], q = 1 - v, x0 = this.px(e.c), y0 = this.py(e.r), alcance = L * (e.raio + 0.9);
          const rr = alcance * Math.min(1, q * 1.3);
          const calor = ctx.createRadialGradient(x0, y0, 0, x0, y0, rr + 1);
          calor.addColorStop(0, `rgba(255,250,220,${0.75 * v})`); calor.addColorStop(0.4, `rgba(255,190,80,${0.5 * v})`); calor.addColorStop(1, 'rgba(255,90,40,0)');
          ctx.fillStyle = calor; ctx.beginPath(); ctx.arc(x0, y0, rr + 1, 0, TAU); ctx.fill();
          ctx.save(); ctx.translate(x0, y0); ctx.rotate(q * 2);   // labaredas
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * TAU, l = alcance * (0.5 + 0.6 * Math.min(1, q * 1.5)) * (i % 2 ? 0.75 : 1);
            ctx.strokeStyle = `rgba(255,${i % 2 ? 170 : 220},90,${0.7 * v})`; ctx.lineWidth = L * 0.12 * v + 1; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(Math.cos(a) * L * 0.4, Math.sin(a) * L * 0.4); ctx.quadraticCurveTo(Math.cos(a + 0.25) * l * 0.6, Math.sin(a + 0.25) * l * 0.6, Math.cos(a) * l, Math.sin(a) * l); ctx.stroke();
          }
          ctx.restore();
          for (const atr of [0.1, 0.3]) {
            const k = Math.max(0, (q - atr) / (1 - atr)); if (k <= 0) continue;
            ctx.strokeStyle = `rgba(255,${atr < 0.2 ? 240 : 170},${atr < 0.2 ? 180 : 80},${1 - k})`; ctx.lineWidth = L * 0.4 * (1 - k) + 1;
            ctx.beginPath(); ctx.arc(x0, y0, k * alcance, 0, TAU); ctx.stroke();
          }
          if (q < 0.45) { ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1 - q / 0.45; ctx.translate(x0, y0); A.formaSol(ctx, L * (0.5 + q * 1.6), j, q * 6); ctx.restore(); }
          if (Math.random() < 0.6 * v) this.parts.push({ x: x0 + (Math.random() - 0.5) * rr, y: y0 + (Math.random() - 0.5) * rr, vx: 0, vy: -L * 1.5, vida: 0.8, dec: 1.4, cor: '#ffb347', tam: L * 0.14, tipo: 'brasa' });
        } else if (e.tipo === 'cometa') {   // asteroide: sobe girando, cai em arco com rastro de fogo e abre uma cratera
          const j = A.JOIAS[e.cor] || A.JOIAS[3], q = 1 - v, voo = Math.min(1, q / 0.62), x0 = this.px(e.de[1]), y0 = this.py(e.de[0]), x1 = this.px(e.para[1]), y1 = this.py(e.para[0]);
          const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - L * 2.2;
          const pt = (k) => [(1 - k) * (1 - k) * x0 + 2 * (1 - k) * k * mx + k * k * x1, (1 - k) * (1 - k) * y0 + 2 * (1 - k) * k * my + k * k * y1];
          if (voo < 1) {
            const k0 = Math.max(0, voo - 0.3);
            if (this.luz) {   // rastro de fogo e fumaça na camada de luz
              const [hx, hy] = pt(voo), [ax, ay] = pt(Math.max(0, voo - 0.05)), ang = Math.atan2(hy - ay, hx - ax);
              for (let i = 0; i < 4; i++) this.luz.emitir({ x: hx + (Math.random() - 0.5) * L * 0.3, y: hy + (Math.random() - 0.5) * L * 0.3, vx: -Math.cos(ang) * L * 5 + (Math.random() - 0.5) * L, vy: -Math.sin(ang) * L * 5 + (Math.random() - 0.5) * L, vida: 0.4, tam: L * (0.3 + Math.random() * 0.3), cor: i % 3 === 0 ? '#fff1c0' : i % 3 === 1 ? '#ffb347' : '#ff5a1f', alfa: 0.8, forma: 'rastro', estica: 0.12, arrasto: 1.2 });
              this.luz.emitir({ x: hx, y: hy, vida: 0.06, tam: L * 1.1, cor: '#ff9a3c', alfa: 0.5 });
            } else for (let k = k0; k < voo; k += 0.02) {   // rastro de fogo
              const [x, y] = pt(k), f = (k - k0) / (voo - k0 + 0.001);
              ctx.fillStyle = `rgba(255,${120 + f * 120},${40 + f * 60},${0.55 * f})`; ctx.beginPath(); ctx.arc(x, y, L * (0.08 + 0.22 * f), 0, TAU); ctx.fill();
            }
            const [hx, hy] = pt(voo);
            ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.translate(hx, hy); A.formaAsteroide(ctx, L * (0.42 + Math.sin(voo * Math.PI) * 0.2), j, q * 10); ctx.restore();
          } else {
            if (!e.caiu) { e.caiu = true; this.tremer(9); CC.som.vibrar(25); for (let i = 0; i < 14; i++) { const a = Math.random() * TAU, vv = L * (2 + Math.random() * 4); this.parts.push({ x: x1, y: y1, vx: Math.cos(a) * vv, vy: Math.sin(a) * vv - L * 2, vida: 1, dec: 1.3, cor: i % 3 ? '#9d92b8' : j.base, tam: L * (0.08 + Math.random() * 0.1), tipo: 'rocha', rot: Math.random() * 6 }); } }
            const k = (q - 0.62) / 0.38;
            const g = ctx.createRadialGradient(x1, y1, 0, x1, y1, L * (0.6 + k * 1.4));
            g.addColorStop(0, `rgba(255,240,200,${1 - k})`); g.addColorStop(0.5, `rgba(255,140,60,${0.6 * (1 - k)})`); g.addColorStop(1, 'rgba(255,90,40,0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x1, y1, L * (0.6 + k * 1.4), 0, TAU); ctx.fill();
            ctx.strokeStyle = `rgba(255,220,170,${1 - k})`; ctx.lineWidth = L * 0.15 * (1 - k) + 1; ctx.beginPath(); ctx.arc(x1, y1, L * (0.3 + k * 1.3), 0, TAU); ctx.stroke();
          }
        } else if (e.tipo === 'tesouro') {   // baú que pula e brilha
          const q = 1 - v, x0 = this.px(e.c), y0 = this.py(e.r) - Math.sin(Math.min(1, q * 1.4) * Math.PI / 2) * L * 0.9;
          ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.min(1, v * 3);
          ctx.translate(x0, y0); ctx.scale(1 + Math.sin(q * Math.PI) * 0.5, 1 + Math.sin(q * Math.PI) * 0.5); ctx.rotate(Math.sin(q * 12) * 0.12);
          A.formaTesouro(ctx, L * 0.42);
        } else if (e.tipo === 'prisma') {   // buraco negro: redemoinho escuro que puxa as joias
          const x0 = this.px(e.c), y0 = this.py(e.r), q = 1 - v, raio = L * (1.2 + Math.sin(q * Math.PI) * 2.2);
          ctx.globalCompositeOperation = 'source-over';
          const g = ctx.createRadialGradient(x0, y0, 0, x0, y0, raio);
          g.addColorStop(0, `rgba(0,0,0,${0.85 * v})`); g.addColorStop(0.35, `rgba(40,10,70,${0.6 * v})`); g.addColorStop(1, 'rgba(40,10,70,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x0, y0, raio, 0, TAU); ctx.fill();
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 4; i++) {
            ctx.strokeStyle = `rgba(${i % 2 ? '255,150,220' : '170,130,255'},${0.7 * v})`; ctx.lineWidth = L * 0.08;
            ctx.beginPath();
            for (let k = 0; k <= 24; k++) { const f = k / 24, a = i * TAU / 4 + f * 3.2 + q * 8, r = raio * (1 - f) * 0.9; const x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
            ctx.stroke();
          }
          ctx.strokeStyle = `rgba(255,200,140,${v})`; ctx.lineWidth = L * 0.06; ctx.beginPath(); ctx.arc(x0, y0, L * 0.42, 0, TAU); ctx.stroke();
          ctx.globalCompositeOperation = 'source-over';   // o próprio buraco negro cresce e some no meio do redemoinho
          A.desenharPeca(ctx, { cor: -1, esp: 'prisma', tipo: 'joia' }, x0, y0, L * (1 + Math.sin(q * Math.PI) * 0.9), q * 4, 1, Math.min(1, v * 2.5));
        } else if (e.tipo === 'supernova') {
          const raio = (1 - v) * L * Math.max(this.m.W, this.m.H) * 1.2;
          ctx.globalCompositeOperation = 'source-over';
          const g = ctx.createRadialGradient(this.px(e.c), this.py(e.r), 0, this.px(e.c), this.py(e.r), L * 3 * Math.sin(v * Math.PI) + 1);
          g.addColorStop(0, `rgba(0,0,0,${0.9 * v})`); g.addColorStop(1, 'rgba(30,0,60,0)'); ctx.fillStyle = g; ctx.fillRect(this.ox - L, this.oy - L, L * (this.m.W + 2), L * (this.m.H + 2));
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = `rgba(255,190,240,${v})`; ctx.lineWidth = L * 0.6 * v; ctx.beginPath(); ctx.arc(this.px(e.c), this.py(e.r), raio, 0, TAU); ctx.stroke();
        } else if (e.tipo === 'martelo') {
          ctx.strokeStyle = `rgba(255,240,200,${v})`; ctx.lineWidth = L * 0.15; ctx.beginPath(); ctx.arc(this.px(e.c), this.py(e.r), (1 - v) * L * 1.2 + L * 0.2, 0, TAU); ctx.stroke();
        }
        ctx.restore();
      }
      this.efeitos = this.efeitos.filter((e) => e.vida > 0);
    }
    desenharParticulas(ctx, dt) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const p of this.parts) {
        p.vida -= dt * p.dec; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += this.L * 6 * dt; p.vx *= 0.98;
        if (p.vida <= 0) continue;
        ctx.globalAlpha = Math.min(1, p.vida * 1.4); ctx.fillStyle = p.cor;
        if (p.tipo === 'faisca') A.faisca(ctx, p.x, p.y, p.tam * (0.6 + p.vida * 0.6));
        else if (p.tipo === 'brasa') { p.vy -= this.L * 7.5 * dt; const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.tam); g.addColorStop(0, '#fff2c0'); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.tam, 0, TAU); ctx.fill(); }
        else if (p.tipo === 'rocha') { p.rot = (p.rot || 0) + dt * 8; ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.beginPath(); ctx.moveTo(0, -p.tam); ctx.lineTo(p.tam * 0.9, -p.tam * 0.2); ctx.lineTo(p.tam * 0.5, p.tam * 0.8); ctx.lineTo(-p.tam * 0.7, p.tam * 0.6); ctx.lineTo(-p.tam * 0.8, -p.tam * 0.4); ctx.fill(); ctx.restore(); }
        else if (p.tipo === 'caco') { ctx.beginPath(); ctx.moveTo(p.x, p.y - p.tam); ctx.lineTo(p.x + p.tam * 0.6, p.y + p.tam * 0.5); ctx.lineTo(p.x - p.tam * 0.6, p.y + p.tam * 0.4); ctx.fill(); }
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.tam * 0.6 * p.vida + 0.5, 0, TAU); ctx.fill(); }
      }
      ctx.restore();
      this.parts = this.parts.filter((p) => p.vida > 0);
      if (this.parts.length > 600) this.parts.splice(0, this.parts.length - 600);
    }
    desenharTextos(ctx, dt) {
      for (const tx of this.textos) {
        tx.vida -= dt * (tx.grande ? 0.9 : 1.3); tx.y -= dt * this.L * (tx.grande ? 0.4 : 1.1);
        if (tx.vida <= 0) continue;
        const k = tx.grande ? Math.min(1, (1 - tx.vida) * 6) : 1, tam = (tx.grande ? 0.95 : 0.46) * this.L;
        ctx.save(); ctx.globalAlpha = Math.min(1, tx.vida * 2); ctx.translate(tx.x, tx.y); ctx.scale(0.6 + 0.4 * ease.pulo(k), 0.6 + 0.4 * ease.pulo(k));
        ctx.font = `800 ${tam}px Grandstander, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = tam * 0.16; ctx.strokeStyle = 'rgba(40,20,90,0.85)'; ctx.strokeText(tx.txt, 0, 0);
        ctx.shadowColor = tx.cor; ctx.shadowBlur = tam * 0.4; ctx.fillStyle = tx.cor; ctx.fillText(tx.txt, 0, 0);
        ctx.restore();
      }
      this.textos = this.textos.filter((t) => t.vida > 0);
    }
  }
  CC.Vista = Vista;
})(globalThis.CC = globalThis.CC || {});
