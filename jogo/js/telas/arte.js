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
    ctx.save(); ctx.fillStyle = '#fff';
    ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.ellipse(-R * 0.34, -R * 0.4, R * 0.17, R * 0.07, -0.65, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.ellipse(-R * 0.13, -R * 0.55, R * 0.06, R * 0.03, -0.65, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1; ctx.shadowColor = '#ffffff'; ctx.shadowBlur = R * 0.25; faisca(ctx, R * 0.38, -R * 0.44, R * 0.17); ctx.restore();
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
  /* Joia lapidada: coroa com dois anéis de facetas em alto contraste (claro/escuro alternado, como pedra de verdade),
     mesa com reflexo do "horizonte", aro brilhante, contorno escuro e pontos de luz duros. */
  function formaJoia(ctx, k, R) {
    const j = JOIAS[k], fundo = misturar(j.escuro, '#000000', 0.55), escuro2 = misturar(j.escuro, '#000000', 0.25);
    ctx.save();
    sombraChao(ctx, R);
    const ct = contorno(k, R);
    if (ct) {
      const ext = ct.ext, n = ext.length, mesa = ct.int;
      const cx = mesa.reduce((s, p) => s + p[0], 0) / n, cy = mesa.reduce((s, p) => s + p[1], 0) / n;
      const meio = ext.map(([x, y], i) => [x * 0.5 + (mesa[i][0]) * 0.5 + (x - cx) * 0.06, y * 0.5 + mesa[i][1] * 0.5 + (y - cy) * 0.06]);
      const path = new Path2D(); ext.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y))); path.closePath();
      /* brilho colorido em volta e espessura */
      ctx.save(); ctx.shadowColor = j.base; ctx.shadowBlur = R * 0.6; ctx.translate(0, R * 0.12); ctx.fillStyle = fundo; ctx.fill(path); ctx.restore();
      ctx.save(); ctx.translate(0, R * 0.06); ctx.fillStyle = escuro2; ctx.fill(path); ctx.restore();
      ctx.fillStyle = fundo; ctx.fill(path);
      const luz = -2.2, tom = (ang, alt) => {   // 0 = escuro, 1 = claro, com alternância para dar o brilho de facetas
        const v = 0.5 + 0.5 * Math.cos(ang - luz);
        return alt ? v * 0.42 : 0.22 + v * 0.78;
      };
      const pinta = (pts, v) => {
        caminho(ctx, pts);
        const cor = v > 0.86 ? misturar(j.claro, '#ffffff', (v - 0.86) * 4) : v > 0.58 ? misturar(j.base, j.claro, (v - 0.58) / 0.28) : v > 0.3 ? misturar(j.escuro, j.base, (v - 0.3) / 0.28) : misturar(fundo, j.escuro, v / 0.3);
        const ox = pts.reduce((s, p) => s + p[0], 0) / pts.length, oy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
        const g = ctx.createLinearGradient(pts[0][0], pts[0][1], ox, oy);
        g.addColorStop(0, cor); g.addColorStop(1, misturar(cor, v > 0.5 ? '#ffffff' : '#000000', 0.18));
        ctx.fillStyle = g; ctx.fill();
      };
      /* anel externo: cada lado vira duas facetas (pipa), alternando luz e sombra */
      for (let i = 0; i < n; i++) {
        const a = ext[i], b2 = ext[(i + 1) % n], ma = meio[i], mb = meio[(i + 1) % n];
        const m = [(a[0] + b2[0]) / 2, (a[1] + b2[1]) / 2], ang = Math.atan2(m[1], m[0]);
        pinta([a, m, ma], tom(ang - 0.15, i % 2 === 0));
        pinta([m, b2, mb], tom(ang + 0.15, i % 2 === 1));
        pinta([m, mb, ma], tom(ang, false) * 0.85);
      }
      /* anel interno (estrelas da coroa) */
      for (let i = 0; i < n; i++) {
        const ma = meio[i], mb = meio[(i + 1) % n], ta = mesa[i], tb = mesa[(i + 1) % n];
        const ang = Math.atan2((ma[1] + mb[1]) / 2, (ma[0] + mb[0]) / 2);
        pinta([ma, mb, tb, ta], tom(ang + Math.PI * 0.85, i % 2 === 0) * 0.9 + 0.08);
      }
      /* mesa: degradê de cima para baixo com a faixa escura do "horizonte" refletido */
      caminho(ctx, mesa);
      const top = Math.min(...mesa.map((p) => p[1])), bot = Math.max(...mesa.map((p) => p[1]));
      const t = ctx.createLinearGradient(0, top, 0, bot);
      t.addColorStop(0, j.claro); t.addColorStop(0.38, j.base); t.addColorStop(0.5, escuro2); t.addColorStop(0.62, j.escuro); t.addColorStop(1, j.base);
      ctx.fillStyle = t; ctx.fill();
      ctx.save(); caminho(ctx, mesa); ctx.clip();
      ctx.globalAlpha = 0.22; ctx.fillStyle = '#ffffff';
      caminho(ctx, mesa.map(([x, y]) => [cx + (x - cx) * 0.5 - (y - cy) * 0.2, cy + (y - cy) * 0.5 + (x - cx) * 0.2])); ctx.fill();
      ctx.restore();
      /* arestas finas */
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = Math.max(0.8, R * 0.018);
      ctx.beginPath(); for (let i = 0; i < n; i++) { ctx.moveTo(...ext[i]); ctx.lineTo(...meio[i]); ctx.lineTo(...mesa[i]); } ctx.stroke();
      caminho(ctx, meio); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; caminho(ctx, mesa); ctx.stroke();
      verniz(ctx, path, R, 0.16);
      /* contorno escuro fino + aro claro */
      ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(10,5,40,0.55)'; ctx.lineWidth = Math.max(1, R * 0.05); ctx.stroke(path);
      borda(ctx, path, R * 0.985, j);
      /* fogo: pontinhos coloridos refletidos dentro da pedra */
      ctx.save(); ctx.clip(path); ctx.globalCompositeOperation = 'lighter';
      [['rgba(255,120,200,0.5)', 0.35, 0.3], ['rgba(120,220,255,0.5)', -0.3, 0.35], ['rgba(255,240,140,0.45)', 0.1, 0.5]].forEach(([c, x, y]) => {
        const g = ctx.createRadialGradient(x * R, y * R, 0, x * R, y * R, R * 0.18); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(x * R - R * 0.2, y * R - R * 0.2, R * 0.4, R * 0.4);
      });
      ctx.restore();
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

  /* Nave do mapa (o avatar do jogador): foguetinho com janela, asas e listras. */
  function formaNave(ctx, R) {
    ctx.save(); ctx.rotate(0.35);
    const asa = (s) => { ctx.beginPath(); ctx.moveTo(s * R * 0.28, R * 0.1); ctx.quadraticCurveTo(s * R * 0.78, R * 0.35, s * R * 0.62, R * 0.78); ctx.lineTo(s * R * 0.3, R * 0.55); ctx.closePath(); };
    for (const s of [-1, 1]) { asa(s); const g = ctx.createLinearGradient(0, 0, s * R * 0.7, R * 0.8); g.addColorStop(0, '#ff6f91'); g.addColorStop(1, '#c2185b'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#5a1030'; ctx.lineWidth = R * 0.04; ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, -R); ctx.bezierCurveTo(R * 0.5, -R * 0.6, R * 0.42, R * 0.4, R * 0.3, R * 0.66); ctx.lineTo(-R * 0.3, R * 0.66); ctx.bezierCurveTo(-R * 0.42, R * 0.4, -R * 0.5, -R * 0.6, 0, -R); ctx.closePath();
    const corpo = ctx.createLinearGradient(-R * 0.45, 0, R * 0.45, 0); corpo.addColorStop(0, '#9aa3c7'); corpo.addColorStop(0.35, '#ffffff'); corpo.addColorStop(1, '#7a83ad');
    ctx.fillStyle = corpo; ctx.fill(); ctx.strokeStyle = '#2d2a58'; ctx.lineWidth = R * 0.045; ctx.stroke();
    ctx.save(); ctx.clip(); ctx.fillStyle = '#ff6f91'; ctx.fillRect(-R, -R * 0.12, R * 2, R * 0.12); ctx.fillRect(-R, R * 0.42, R * 2, R * 0.1);
    ctx.fillStyle = '#ffcf4a'; ctx.beginPath(); ctx.moveTo(-R, -R * 0.55); ctx.lineTo(R, -R * 0.55); ctx.lineTo(R, -R); ctx.lineTo(-R, -R); ctx.fill(); ctx.restore();
    const vidro = ctx.createRadialGradient(-R * 0.06, -R * 0.38, 0, 0, -R * 0.3, R * 0.2); vidro.addColorStop(0, '#d8fbff'); vidro.addColorStop(0.5, '#4fd3f0'); vidro.addColorStop(1, '#1478a8');
    ctx.fillStyle = vidro; ctx.beginPath(); ctx.arc(0, -R * 0.3, R * 0.19, 0, TAU); ctx.fill(); ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = R * 0.06; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(-R * 0.07, -R * 0.37, R * 0.07, R * 0.035, -0.6, 0, TAU); ctx.fill();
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
    } else if (pc.esp) {
      desenharEspecial(ctx, pc.esp, tam / 2 * 0.95, t, JOIAS[pc.cor] || JOIAS[0]);
    } else {
      /* movimento: a joia flutua e balança de leve; de tempos em tempos um reflexo passa por ela */
      const fase = (t * 0.22) % 1, N = 10;
      ctx.translate(0, Math.sin(t * 2.1) * tam * 0.014); ctx.rotate(Math.sin(t * 1.3) * 0.035);
      const s = fase < 0.2 ? spriteReflexo(pc.cor, tam, Math.floor((fase / 0.2) * N), N) : sprite('j' + pc.cor, tam, (c, R) => formaJoia(c, pc.cor, R * 0.92));
      ctx.drawImage(s, -s.width / 2, -s.height / 2);
    }
    ctx.restore();
  }
  /* ---------- especiais temáticos ---------- */
  function estrela5(ctx, R, ri) { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * (ri || 0.46) : R; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; }
  /* Corpo da estrela cadente (cor da joia), lapidado em 10 facetas. */
  function corpoEstrela(ctx, R, j) {
    const p = estrela5(ctx, R, 0.48), luz = -2.2;
    ctx.save(); ctx.shadowColor = j.base; ctx.shadowBlur = R * 0.6; caminho(ctx, p); ctx.fillStyle = j.escuro; ctx.fill(); ctx.restore();
    for (let i = 0; i < 10; i++) {
      const a = p[i], b = p[(i + 1) % 10], ang = Math.atan2((a[1] + b[1]) / 2, (a[0] + b[0]) / 2), v = 0.5 + 0.5 * Math.cos(ang - luz);
      caminho(ctx, [[0, 0], a, b]);
      ctx.fillStyle = i % 2 ? misturar(j.escuro, j.base, v) : misturar(j.base, '#ffffff', v * 0.75); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(1, R * 0.05); ctx.lineJoin = 'round'; caminho(ctx, p); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.ellipse(-R * 0.12, -R * 0.3, R * 0.12, R * 0.05, -0.6, 0, TAU); ctx.fill();
  }
  /* Estrela cadente (4 em linha): estrela com duas caudas mostrando a direção do corte. */
  function formaEstrelaCadente(ctx, R, j, dir, t) {
    ctx.save();
    ctx.save(); if (dir === 'v') ctx.rotate(Math.PI / 2);
    for (const s of [-1, 1]) {   // caudas para os dois lados: mostram a direção do corte
      const g = ctx.createLinearGradient(0, 0, s * R * 1.12, 0);
      g.addColorStop(0, j.claro); g.addColorStop(0.45, j.base); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.shadowColor = j.base; ctx.shadowBlur = R * 0.3;
      ctx.beginPath(); ctx.moveTo(0, -R * 0.4); ctx.quadraticCurveTo(s * R * 0.55, -R * 0.2, s * R * 1.12, 0); ctx.quadraticCurveTo(s * R * 0.55, R * 0.2, 0, R * 0.4); ctx.fill();
      ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(1, R * 0.07); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s * R * 0.3, 0); ctx.lineTo(s * R * 1.0, 0); ctx.stroke();
      ctx.fillStyle = '#fff';
      for (let k = 0; k < 3; k++) { const q = ((t || 0) * 1.4 + k / 3) % 1; ctx.globalAlpha = 1 - q; faisca(ctx, s * R * (0.35 + q * 0.75), (k - 1) * R * 0.13, R * 0.1 * (1 - q * 0.4)); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    ctx.rotate(Math.sin((t || 0) * 2) * 0.12);
    const sp = sprite('ec' + JOIAS.indexOf(j), Math.round(R * 2), (c, r) => corpoEstrela(c, r * 0.74, j)); ctx.drawImage(sp, -sp.width / 2, -sp.height / 2);
    ctx.restore();
  }
  /* Sol (L ou T): núcleo da cor da joia com coroa de raios girando. */
  function corpoSol(ctx, R, j) {
    const ouro = '#ffd36b';
    ctx.save(); ctx.shadowColor = j.base; ctx.shadowBlur = R * 0.7;
    const n = 12;
    for (let i = 0; i < n; i++) {   // raios
      const a = (i / n) * TAU, l = i % 2 ? R * 0.86 : R * 1.0;
      ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.17) * R * 0.5, Math.sin(a - 0.17) * R * 0.5); ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l); ctx.lineTo(Math.cos(a + 0.17) * R * 0.5, Math.sin(a + 0.17) * R * 0.5);
      const g = ctx.createLinearGradient(0, 0, Math.cos(a) * l, Math.sin(a) * l); g.addColorStop(0.4, ouro); g.addColorStop(1, misturar(j.base, ouro, 0.4));
      ctx.fillStyle = g; ctx.fill();
    }
    ctx.restore();
    const g = ctx.createRadialGradient(-R * 0.15, -R * 0.18, 0, 0, 0, R * 0.62);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, j.claro); g.addColorStop(0.7, j.base); g.addColorStop(1, j.escuro);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 0.58, 0, TAU); ctx.fill();
    ctx.strokeStyle = ouro; ctx.lineWidth = Math.max(1, R * 0.06); ctx.stroke();
    ctx.globalAlpha = 0.35; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, R * 0.03);   // redemoinhos na superfície
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(R * 0.08, R * 0.05, R * (0.16 + i * 0.12), 0.4 + i, 1.9 + i); ctx.stroke(); }
    ctx.globalAlpha = 0.9; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-R * 0.2, -R * 0.28, R * 0.14, R * 0.06, -0.6, 0, TAU); ctx.fill();
  }
  function formaSol(ctx, R, j, t) {
    ctx.save();
    aura(ctx, 'rgba(255,210,110,0.55)', R * 1.1);
    ctx.rotate((t || 0) * 0.5); ctx.scale(1 + Math.sin((t || 0) * 4) * 0.04, 1 + Math.sin((t || 0) * 4) * 0.04);
    const sp = sprite('sol' + JOIAS.indexOf(j), Math.round(R * 2), (c, r) => corpoSol(c, r * 0.95, j)); ctx.drawImage(sp, -sp.width / 2, -sp.height / 2);
    ctx.restore();
  }
  /* Asteroide (quadrado 2x2): rocha com cristais da cor da joia, girando devagar. */
  const PEDRA = [[0, -1], [0.62, -0.78], [0.98, -0.18], [0.82, 0.52], [0.3, 0.95], [-0.38, 0.9], [-0.9, 0.44], [-0.95, -0.25], [-0.55, -0.82]];
  function corpoAsteroide(ctx, R, j) {
    const pts = PEDRA.map(([x, y]) => [x * R * 0.82, y * R * 0.82]);
    ctx.save(); ctx.shadowColor = j.base; ctx.shadowBlur = R * 0.5; caminho(ctx, pts); ctx.fillStyle = '#3b3450'; ctx.fill(); ctx.restore();
    const g = ctx.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.05, 0, 0, R);
    g.addColorStop(0, '#b4a9c9'); g.addColorStop(0.55, '#6d6385'); g.addColorStop(1, '#2c2540');
    caminho(ctx, pts); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(20,10,40,0.7)'; ctx.lineWidth = Math.max(1, R * 0.05); ctx.stroke();
    for (const [x, y, r] of [[-0.3, 0.25, 0.17], [0.32, 0.38, 0.11], [0.05, -0.45, 0.1]]) {   // crateras
      ctx.fillStyle = 'rgba(30,20,55,0.55)'; ctx.beginPath(); ctx.arc(x * R, y * R, r * R, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(220,210,240,0.35)'; ctx.lineWidth = Math.max(1, R * 0.03); ctx.beginPath(); ctx.arc(x * R, y * R, r * R, 0.9 * Math.PI, 1.9 * Math.PI); ctx.stroke();
    }
    for (const [x, y, h, a] of [[0.38, -0.2, 0.42, 0.5], [0.12, -0.05, 0.5, 0.1], [-0.15, -0.12, 0.34, -0.4]]) {   // cristais
      ctx.save(); ctx.translate(x * R, y * R); ctx.rotate(a);
      const p = [[0, -h * R], [h * R * 0.28, 0], [0, h * R * 0.25], [-h * R * 0.28, 0]];
      ctx.shadowColor = j.base; ctx.shadowBlur = R * 0.3;
      caminho(ctx, p); const gg = ctx.createLinearGradient(-h * R * 0.3, 0, h * R * 0.3, 0); gg.addColorStop(0, j.claro); gg.addColorStop(0.5, j.base); gg.addColorStop(1, j.escuro);
      ctx.fillStyle = gg; ctx.fill(); ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = Math.max(1, R * 0.02); ctx.stroke();
      ctx.restore();
    }
  }
  function formaAsteroide(ctx, R, j, t) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 4; i++) { const a = (t || 0) * 1.4 + i * TAU / 4; ctx.beginPath(); ctx.arc(Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.5, R * 0.05, 0, TAU); ctx.fill(); }
    ctx.rotate((t || 0) * 0.6);
    const sp = sprite('ast' + JOIAS.indexOf(j), Math.round(R * 2), (c, r) => corpoAsteroide(c, r * 0.95, j)); ctx.drawImage(sp, -sp.width / 2, -sp.height / 2);
    ctx.restore();
  }
  function desenharEspecial(ctx, esp, R, t, j) {
    if (esp === 'lh' || esp === 'lv') formaEstrelaCadente(ctx, R, j, esp === 'lh' ? 'h' : 'v', t);
    else if (esp === 'bomba') formaSol(ctx, R, j, t);
    else if (esp === 'cometa') formaAsteroide(ctx, R, j, t);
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
  /* Gelo: moldura de cristal de gelo em volta da casa, com o centro quase transparente para a joia presa aparecer bem. */
  function gelo(ctx, x, y, L, camadas) {
    if (!camadas) return;
    const dupla = camadas > 1;
    ctx.save(); ctx.translate(x - L / 2, y - L / 2);
    const m = L * 0.04, r = L * 0.2, w = L - 2 * m, borda = L * (dupla ? 0.17 : 0.11);
    const caixa = (mm, rr) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(mm, mm, L - 2 * mm, L - 2 * mm, rr) : ctx.rect(mm, mm, L - 2 * mm, L - 2 * mm); };
    caixa(m, r); ctx.fillStyle = `rgba(200,240,255,${dupla ? 0.16 : 0.08})`; ctx.fill();
    /* moldura: anel entre a caixa externa e a interna */
    const anel = new Path2D(), rr2 = (p, mm, rad) => { if (p.roundRect) p.roundRect(mm, mm, L - 2 * mm, L - 2 * mm, rad); else p.rect(mm, mm, L - 2 * mm, L - 2 * mm); };
    rr2(anel, m, r); rr2(anel, m + borda, r * 0.7);
    ctx.save(); ctx.clip(anel, 'evenodd');
    const g = ctx.createLinearGradient(0, 0, L, L);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.5, `rgba(170,225,255,${dupla ? 0.85 : 0.7})`); g.addColorStop(1, `rgba(110,180,255,${dupla ? 0.85 : 0.65})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, L, L);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(1, L * 0.02);   // rachaduras de gelo na moldura
    ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.3, x1 = L / 2 + Math.cos(a) * L * 0.36, y1 = L / 2 + Math.sin(a) * L * 0.36; ctx.moveTo(x1, y1); ctx.lineTo(L / 2 + Math.cos(a + 0.12) * L * 0.6, L / 2 + Math.sin(a + 0.12) * L * 0.6); } ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(1.5, L * 0.035); caixa(m, r); ctx.stroke();
    ctx.strokeStyle = 'rgba(150,215,255,0.9)'; ctx.lineWidth = Math.max(1, L * 0.02); caixa(m + borda, r * 0.7); ctx.stroke();
    if (dupla) { ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = Math.max(1, L * 0.015); caixa(m + borda * 0.5, r * 0.85); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(L * 0.26, L * 0.2, L * 0.12, L * 0.035, -0.6, 0, TAU); ctx.fill();   // reflexo no canto
    ctx.fillStyle = '#fff'; faisca(ctx, L * 0.8, L * 0.2, L * 0.07);
    ctx.restore();
    void w;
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
    else if (tipo === 'nave') formaNave(ctx, tam * 0.42);
    else if (tipo === 'nuvem') {
      ctx.fillStyle = '#e4dcff'; ctx.shadowColor = '#bfb3ff'; ctx.shadowBlur = tam * 0.12; ctx.beginPath();
      [[-0.22, 0.08, 0.17], [0.02, -0.08, 0.22], [0.22, 0.06, 0.18], [0, 0.14, 0.16]].forEach(([x, y, r]) => { ctx.moveTo(x * tam + r * tam, y * tam); ctx.arc(x * tam, y * tam, r * tam, 0, TAU); });
      ctx.fill();
    }
    else if (tipo === 'gelo') { formaJoia(ctx, 0, tam * 0.3); gelo(ctx, 0, 0, tam * 0.9, 1); }
    else if (tipo === 'bloco') bloco(ctx, 0, 0, tam * 0.95, 2);
    else if (tipo === 'pontos') { ctx.fillStyle = '#ffd96b'; ctx.shadowColor = '#ffd96b'; ctx.shadowBlur = tam * 0.2; faisca(ctx, 0, 0, tam * 0.38); }
    else if (tipo === 'prisma') formaPrisma(ctx, tam * 0.36, 0.6);
    else if (tipo === 'especial') desenharEspecial(ctx, 'bomba', tam * 0.4, 0.4, JOIAS[1]);
    else if (tipo === 'lh' || tipo === 'lv' || tipo === 'bomba' || tipo === 'cometa') {
      const s = sprite('j' + (cor || 0), tam * 0.8, (cc, R) => formaJoia(cc, cor || 0, R * 0.86)); ctx.drawImage(s, -s.width / 2, -s.height / 2);
      desenharEspecial(ctx, tipo, tam * 0.4, 0.4, JOIAS[cor || 0]);
    }
    return c.toDataURL();
  }

  CC.arte = { JOIAS, NOMES_COR, desenharPeca, nuvem, gelo, bloco, obstaculo, formaTesouro, formaBicho, formaSol, formaAsteroide, formaEstrelaCadente, corpoEstrela, aura, faisca, icone, formaJoia, formaPrisma, limparCache: () => cache.clear() };
})(globalThis.CC = globalThis.CC || {});
