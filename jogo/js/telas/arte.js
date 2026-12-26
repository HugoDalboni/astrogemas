/* Arte das joias, obstáculos e ícones, toda desenhada em código (sem imagens prontas).
   Cada joia é desenhada uma vez por tamanho num canvas fora da tela e depois só copiada, para ficar leve. */
(function (CC) {
  'use strict';
  const TAU = Math.PI * 2;
  const JOIAS = [
    { nome: 'ciano', base: '#3FD6E8', claro: '#C4F8FF', escuro: '#0A6F8C' },
    { nome: 'rosa', base: '#F35BC6', claro: '#FFCBEE', escuro: '#8E1A6C' },
    { nome: 'dourada', base: '#FFC93C', claro: '#FFF3B8', escuro: '#B86F00' },
    { nome: 'verde', base: '#4BE08A', claro: '#CFFFE0', escuro: '#11803F' },
    { nome: 'violeta', base: '#9B7BFF', claro: '#E6DDFF', escuro: '#3F25A8' },
    { nome: 'coral', base: '#FF7A59', claro: '#FFD8CB', escuro: '#A8331A' }
  ];
  const NOMES_COR = ['ciano', 'rosa', 'dourada', 'verde', 'violeta', 'coral'];

  function poligono(n, R, rot) { return Array.from({ length: n }, (_, i) => { const a = rot + (i / n) * TAU; return [Math.cos(a) * R, Math.sin(a) * R]; }); }
  function caminho(ctx, pts) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }
  function misturar(a, b, t) {
    const h = (s) => (s[0] === '#' ? [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) : s.match(/[\d.]+/g).slice(0, 3).map(Number));
    const x = h(a), y = h(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`;
  }
  /* Facetas: liga o contorno a um "tampo" menor e pinta cada faceta conforme a luz (vinda de cima à esquerda). */
  function lapidar(ctx, ext, int, j) {
    const luz = -2.3;
    for (let i = 0; i < ext.length; i++) {
      const a = ext[i], b = ext[(i + 1) % ext.length], c = int[(i + 1) % int.length], d = int[i];
      const ang = Math.atan2((a[1] + b[1]) / 2, (a[0] + b[0]) / 2), k = 0.5 + 0.5 * Math.cos(ang - luz);
      caminho(ctx, [a, b, c, d]);
      ctx.fillStyle = k > 0.5 ? misturar(j.base, j.claro, (k - 0.5) * 1.5) : misturar(j.escuro, j.base, k * 2);
      ctx.fill();
    }
    const g = ctx.createLinearGradient(-ext[0][0], -ext[0][0], ext[0][0], ext[0][0]);
    caminho(ctx, int); g.addColorStop(0, j.claro); g.addColorStop(1, j.base); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = Math.max(1, ext[0][0] * 0.02 + 0.6);
    for (let i = 0; i < ext.length; i++) { ctx.beginPath(); ctx.moveTo(...ext[i]); ctx.lineTo(...int[i]); ctx.stroke(); }
  }
  function brilho(ctx, R) {
    ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(-R * 0.32, -R * 0.38, R * 0.2, R * 0.09, -0.6, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.9; faisca(ctx, R * 0.36, -R * 0.42, R * 0.16); ctx.restore();
  }
  function faisca(ctx, x, y, r) {
    ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
  }

  /* Contorno de cada joia: pontas externas (ext) e "tampo" interno (int) para as facetas. */
  function contorno(k, R) {
    if (k === 0) { const ext = [[0, -R], [R * 0.58, -R * 0.42], [R * 0.84, 0], [R * 0.58, R * 0.45], [0, R], [-R * 0.58, R * 0.45], [-R * 0.84, 0], [-R * 0.58, -R * 0.42]]; return { ext, int: ext.map(([x, y]) => [x * 0.46, y * 0.46 - R * 0.05]) }; }
    if (k === 1) { const ext = poligono(6, R * 0.95, -Math.PI / 2); return { ext, int: poligono(6, R * 0.5, -Math.PI / 2).map(([x, y]) => [x, y - R * 0.04]) }; }
    if (k === 3) { const ext = poligono(3, R * 1.04, -Math.PI / 2).map(([x, y]) => [x, y + R * 0.14]); return { ext, int: ext.map(([x, y]) => [x * 0.42, (y - R * 0.14) * 0.42 + R * 0.1]) }; }
    if (k === 2) {     // gota (lapidação pera)
      const cy = R * 0.26, rr = R * 0.68, ext = [[0, -R]];
      for (let i = 0; i <= 10; i++) { const a = (-38 + i * 25.6) * Math.PI / 180; ext.push([Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
      return { ext, int: ext.map(([x, y]) => [x * 0.46, (y - R * 0.12) * 0.46 + R * 0.12]) };
    }
    if (k === 4) {     // redonda (lapidação brilhante)
      return { ext: poligono(12, R * 0.92, -Math.PI / 2), int: poligono(12, R * 0.48, -Math.PI / 2).map(([x, y]) => [x, y - R * 0.04]) };
    }
    if (k === 5) { const r = R * 0.86, c = R * 0.3; const ext = [[-r + c, -r], [r - c, -r], [r, -r + c], [r, r - c], [r - c, r], [-r + c, r], [-r, r - c], [-r, -r + c]]; return { ext, int: ext.map(([x, y]) => [x * 0.52, y * 0.52 - R * 0.04]) }; }
    return null;
  }
  function sombraChao(ctx, R) {
    const g = ctx.createRadialGradient(0, R * 0.98, 0, 0, R * 0.98, R * 0.8);
    g.addColorStop(0, 'rgba(0,0,20,0.45)'); g.addColorStop(1, 'rgba(0,0,20,0)');
    ctx.save(); ctx.scale(1, 0.25); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, R * 0.98 * 4 - R * 2.9, R * 0.8, 0, TAU); ctx.restore();
    ctx.save(); ctx.translate(0, R * 0.98); ctx.scale(1, 0.22); const g2 = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.8);
    g2.addColorStop(0, 'rgba(0,0,25,0.5)'); g2.addColorStop(1, 'rgba(0,0,25,0)'); ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(0, 0, R * 0.8, 0, TAU); ctx.fill(); ctx.restore();
  }
  function verniz(ctx, path, R, forca) {
    ctx.save(); ctx.clip(path);
    const g = ctx.createRadialGradient(-R * 0.38, -R * 0.5, 0, -R * 0.38, -R * 0.5, R * 1.05);
    g.addColorStop(0, `rgba(255,255,255,${forca})`); g.addColorStop(0.45, `rgba(255,255,255,${forca * 0.25})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4);
    const b = ctx.createLinearGradient(0, R * 0.3, 0, R * 1.1);   // luz rebatida embaixo
    b.addColorStop(0, 'rgba(255,255,255,0)'); b.addColorStop(1, 'rgba(255,255,255,0.22)');
    ctx.fillStyle = b; ctx.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4);
    ctx.restore();
  }
  function borda(ctx, path, R, j) {
    const g = ctx.createLinearGradient(-R, -R, R, R);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.45, misturar(j.claro, j.base, 0.4)); g.addColorStop(1, j.escuro);
    ctx.strokeStyle = g; ctx.lineWidth = Math.max(1.2, R * 0.065); ctx.lineJoin = 'round'; ctx.stroke(path);
  }
  function formaJoia(ctx, k, R) {
    const j = JOIAS[k], escuro2 = misturar(j.escuro, '#000000', 0.35);
    ctx.save();
    sombraChao(ctx, R);
    const ct = contorno(k, R);
    if (ct) {
      const path = new Path2D(); ct.ext.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y))); path.closePath();
      /* brilho em volta e espessura (a "lateral" da pedra) */
      ctx.save(); ctx.shadowColor = j.base; ctx.shadowBlur = R * 0.55; ctx.translate(0, R * 0.11); ctx.fillStyle = escuro2; ctx.fill(path); ctx.restore();
      ctx.save(); ctx.translate(0, R * 0.055); ctx.fillStyle = j.escuro; ctx.fill(path); ctx.restore();
      /* facetas com luz vindo de cima à esquerda; a faceta mais iluminada ganha um reflexo quase branco */
      const luz = -2.25;
      for (let i = 0; i < ct.ext.length; i++) {
        const a = ct.ext[i], b2 = ct.ext[(i + 1) % ct.ext.length], c = ct.int[(i + 1) % ct.int.length], d = ct.int[i];
        const ang = Math.atan2((a[1] + b2[1]) / 2, (a[0] + b2[0]) / 2), kk = Math.pow(0.5 + 0.5 * Math.cos(ang - luz), 1.4);
        caminho(ctx, [a, b2, c, d]);
        const g = ctx.createLinearGradient(a[0], a[1], (c[0] + d[0]) / 2, (c[1] + d[1]) / 2);
        const cor = kk > 0.6 ? misturar(j.claro, '#ffffff', (kk - 0.6) * 1.2) : kk > 0.35 ? misturar(j.base, j.claro, (kk - 0.35) * 2.5) : misturar(escuro2, j.base, kk / 0.35);
        g.addColorStop(0, cor); g.addColorStop(1, kk > 0.6 ? j.claro : kk > 0.35 ? j.base : j.escuro);
        ctx.fillStyle = g; ctx.fill();
      }
      /* tampo com refração: degradê, estrela interna e um segundo tampo girado */
      caminho(ctx, ct.int);
      const t = ctx.createRadialGradient(-R * 0.15, -R * 0.2, 0, 0, 0, R * 0.6);
      t.addColorStop(0, j.claro); t.addColorStop(0.55, j.base); t.addColorStop(1, misturar(j.base, j.escuro, 0.35)); ctx.fillStyle = t; ctx.fill();
      ctx.save(); caminho(ctx, ct.int); ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = Math.max(1, R * 0.025);
      ct.int.forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(0, -R * 0.03); ctx.lineTo(x * 1.1, y * 1.1); ctx.stroke(); });
      ctx.fillStyle = misturar(j.base, '#ffffff', 0.15); ctx.globalAlpha = 0.5;
      caminho(ctx, ct.int.map(([x, y]) => [x * 0.55 + y * 0.12, y * 0.55 - x * 0.12])); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = Math.max(1, R * 0.022);
      for (let i = 0; i < ct.ext.length; i++) { ctx.beginPath(); ctx.moveTo(...ct.ext[i]); ctx.lineTo(...ct.int[i]); ctx.stroke(); }
      caminho(ctx, ct.int); ctx.stroke();
      verniz(ctx, path, R, 0.32);
      borda(ctx, path, R, j);
    }
    brilho(ctx, R);
    ctx.restore();
  }

  /* Buraco negro (especial de 5 em linha): disco de luz girando em volta de um centro escuro. */
  function discoBuraco(ctx, R) {
    ctx.save();
    const g = ctx.createRadialGradient(0, 0, R * 0.3, 0, 0, R);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.2, 'rgba(255,214,140,0.95)'); g.addColorStop(0.45, 'rgba(255,110,180,0.85)');
    g.addColorStop(0.75, 'rgba(140,90,255,0.45)'); g.addColorStop(1, 'rgba(80,60,200,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';      // braços em espiral recortados no disco
    for (let i = 0; i < 3; i++) {
      ctx.rotate(TAU / 3); ctx.beginPath();
      for (let k = 0; k <= 30; k++) { const q = k / 30, a = q * 2.6, r = R * (0.35 + q * 0.7); const x = Math.cos(a) * r, y = Math.sin(a) * r; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.lineWidth = R * 0.12; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.stroke();
    }
    ctx.restore();
  }
  function formaPrisma(ctx, R, t) {
    ctx.save();
    const halo = ctx.createRadialGradient(0, 0, R * 0.3, 0, 0, R * 1.15);
    halo.addColorStop(0, 'rgba(170,110,255,0.45)'); halo.addColorStop(1, 'rgba(170,110,255,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, R * 1.15, 0, TAU); ctx.fill();
    const s = sprite('disco', Math.round(R * 2.5), (c, r) => discoBuraco(c, r));
    ctx.save(); ctx.scale(1, 0.62); ctx.rotate((t || 0) * 1.6); ctx.drawImage(s, -s.width / 2, -s.height / 2); ctx.restore();
    const brilhoA = ctx.createRadialGradient(0, 0, R * 0.3, 0, 0, R * 0.62);
    brilhoA.addColorStop(0, 'rgba(255,200,255,0.9)'); brilhoA.addColorStop(1, 'rgba(255,200,255,0)');
    ctx.fillStyle = brilhoA; ctx.beginPath(); ctx.arc(0, 0, R * 0.62, 0, TAU); ctx.fill();
    const nucleo = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.4);
    nucleo.addColorStop(0, '#000000'); nucleo.addColorStop(0.85, '#05010d'); nucleo.addColorStop(1, '#2a0d3a');
    ctx.fillStyle = nucleo; ctx.beginPath(); ctx.arc(0, 0, R * 0.36, 0, TAU); ctx.fill();
    ctx.strokeStyle = `rgba(255,190,120,${0.55 + 0.3 * Math.sin((t || 0) * 5)})`; ctx.lineWidth = Math.max(1, R * 0.035);
    ctx.beginPath(); ctx.arc(0, 0, R * 0.39, 0, TAU); ctx.stroke();
    ctx.save(); ctx.scale(1, 0.62); ctx.rotate((t || 0) * 1.6 + 1.3); ctx.globalAlpha = 0.55;   // a metade da frente do disco passa por cima do centro
    ctx.beginPath(); ctx.rect(-R, 0, 2 * R, R); ctx.clip(); ctx.drawImage(s, -s.width / 2, -s.height / 2); ctx.restore();
    ctx.restore();
  }

  function formaEstrelaCadente(ctx, R) {
    ctx.save();
    const rastro = ctx.createLinearGradient(0, -R * 1.1, 0, 0);
    rastro.addColorStop(0, 'rgba(160,220,255,0)'); rastro.addColorStop(1, 'rgba(160,220,255,0.55)');
    ctx.fillStyle = rastro; ctx.beginPath(); ctx.moveTo(-R * 0.35, -R * 0.1); ctx.lineTo(0, -R * 1.15); ctx.lineTo(R * 0.35, -R * 0.1); ctx.fill();
    ctx.shadowColor = '#bfe8ff'; ctx.shadowBlur = R * 0.7;
    const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * TAU, r = i % 2 ? R * 0.42 : R * 0.95; pts.push([Math.cos(a) * r, Math.sin(a) * r + R * 0.08]); }
    caminho(ctx, pts);
    const g = ctx.createRadialGradient(-R * 0.2, -R * 0.1, R * 0.05, 0, R * 0.1, R);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#fff6c9'); g.addColorStop(1, '#ffcf4a');
    ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#e0a21a'; ctx.lineWidth = R * 0.05; ctx.stroke();
    ctx.fillStyle = '#7a4a00';
    ctx.beginPath(); ctx.arc(-R * 0.17, R * 0.08, R * 0.07, 0, TAU); ctx.arc(R * 0.17, R * 0.08, R * 0.07, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = R * 0.05; ctx.beginPath(); ctx.arc(0, R * 0.2, R * 0.12, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.restore();
  }

  /* Bichinho espacial (objetivo de levar até o rodapé). Três jeitos, pela peça. */
  const BICHOS = [['#9ff5d0', '#3cc98f', '#1d7a58'], ['#d7c2ff', '#9a72ff', '#5a33b8'], ['#ffd0b5', '#ff8f6b', '#b8482a']];
  function formaBicho(ctx, R, k) {
    const [claro, base, escuro] = BICHOS[k % 3];
    ctx.save();
    ctx.fillStyle = 'rgba(10,5,40,0.35)'; ctx.beginPath(); ctx.ellipse(0, R * 0.82, R * 0.62, R * 0.14, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = escuro; ctx.lineWidth = R * 0.07; ctx.lineCap = 'round';      // anteninhas
    ctx.beginPath(); ctx.moveTo(-R * 0.28, -R * 0.5); ctx.quadraticCurveTo(-R * 0.45, -R * 0.85, -R * 0.36, -R * 0.98);
    ctx.moveTo(R * 0.28, -R * 0.5); ctx.quadraticCurveTo(R * 0.45, -R * 0.85, R * 0.36, -R * 0.98); ctx.stroke();
    ctx.shadowColor = '#fff6a8'; ctx.shadowBlur = R * 0.3; ctx.fillStyle = '#fff6a8';
    ctx.beginPath(); ctx.arc(-R * 0.36, -R * 0.98, R * 0.11, 0, TAU); ctx.arc(R * 0.36, -R * 0.98, R * 0.11, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = base;                                                               // pezinhos
    ctx.beginPath(); ctx.ellipse(-R * 0.34, R * 0.72, R * 0.2, R * 0.12, 0, 0, TAU); ctx.ellipse(R * 0.34, R * 0.72, R * 0.2, R * 0.12, 0, 0, TAU); ctx.fill();
    const g = ctx.createRadialGradient(-R * 0.25, -R * 0.35, R * 0.1, 0, 0, R * 0.85);  // corpo
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, claro); g.addColorStop(1, base);
    ctx.fillStyle = g; ctx.shadowColor = base; ctx.shadowBlur = R * 0.35;
    ctx.beginPath(); ctx.ellipse(0, R * 0.08, R * 0.74, R * 0.68, 0, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = escuro; ctx.lineWidth = R * 0.045; ctx.stroke();
    for (const lado of [-1, 1]) {                                                       // olhos grandes
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(lado * R * 0.25, -R * 0.02, R * 0.2, R * 0.24, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#1b1240'; ctx.beginPath(); ctx.ellipse(lado * R * 0.23, R * 0.03, R * 0.13, R * 0.16, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(lado * R * 0.19 - R * 0.03, -R * 0.04, R * 0.05, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,120,160,0.45)';
    ctx.beginPath(); ctx.ellipse(-R * 0.48, R * 0.25, R * 0.1, R * 0.06, 0, 0, TAU); ctx.ellipse(R * 0.48, R * 0.25, R * 0.1, R * 0.06, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1b1240'; ctx.lineWidth = R * 0.05; ctx.beginPath(); ctx.arc(0, R * 0.3, R * 0.12, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(-R * 0.3, -R * 0.42, R * 0.18, R * 0.08, -0.5, 0, TAU); ctx.fill();
    ctx.restore();
  }
  /* Baú de tesouro (fica escondido sob nuvem ou cristal até a casa ficar limpa). */
  function formaTesouro(ctx, R) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,200,80,0.8)'; ctx.shadowBlur = R * 0.35;
    const w = R * 0.9, h = R * 0.62, y0 = -R * 0.05;
    const caixa = (x, y, ww, hh, r) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, ww, hh, r) : ctx.rect(x, y, ww, hh); };
    caixa(-w, y0, w * 2, h, R * 0.12); let g = ctx.createLinearGradient(0, y0, 0, y0 + h);
    g.addColorStop(0, '#b06a2c'); g.addColorStop(1, '#6e3a14'); ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.moveTo(-w, y0); ctx.quadraticCurveTo(-w, -R * 0.62, 0, -R * 0.64); ctx.quadraticCurveTo(w, -R * 0.62, w, y0); ctx.closePath();
    g = ctx.createLinearGradient(0, -R * 0.64, 0, y0); g.addColorStop(0, '#d08a42'); g.addColorStop(1, '#8a4a1c'); ctx.fillStyle = g; ctx.fill();
    ctx.fillStyle = '#ffd35a';
    for (const x of [-w * 0.62, w * 0.5]) { ctx.fillRect(x, -R * 0.6, R * 0.13, h + R * 0.55); }
    ctx.fillRect(-w, y0 - R * 0.04, w * 2, R * 0.09);
    ctx.strokeStyle = '#5a2c0c'; ctx.lineWidth = R * 0.05; caixa(-w, y0, w * 2, h, R * 0.12); ctx.stroke();
    ctx.shadowColor = '#7fe8ff'; ctx.shadowBlur = R * 0.3;
    caminho(ctx, [[0, y0 - R * 0.14], [R * 0.13, y0 + R * 0.04], [0, y0 + R * 0.24], [-R * 0.13, y0 + R * 0.04]]);
    ctx.fillStyle = '#9ff0ff'; ctx.fill();
    ctx.restore();
  }

  /* ---------- cache de sprites ---------- */
  const cache = new Map();
  function sprite(chaveS, tam, desenhar) {
    const k = chaveS + '@' + tam; let c = cache.get(k);
    if (!c) {
      c = document.createElement('canvas'); const L = Math.ceil(tam * 1.6); c.width = c.height = L;
      const ctx = c.getContext('2d'); ctx.translate(L / 2, L / 2); desenhar(ctx, tam / 2);
      cache.set(k, c);
    }
    return c;
  }
  /* Quadros do reflexo: uma faixa de luz diagonal que atravessa a joia (só sobre a pedra). */
  function spriteReflexo(k, tam, f, N) {
    const chaveR = 'r' + k + '_' + f + '@' + tam; let c = cache.get(chaveR);
    if (!c) {
      const base = sprite('j' + k, tam, (cc, R) => formaJoia(cc, k, R * 0.92));
      c = document.createElement('canvas'); c.width = base.width; c.height = base.height;
      const x = c.getContext('2d'); x.drawImage(base, 0, 0);
      const L = c.width, p = -0.6 + (f / (N - 1)) * 2.2;
      x.globalCompositeOperation = 'source-atop';
      const g = x.createLinearGradient(L * (p - 0.25), L * (p - 0.25) + L * 0.3, L * (p + 0.25), L * (p + 0.25) + L * 0.3);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.45, 'rgba(255,255,255,0.15)'); g.addColorStop(0.5, 'rgba(255,255,255,0.75)'); g.addColorStop(0.55, 'rgba(255,255,255,0.15)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, L, L);
      cache.set(chaveR, c);
    }
    return c;
  }
  function desenharPeca(ctx, pc, x, y, tam, t, escala, alfa) {
    if (escala <= 0 || alfa <= 0) return;
    ctx.save(); ctx.globalAlpha = alfa; ctx.translate(x, y); ctx.scale(escala, escala);
    if (pc.tipo === 'estrela') {
      const k = (pc.id || 0) % 3, s = sprite('bicho' + k, tam, (c, R) => formaBicho(c, R * 0.86, k));
      ctx.translate(0, -Math.abs(Math.sin(t * 3.2)) * tam * 0.06); ctx.rotate(Math.sin(t * 3.2) * 0.06);   // pulinhos
      ctx.drawImage(s, -s.width / 2, -s.height / 2);
    } else if (pc.esp === 'prisma') {
      formaPrisma(ctx, tam / 2 * 0.98, t);
    } else {
      /* movimento: a joia flutua e balança de leve; de tempos em tempos um reflexo passa por ela */
      const fase = (t * 0.22) % 1, N = 10;
      ctx.translate(0, Math.sin(t * 2.1) * tam * 0.014); ctx.rotate(Math.sin(t * 1.3) * 0.035);
      const s = fase < 0.2 ? spriteReflexo(pc.cor, tam, Math.floor((fase / 0.2) * N), N) : sprite('j' + pc.cor, tam, (c, R) => formaJoia(c, pc.cor, R * 0.92));
      ctx.drawImage(s, -s.width / 2, -s.height / 2);
      if (pc.esp) enfeiteEspecial(ctx, pc.esp, tam / 2, t, JOIAS[pc.cor] || JOIAS[0]);
    }
    ctx.restore();
  }
  function enfeiteEspecial(ctx, esp, R, t, j) {
    ctx.save();
    if (esp === 'lh' || esp === 'lv') {
      if (esp === 'lv') ctx.rotate(Math.PI / 2);
      const pul = 0.75 + 0.25 * Math.sin(t * 6);
      ctx.strokeStyle = `rgba(255,255,255,${0.9 * pul})`; ctx.lineCap = 'round';
      [-0.22, 0, 0.22].forEach((dy, i) => { ctx.lineWidth = R * (i === 1 ? 0.11 : 0.06); ctx.beginPath(); ctx.moveTo(-R * 0.78, dy * R); ctx.lineTo(R * 0.78, dy * R); ctx.stroke(); });
      ctx.fillStyle = '#fff';
      [-1, 1].forEach((s) => { ctx.beginPath(); ctx.moveTo(s * R * 0.98, 0); ctx.lineTo(s * R * 0.72, -R * 0.2); ctx.lineTo(s * R * 0.72, R * 0.2); ctx.fill(); });
    } else if (esp === 'bomba') {
      const pul = 1 + 0.08 * Math.sin(t * 5);
      aura(ctx, 'rgba(255,255,255,0.8)', R * 0.9);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = R * 0.08;
      ctx.beginPath(); ctx.arc(0, 0, R * 0.98 * pul, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 6; i++) { const a = t * 1.5 + (i / 6) * TAU; faisca(ctx, Math.cos(a) * R * 0.98 * pul, Math.sin(a) * R * 0.98 * pul, R * 0.13); }
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.5); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 0.5, 0, TAU); ctx.fill();
    } else if (esp === 'cometa') {
      const a = t * 3, x = Math.cos(a) * R * 0.85, y = Math.sin(a) * R * 0.85;
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = R * 0.1; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, R * 0.85, a - 1.4, a); ctx.stroke();
      ctx.save(); ctx.translate(x, y); aura(ctx, 'rgba(255,255,255,0.9)', R * 0.4); ctx.restore();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, R * 0.15, 0, TAU); ctx.fill();
      faisca(ctx, 0, 0, R * 0.32);
    }
    ctx.restore();
  }

  /* ---------- obstáculos ---------- */
  function nuvem(ctx, x, y, L, camadas, t) {
    if (!camadas) return;
    ctx.save(); ctx.translate(x, y);
    const dupla = camadas > 1, s = L / 2;
    /* fundo da casa tingido, para a nuvem aparecer em volta da joia */
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-s * 0.94, -s * 0.94, s * 1.88, s * 1.88, s * 0.32) : ctx.rect(-s * 0.94, -s * 0.94, s * 1.88, s * 1.88);
    const g = ctx.createLinearGradient(0, -s, 0, s);
    g.addColorStop(0, dupla ? 'rgba(255,190,235,0.62)' : 'rgba(225,218,255,0.42)'); g.addColorStop(1, dupla ? 'rgba(230,120,200,0.55)' : 'rgba(170,160,240,0.36)');
    ctx.fillStyle = g; ctx.fill();
    ctx.fillStyle = dupla ? 'rgba(255,220,245,0.85)' : 'rgba(240,236,255,0.7)';
    const d = Math.sin(t * 0.8 + x * 0.05) * L * 0.015;
    ctx.beginPath();
    [[-0.62, 0.62, 0.36], [-0.2, 0.72, 0.4], [0.25, 0.66, 0.38], [0.66, 0.6, 0.34], [-0.7, -0.62, 0.22], [0.68, -0.66, 0.2]]
      .forEach(([cx, cy, r]) => { ctx.moveTo(cx * s + r * s + d, cy * s); ctx.arc(cx * s + d, cy * s, r * s, 0, TAU); });
    ctx.save(); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-s * 0.94, -s * 0.94, s * 1.88, s * 1.88, s * 0.32) : ctx.rect(-s * 0.94, -s * 0.94, s * 1.88, s * 1.88); ctx.clip();
    ctx.beginPath();
    [[-0.62, 0.62, 0.36], [-0.2, 0.72, 0.4], [0.25, 0.66, 0.38], [0.66, 0.6, 0.34], [-0.7, -0.62, 0.22], [0.68, -0.66, 0.2]]
      .forEach(([cx, cy, r]) => { ctx.moveTo(cx * s + r * s + d, cy * s); ctx.arc(cx * s + d, cy * s, r * s, 0, TAU); });
    ctx.fill(); ctx.restore();
    ctx.strokeStyle = dupla ? 'rgba(255,240,250,0.9)' : 'rgba(255,255,255,0.55)'; ctx.lineWidth = Math.max(1, L * (dupla ? 0.035 : 0.022));
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-s * 0.94, -s * 0.94, s * 1.88, s * 1.88, s * 0.32) : ctx.rect(-s * 0.94, -s * 0.94, s * 1.88, s * 1.88); ctx.stroke();
    ctx.restore();
  }
  function gelo(ctx, x, y, L, camadas) {
    if (!camadas) return;
    ctx.save(); ctx.translate(x - L / 2, y - L / 2);
    const r = L * 0.18, m = L * 0.05;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(m, m, L - 2 * m, L - 2 * m, r) : ctx.rect(m, m, L - 2 * m, L - 2 * m);
    const g = ctx.createLinearGradient(0, 0, L, L);
    g.addColorStop(0, `rgba(230,250,255,${camadas > 1 ? 0.72 : 0.5})`); g.addColorStop(1, `rgba(140,205,255,${camadas > 1 ? 0.62 : 0.38})`);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(1.5, L * 0.04); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = Math.max(1, L * 0.02);
    ctx.beginPath(); ctx.moveTo(L * 0.2, L * 0.25); ctx.lineTo(L * 0.42, L * 0.45); ctx.lineTo(L * 0.38, L * 0.7);
    ctx.moveTo(L * 0.42, L * 0.45); ctx.lineTo(L * 0.7, L * 0.5); if (camadas > 1) { ctx.moveTo(L * 0.6, L * 0.2); ctx.lineTo(L * 0.7, L * 0.5); ctx.lineTo(L * 0.82, L * 0.78); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; faisca(ctx, L * 0.78, L * 0.22, L * 0.07);
    ctx.restore();
  }
  const ROCHA = [null, ['#8d86b8', '#c9c2f0'], ['#655d99', '#a99ff0'], ['#3f3873', '#8a7cf0']];
  function bloco(ctx, x, y, L, camadas) {
    if (!camadas) return;
    const [base, cristal] = ROCHA[Math.min(3, camadas)];
    ctx.save(); ctx.translate(x, y);
    const s = L * 0.46;
    caminho(ctx, [[-s, -s * 0.6], [-s * 0.5, -s], [s * 0.6, -s * 0.92], [s, -s * 0.35], [s * 0.92, s * 0.7], [s * 0.3, s], [-s * 0.75, s * 0.9], [-s, s * 0.2]]);
    const g = ctx.createLinearGradient(-s, -s, s, s); g.addColorStop(0, misturar(base, '#ffffff', 0.25)); g.addColorStop(1, base);
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(20,10,50,0.6)'; ctx.lineWidth = Math.max(1, L * 0.03); ctx.stroke();
    const cr = [[-0.35, 0.1, 0.5], [0.15, -0.05, 0.62], [0.45, 0.25, 0.42]].slice(0, camadas);
    ctx.shadowColor = cristal; ctx.shadowBlur = L * 0.12;
    for (const [cx, cy, h] of cr) {
      const pts = [[cx * s, cy * s + h * s * 0.5], [cx * s - s * 0.16, cy * s], [cx * s, cy * s - h * s], [cx * s + s * 0.16, cy * s]];
      caminho(ctx, pts); const gg = ctx.createLinearGradient(cx * s - s * 0.2, 0, cx * s + s * 0.2, 0);
      gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.5, cristal); gg.addColorStop(1, misturar(cristal, '#000000', 0.3));
      ctx.fillStyle = gg; ctx.fill();
    }
    ctx.restore();
  }

  /* Obstáculos e brilhos em cache (o desfoque de sombra é caro para refazer a cada quadro). */
  function obstaculo(ctx, tipo, x, y, L, camadas, dpr) {
    if (!camadas) return;
    const tam = Math.round(L * (dpr || 1)), s = sprite(tipo + camadas, tam, (c, R) => {
      const f = { nuvem, gelo, bloco, tesouro: (cc, x, y, LL) => { cc.translate(LL * 0.3, LL * 0.3); formaTesouro(cc, LL * 0.2); } }[tipo]; f(c, 0, 0, R * 2, camadas, 0);
    });
    ctx.drawImage(s, x - s.width / (2 * (dpr || 1)), y - s.height / (2 * (dpr || 1)), s.width / (dpr || 1), s.height / (dpr || 1));
  }
  const auras = new Map();
  function aura(ctx, cor, R) {
    const k = cor + Math.round(R); let c = auras.get(k);
    if (!c) {
      c = document.createElement('canvas'); c.width = c.height = Math.ceil(R * 2.4); const x = c.getContext('2d'), m = c.width / 2;
      const g = x.createRadialGradient(m, m, 0, m, m, m); g.addColorStop(0, cor); g.addColorStop(0.35, cor.replace(/[\d.]+\)$/, '0.35)')); g.addColorStop(1, cor.replace(/[\d.]+\)$/, '0)'));
      x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); auras.set(k, c);
    }
    ctx.drawImage(c, -c.width / 2, -c.height / 2);
  }

  /* Ícone pequeno (para HUD e janelas) como imagem PNG em data URL. */
  function icone(tipo, cor, tam) {
    tam = tam || 64;
    const c = document.createElement('canvas'); c.width = c.height = tam; const ctx = c.getContext('2d'); ctx.translate(tam / 2, tam / 2);
    if (tipo === 'cor') formaJoia(ctx, cor, tam * 0.36);
    else if (tipo === 'estrela') formaBicho(ctx, tam * 0.36, 1);
    else if (tipo === 'tesouro') formaTesouro(ctx, tam * 0.4);
    else if (tipo === 'nuvem') {
      ctx.fillStyle = '#e4dcff'; ctx.shadowColor = '#bfb3ff'; ctx.shadowBlur = tam * 0.12; ctx.beginPath();
      [[-0.22, 0.08, 0.17], [0.02, -0.08, 0.22], [0.22, 0.06, 0.18], [0, 0.14, 0.16]].forEach(([x, y, r]) => { ctx.moveTo(x * tam + r * tam, y * tam); ctx.arc(x * tam, y * tam, r * tam, 0, TAU); });
      ctx.fill();
    }
    else if (tipo === 'gelo') { formaJoia(ctx, 0, tam * 0.3); gelo(ctx, 0, 0, tam * 0.9, 1); }
    else if (tipo === 'bloco') bloco(ctx, 0, 0, tam * 0.95, 2);
    else if (tipo === 'pontos') { ctx.fillStyle = '#ffd96b'; ctx.shadowColor = '#ffd96b'; ctx.shadowBlur = tam * 0.2; faisca(ctx, 0, 0, tam * 0.38); }
    else if (tipo === 'prisma') formaPrisma(ctx, tam * 0.36, 0.6);
    else if (tipo === 'especial') { const sp = sprite('j1', tam * 0.8, (cc, R) => formaJoia(cc, 1, R * 0.92)); ctx.drawImage(sp, -sp.width / 2, -sp.height / 2); enfeiteEspecial(ctx, 'bomba', tam * 0.4, 0.4, JOIAS[1]); }
    else if (tipo === 'lh' || tipo === 'lv' || tipo === 'bomba' || tipo === 'cometa') {
      const s = sprite('j' + (cor || 0), tam * 0.8, (cc, R) => formaJoia(cc, cor || 0, R * 0.86)); ctx.drawImage(s, -s.width / 2, -s.height / 2);
      enfeiteEspecial(ctx, tipo, tam * 0.4, 0.4, JOIAS[cor || 0]);
    }
    return c.toDataURL();
  }

  CC.arte = { JOIAS, NOMES_COR, desenharPeca, nuvem, gelo, bloco, obstaculo, formaTesouro, formaBicho, aura, faisca, icone, formaJoia, formaPrisma, limparCache: () => cache.clear() };
})(globalThis.CC = globalThis.CC || {});
