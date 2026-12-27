/* Prévia dos especiais épicos do Astrogemas: um tabuleiro parado e quatro botões, um para cada especial.
   O desenho das joias vem de arte.js e o brilho de luz.js (WebGL); aqui só fica a coreografia de cada especial. */
(function () {
  'use strict';
  const A = CC.arte, TAU = Math.PI * 2, W = 8, H = 8;
  const palco = document.getElementById('palco'), cv = document.getElementById('tab'), ctx = cv.getContext('2d');
  const luz = new CC.Luz(document.getElementById('luz')), veu = document.getElementById('veu');
  let L = 40, ox = 0, oy = 0, dpr = 1, g = [], ocupado = false;
  const cam = { zoom: 1, fx: 0, fy: 0, tremor: 0, alvoZoom: 1 }, tela = { escuro: 0, alvoEscuro: 0, branco: 0 };
  const objetos = [];   // coisas desenhadas no 2D fora da grade (asteroide voando etc.)

  const nova = (cor, esp) => ({ cor, esp: esp || null, es: 1, al: 1, dx: 0, dy: 0, rot: 0, branco: 0, id: Math.random() * 1000 });
  function encher() { g = Array.from({ length: H }, () => Array.from({ length: W }, () => nova(Math.floor(Math.random() * 5)))); }
  function medir() {
    const w = palco.clientWidth, h = palco.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; luz.medir(w, h, dpr);
    L = Math.floor(Math.min((w - 12) / W, (h - 12) / H)); ox = (w - L * W) / 2; oy = (h - L * H) / 2; A.limparCache();
  }
  const px = (c) => ox + (c + 0.5) * L, py = (r) => oy + (r + 0.5) * L;
  /* relógio próprio (em ms): tudo anda pelo quadro, então dá para pausar e testar quadro a quadro */
  let relogio = 0, quadros = 0;
  const agenda = [];
  const agendar = (ms, fn) => { const a = { ate: relogio + ms, fn }; agenda.push(a); return a; };
  const repetir = (ms, fn) => { const a = { ate: relogio + ms, fn, cada: ms }; agenda.push(a); return a; };
  const cancelar = (a) => { const i = agenda.indexOf(a); if (i >= 0) agenda.splice(i, 1); };
  const espera = (ms) => new Promise((r) => agendar(ms, r));
  const anims = [];
  function tween(ms, fn, e) { return new Promise((res) => anims.push({ t0: relogio, ms, fn, e: e || ((q) => 1 - Math.pow(1 - q, 3)), res })); }
  const cor = (k) => A.JOIAS[k] ? A.JOIAS[k].base : '#ffffff', claro = (k) => A.JOIAS[k] ? A.JOIAS[k].claro : '#ffffff';
  function focar(r, c, zoom) { cam.alvoZoom = zoom; cam.fx = px(c); cam.fy = py(r); }
  function soltar() { cam.alvoZoom = 1; tela.alvoEscuro = 0; }

  /* estilhaçar uma joia: clarão branco, cacos da cor e faíscas */
  function estilhacar(r, c, forca, tipo) {
    const p = g[r] && g[r][c]; if (!p || p.al <= 0) return;
    const x = px(c), y = py(r), k = cor(p.cor);
    p.branco = 0.5;
    tween(200, (q) => { p.es = 1 + q * 0.25; p.branco = 0.5 * (1 - q); }).then(() => tween(160, (q) => { p.es = 1.25 * (1 - q); p.al = 1 - q; }));
    luz.clarao(x, y, L * 0.8, claro(p.cor), 0.35, 0.55);
    luz.explosao(x, y, k, 16, L * 7 * (forca || 1));
    luz.explosao(x, y, '#ffffff', 6, L * 5 * (forca || 1), { forma: 'faisca', tam: 5 });
    if (tipo === 'fogo') luz.explosao(x, y, '#ff8a3d', 10, L * 4, { forma: 'brilho', tam: 10, grav: -L * 3, arrasto: 1.5, vida: 1, alfa: 0.5 });
  }

  /* ---------- estrela cadente ---------- */
  async function estrelaCadente() {
    const r = 3, c = 3, p = g[r][c]; p.esp = 'lh'; p.cor = 0; const k = cor(0);
    await espera(250);
    focar(r, c, 1.07); tela.alvoEscuro = 0.45;
    for (let i = 0; i < 40; i++) {   // carga: luz sendo puxada para a joia
      const a = Math.random() * TAU, d = L * (2 + Math.random() * 1.5);
      luz.emitir({ x: px(c) + Math.cos(a) * d, y: py(r) + Math.sin(a) * d, vx: -Math.cos(a) * d * 2.2, vy: -Math.sin(a) * d * 2.2, vida: 0.45, tam: 4 + Math.random() * 3, cor: claro(0), forma: 'rastro', estica: 0.06, atraso: Math.random() * 0.35 });
    }
    luz.clarao(px(c), py(r), L * 1.6, k, 0.8, 0.8);
    await tween(550, (q) => { p.es = 1 + Math.sin(q * Math.PI * 6) * 0.06 + q * 0.3; });
    /* disparo: duas estrelas saem para os lados deixando um rastro largo */
    luz.clarao(px(c), py(r), L * 2.4, '#ffffff', 0.4, 0.8); tela.branco = 0.18; cam.tremor = 6;
    p.al = 0;
    const vel = L * 13;
    for (const s of [-1, 1]) {
      const cab = luz.emitir({ x: px(c), y: py(r), vx: s * vel, vy: 0, vida: 1.1, tam: L * 0.55, cor: '#ffffff', forma: 'faisca' });
      const aura = luz.emitir({ x: px(c), y: py(r), vx: s * vel, vy: 0, vida: 1.1, tam: L * 1.1, cor: k, alfa: 0.9 });
      let ultimaCol = c;
      cab.segue = (h) => {
        aura.x = h.x;
        for (let i = 0; i < 3; i++) luz.emitir({ x: h.x - s * Math.random() * L * 0.4, y: h.y + (Math.random() - 0.5) * L * 0.25, vx: -s * vel * 0.08, vy: (Math.random() - 0.5) * L, vida: 0.6, tam: L * 0.32, cor: Math.random() < 0.5 ? k : claro(0), forma: 'rastro', estica: 0.25 });
        if (Math.random() < 0.6) luz.emitir({ x: h.x, y: h.y, vx: (Math.random() - 0.5) * L * 3, vy: (Math.random() - 0.5) * L * 3, vida: 1.2, tam: 4, cor: '#ffffff', forma: 'faisca', arrasto: 1.5 });
        const col = Math.floor((h.x - ox) / L);
        if (col !== ultimaCol && col >= 0 && col < W) { ultimaCol = col; estilhacar(r, col, 1); cam.tremor = Math.max(cam.tremor, 3); }
      };
    }
    luz.emitir({ x: px(c), y: py(r), vx: 1, vy: 0, vida: 1.2, tam: L * 0.9, cor: k, forma: 'rastro', estica: L * W * 0.55, alfa: 0.55 });   // faixa de luz que fica na linha
    await espera(900); soltar(); await espera(500); await reencher();
  }

  /* ---------- sol ---------- */
  async function sol() {
    const r = 4, c = 4, p = g[r][c]; p.esp = 'bomba'; p.cor = 2;
    await espera(250);
    focar(r, c, 1.09); tela.alvoEscuro = 0.55;
    const brasa = repetir(40, () => { for (let i = 0; i < 4; i++) { const a = Math.random() * TAU, d = L * (0.6 + Math.random()); luz.emitir({ x: px(c) + Math.cos(a) * d, y: py(r) + Math.sin(a) * d, vx: 0, vy: -L * (1 + Math.random()), vida: 0.9, tam: 6 + Math.random() * 6, cor: Math.random() < 0.5 ? '#ffb347' : '#ff7a2a', arrasto: 0.5 }); } cam.tremor = Math.max(cam.tremor, 1.5); });
    const brilho = luz.emitir({ x: px(c), y: py(r), vida: 0.9, tam: L, cresce: L * 3, cor: '#ffcf5a', alfa: 0.9 });
    await tween(850, (q) => { p.es = 1 + q * 0.9 + Math.sin(q * 40) * 0.03; }, (q) => q * q);
    cancelar(brasa); void brilho;
    /* explosão solar */
    p.al = 0; tela.branco = 0.22; cam.tremor = 16; cam.alvoZoom = 1.14;
    const x = px(c), y = py(r);
    luz.clarao(x, y, L * 3.2, '#ffe7b0', 0.5, 0.6); luz.clarao(x, y, L * 3, '#ff7a2a', 1.1, 0.5);
    luz.anel(x, y, L * 4.2, '#ffe3a0', 0.55); luz.anel(x, y, L * 6.5, '#ff8a3d', 0.9, { atraso: 0.08 }); luz.anel(x, y, L * 3, '#ffffff', 0.35);
    for (let i = 0; i < 90; i++) {   // labaredas
      const a = (i / 90) * TAU + Math.random() * 0.05, v = L * (8 + Math.random() * 10);
      luz.emitir({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0.5 + Math.random() * 0.5, tam: L * (0.18 + Math.random() * 0.2), cor: i % 3 ? '#ffb347' : '#fff2c0', forma: 'rastro', estica: 0.06, arrasto: 2.5 });
    }
    for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, v = L * (2 + Math.random() * 4); luz.emitir({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1 + Math.random() * 0.8, tam: L * (0.4 + Math.random() * 0.5), cor: Math.random() < 0.5 ? '#ff6a2a' : '#ffb347', arrasto: 2, grav: -L * 2, alfa: 0.35 }); }
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
      const d = Math.abs(dr) + Math.abs(dc); if (!d || d > 2 || !g[r + dr] || !g[r + dr][c + dc]) continue;
      agendar(60 + d * 120, () => estilhacar(r + dr, c + dc, 1.2, 'fogo'));
    }
    agendar(200, () => { cam.alvoZoom = 1.05; });
    await espera(700); soltar();
    for (let i = 0; i < 30; i++) luz.emitir({ x: x + (Math.random() - 0.5) * L * 5, y: y + (Math.random() - 0.5) * L * 5, vx: (Math.random() - 0.5) * L, vy: -L * (0.6 + Math.random()), vida: 1.6, tam: 3 + Math.random() * 4, cor: '#ffcf7a', atraso: Math.random() * 0.5 });
    await espera(700); await reencher();
  }

  /* ---------- asteroide ---------- */
  async function asteroide() {
    const r = 6, c = 1, p = g[r][c]; p.esp = 'cometa'; p.cor = 3;
    const alvo = [1, 6];
    await espera(250);
    tela.alvoEscuro = 0.3;
    for (let i = 0; i < 18; i++) luz.emitir({ x: px(c) + (Math.random() - 0.5) * L, y: py(r) + L * 0.4, vx: (Math.random() - 0.5) * L * 2, vy: -L * Math.random(), vida: 0.8, tam: L * 0.35, cor: '#8f84a8', alfa: 0.45, arrasto: 2 });
    await tween(450, (q) => { p.dy = -q * L * 0.25 + Math.sin(q * 50) * L * 0.03; p.es = 1 + q * 0.3; p.rot = q * 0.5; });
    /* sobe e some no alto */
    const voo = { tipo: 'ast', cor: 3, x: px(c), y: py(r), es: 1.3, rot: 0 }; objetos.push(voo); p.al = 0;
    luz.clarao(px(c), py(r), L * 1.5, '#ffb347', 0.4, 0.8);
    await tween(330, (q) => { voo.y = py(r) - q * (py(r) + L * 2); voo.es = 1.3 - q * 0.6; voo.rot += 0.3; luz.emitir({ x: voo.x, y: voo.y + L * 0.3, vx: 0, vy: L * 3, vida: 0.4, tam: L * 0.4, cor: '#ff8a3d', forma: 'rastro', estica: 0.08 }); }, (q) => q * q);
    /* mira: um alvo pulsando onde ele vai cair */
    const mira = { tipo: 'mira', x: px(alvo[1]), y: py(alvo[0]), t: 0 }; objetos.push(mira);
    focar(alvo[0], alvo[1], 1.06); tela.alvoEscuro = 0.45;
    await espera(550);
    /* queda em diagonal com rastro de fogo e fumaça */
    const x0 = palco.clientWidth + L, y0 = -L * 2, x1 = px(alvo[1]), y1 = py(alvo[0]);
    voo.es = 1.6;
    await tween(480, (q) => {
      voo.x = x0 + (x1 - x0) * q; voo.y = y0 + (y1 - y0) * q; voo.rot += 0.25;
      const ang = Math.atan2(y1 - y0, x1 - x0);
      for (let i = 0; i < 6; i++) luz.emitir({ x: voo.x + (Math.random() - 0.5) * L * 0.4, y: voo.y + (Math.random() - 0.5) * L * 0.4, vx: -Math.cos(ang) * L * 6 + (Math.random() - 0.5) * L, vy: -Math.sin(ang) * L * 6 + (Math.random() - 0.5) * L, vida: 0.45, tam: L * (0.45 + Math.random() * 0.45), cor: i % 3 === 0 ? '#fff1c0' : i % 3 === 1 ? '#ffb347' : '#ff5a1f', alfa: 0.8, forma: 'rastro', estica: 0.14, arrasto: 1.2 });
      luz.emitir({ x: voo.x, y: voo.y, vida: 0.08, tam: L * 1.3, cor: '#ff9a3c', alfa: 0.55 });
      luz.emitir({ x: voo.x, y: voo.y, vx: (Math.random() - 0.5) * L, vy: (Math.random() - 0.5) * L, vida: 1, tam: L * 0.6, cor: '#5a5070', alfa: 0.25, arrasto: 1, cresce: L });
    }, (q) => q * q);
    objetos.splice(objetos.indexOf(voo), 1); objetos.splice(objetos.indexOf(mira), 1);
    /* impacto */
    tela.branco = 0.3; cam.tremor = 20; cam.alvoZoom = 1.12;
    luz.clarao(x1, y1, L * 2.8, '#fff1d0', 0.45, 0.7); luz.clarao(x1, y1, L * 2.4, '#ff7a2a', 1, 0.6);
    luz.anel(x1, y1, L * 3.5, '#ffd8a0', 0.5); luz.anel(x1, y1, L * 2.2, '#c9b8e8', 0.8, { atraso: 0.05 });
    luz.explosao(x1, y1, '#a99ff0', 24, L * 9, { forma: 'faisca', grav: L * 12 });
    luz.explosao(x1, y1, cor(3), 30, L * 8);
    for (let i = 0; i < 20; i++) { const a = Math.random() * TAU, v = L * (1 + Math.random() * 2); luz.emitir({ x: x1, y: y1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1.4, tam: L * 0.7, cor: '#6d6385', alfa: 0.3, arrasto: 1.5, cresce: L }); }
    estilhacar(alvo[0], alvo[1], 1.4, 'fogo');
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) agendar(110, () => estilhacar(alvo[0] + dr, alvo[1] + dc, 1.2, 'fogo'));
    await espera(250); soltar(); await espera(800); await reencher();
  }

  /* ---------- buraco negro ---------- */
  async function buracoNegro() {
    const r = 3, c = 4, p = g[r][c]; p.esp = 'prisma'; p.cor = -1;
    await espera(250);
    focar(r, c, 1.1); tela.alvoEscuro = 0.7;
    const x = px(c), y = py(r);
    const espiral = repetir(30, () => {   // disco de acreção: poeira entrando em espiral
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * TAU, d = L * (1.5 + Math.random() * 2.5);
        luz.emitir({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vida: 0.9, tam: 3 + Math.random() * 3, cor: Math.random() < 0.5 ? '#c79bff' : '#ff9ad5', forma: 'rastro', estica: 0.05,
          segue: (q) => { const dx = x - q.x, dy = y - q.y, dd = Math.hypot(dx, dy) + 1; q.vx = (dx / dd) * L * 2.5 - (dy / dd) * L * 5; q.vy = (dy / dd) * L * 2.5 + (dx / dd) * L * 5; if (dd < L * 0.3) q.t = q.vida; } });
      }
    });
    await tween(700, (q) => { p.es = 1 + q * 0.8; });
    /* sucção: as joias da cor mais comum entram em espiral */
    const conta = [0, 0, 0, 0, 0]; g.forEach((l) => l.forEach((q) => { if (q.cor >= 0 && q.al > 0) conta[q.cor]++; }));
    const alvoCor = conta.indexOf(Math.max(...conta)), lista = [];
    g.forEach((l, rr) => l.forEach((q, cc) => { if (q.cor === alvoCor && q.al > 0) lista.push([rr, cc, q]); }));
    lista.sort((a, b) => Math.hypot(a[0] - r, a[1] - c) - Math.hypot(b[0] - r, b[1] - c));
    cam.tremor = 4;
    await Promise.all(lista.map(([rr, cc, q], i) => espera(i * 45).then(() => {
      q.branco = 0.5; const x0 = px(cc), y0 = py(rr), a0 = Math.atan2(y0 - y, x0 - x), d0 = Math.hypot(x0 - x, y0 - y);
      return tween(750, (k) => {
        const d = d0 * (1 - k), a = a0 + k * 3.2; q.dx = x + Math.cos(a) * d - x0; q.dy = y + Math.sin(a) * d - y0; q.es = 1 - k * 0.8; q.rot = k * 8;
        luz.emitir({ x: x0 + q.dx, y: y0 + q.dy, vx: -Math.sin(a) * L * 2, vy: Math.cos(a) * L * 2, vida: 0.35, tam: L * 0.22, cor: cor(alvoCor), forma: 'rastro', estica: 0.12 });
      }, (k) => k * k).then(() => { q.al = 0; luz.clarao(x, y, L * 0.8, claro(alvoCor), 0.25, 0.7); });
    })));
    cancelar(espiral);
    /* colapso e estouro */
    await tween(220, (q) => { p.es = 1.8 * (1 - q) + 0.15; });
    p.al = 0; tela.branco = 0.35; cam.tremor = 14; cam.alvoZoom = 1.15;
    luz.clarao(x, y, L * 4, '#ffffff', 0.5, 0.7); luz.clarao(x, y, L * 3.5, '#c79bff', 1.2, 0.6);
    luz.anel(x, y, L * 6, '#ffd6ff', 0.7); luz.anel(x, y, L * 4, '#9a72ff', 0.5, { atraso: 0.06 });
    luz.explosao(x, y, cor(alvoCor), 60, L * 12, { vida: 0.9 }); luz.explosao(x, y, '#ffffff', 30, L * 10, { forma: 'faisca' });
    await espera(400); soltar(); await espera(600); await reencher();
  }

  async function reencher() {
    for (let c = 0; c < W; c++) {
      const vivos = []; for (let r = H - 1; r >= 0; r--) if (g[r][c].al > 0) vivos.push(g[r][c]);
      let r = H - 1;
      for (const q of vivos) { const de = g.findIndex((l) => l[c] === q); q.dy = (de - r) * L; g[r][c] = q; r--; }
      let n = 1; for (; r >= 0; r--, n++) { const q = nova(Math.floor(Math.random() * 5)); q.dy = -(n + r) * L - L; g[r][c] = q; }
    }
    const todos = g.flat().filter((q) => q.dy);
    await tween(420, (k) => { for (const q of todos) q.dy0 === undefined && (q.dy0 = q.dy), q.dy = q.dy0 * (1 - k); }, (k) => k * k).then(() => todos.forEach((q) => { q.dy = 0; delete q.dy0; }));
    g.flat().forEach((q) => { q.es = 1; q.dx = 0; q.rot = 0; q.branco = 0; });
  }

  /* ---------- desenho ---------- */
  let ultimo = performance.now();
  function quadro(real) {
    requestAnimationFrame(quadro);
    if (globalThis.PARAR_EM && quadros >= globalThis.PARAR_EM) return;
    const dt = globalThis.PASSO_FIXO || Math.min(0.05, (real - ultimo) / 1000); ultimo = real;
    relogio += dt * 1000; quadros++; const agora = relogio, t = agora / 1000;
    for (const a of agenda.slice()) if (a.ate <= relogio) { if (a.cada) { a.ate += a.cada; a.fn(); } else { cancelar(a); a.fn(); } }
    for (const a of anims.slice()) { const q = Math.min(1, (agora - a.t0) / a.ms); a.fn(a.e(q)); if (q >= 1) { anims.splice(anims.indexOf(a), 1); a.res(); } }
    cam.zoom += (cam.alvoZoom - cam.zoom) * Math.min(1, dt * 7); tela.escuro += (tela.alvoEscuro - tela.escuro) * Math.min(1, dt * 6);
    cam.tremor *= Math.pow(0.02, dt);
    const tx = (Math.random() - 0.5) * cam.tremor, ty = (Math.random() - 0.5) * cam.tremor;
    const mx = palco.clientWidth / 2, my = palco.clientHeight / 2;
    palco.style.transform = `translate(${-(cam.fx - mx) * (cam.zoom - 1) + tx}px, ${-(cam.fy - my) * (cam.zoom - 1) + ty}px) scale(${cam.zoom})`;
    veu.style.background = `rgba(${tela.branco > 0.01 ? '255,250,235' : '4,2,20'},${tela.branco > 0.01 ? tela.branco : tela.escuro})`;
    tela.branco = Math.max(0, tela.branco - dt * 2.2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      ctx.fillStyle = (r + c) % 2 ? 'rgba(60,50,140,0.55)' : 'rgba(80,70,170,0.55)';
      ctx.beginPath(); ctx.roundRect(ox + c * L + 1.5, oy + r * L + 1.5, L - 3, L - 3, L * 0.18); ctx.fill();
    }
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const q = g[r][c]; if (!q || q.al <= 0) continue;
      ctx.save(); ctx.translate(px(c) + q.dx, py(r) + q.dy); if (q.rot) ctx.rotate(q.rot); ctx.scale(1 / dpr, 1 / dpr);
      A.desenharPeca(ctx, { cor: q.cor, esp: q.esp, tipo: 'joia', id: q.id }, 0, 0, L * 0.9 * dpr, t + q.id, q.es, q.al);
      ctx.restore();
      if (q.branco > 0.02) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = q.branco; ctx.fillStyle = q.cor >= 0 ? claro(q.cor) : '#fff'; ctx.beginPath(); ctx.arc(px(c) + q.dx, py(r) + q.dy, L * 0.34 * q.es, 0, TAU); ctx.fill(); ctx.restore(); q.branco = Math.max(0, q.branco - dt * 3); }
    }
    for (const o of objetos) {
      if (o.tipo === 'ast') { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot); A.formaAsteroide(ctx, L * 0.45 * o.es, A.JOIAS[o.cor], t); ctx.restore(); }
      if (o.tipo === 'mira') { o.t += dt; const k = 0.5 + 0.5 * Math.sin(o.t * 14); ctx.save(); ctx.strokeStyle = `rgba(255,90,70,${0.5 + 0.5 * k})`; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.arc(o.x, o.y, L * (0.55 + 0.1 * k), 0, TAU); ctx.stroke(); ctx.restore(); }
    }
    luz.quadro(dt);
  }

  const botoes = { estrela: estrelaCadente, sol, asteroide, buraco: buracoNegro };
  document.querySelectorAll('[data-esp]').forEach((b) => (b.onclick = async () => {
    if (ocupado) return; ocupado = true; document.body.classList.add('rodando');
    try { await botoes[b.dataset.esp](); } finally { ocupado = false; document.body.classList.remove('rodando'); }
  }));
  addEventListener('resize', medir);
  encher(); medir(); requestAnimationFrame(quadro);
  if (!luz.ok) document.getElementById('aviso').hidden = false;
  globalThis.PREVIA = Object.assign(botoes, { quadros: () => quadros });
})();
