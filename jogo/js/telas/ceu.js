/* Céu animado do fundo: degradê de cada capítulo, estrelas que piscam, aurora ou nebulosa e estrelas cadentes.
   Roda a no máximo 30 quadros por segundo para poupar bateria e para quando o app vai para o fundo. */
(function (CC) {
  'use strict';
  const TEMAS = {
    aurora: { cores: ['#06122e', '#10275a', '#2a1d5c', '#3b2466'], aurora: ['rgba(80,255,190,', 'rgba(90,200,255,'], nebulosa: [] },
    nebulosa: { cores: ['#0d0826', '#2a0f4a', '#4a1660', '#1c0a36'], aurora: null, nebulosa: [['#ff4fb8', 0.25, 0.3], ['#7b5bff', 0.75, 0.55], ['#ff8a5c', 0.35, 0.8]] },
    galaxia: { cores: ['#03040f', '#0a1036', '#141c5a', '#080a24'], aurora: null, nebulosa: [['#3f7bff', 0.7, 0.25], ['#b56bff', 0.2, 0.7]], faixa: true }
  };
  let cv, ctx, fundo, W = 0, H = 0, dpr = 1, tema = 'aurora', estrelas = [], cadentes = [], ultimo = 0, rodando = false, proxCadente = 3;
  /* Modo mapa: galáxias em camadas que se movem com a rolagem (paralaxe) e reagem ao toque, sem poluir. */
  let mapa = false, rol = 0, rolSuave = 0, galaxias = [], toques = [];
  function novaGalaxia(cores, x, y, r, prof, inc) {
    const c = document.createElement('canvas'), L = Math.ceil(r * 2.4); c.width = c.height = L; const g = c.getContext('2d'); g.translate(L / 2, L / 2);
    const nucleo = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.35); nucleo.addColorStop(0, 'rgba(255,245,220,0.9)'); nucleo.addColorStop(0.4, cores[0] + '88'); nucleo.addColorStop(1, cores[0] + '00');
    g.fillStyle = nucleo; g.beginPath(); g.arc(0, 0, r * 0.35, 0, Math.PI * 2); g.fill();
    for (let braco = 0; braco < 2; braco++) for (let i = 0; i < 520; i++) {   // braços em espiral feitos de pontinhos
      const q = Math.random(), a = braco * Math.PI + q * 7.5 + (Math.random() - 0.5) * 0.5, d = r * (0.08 + q * 0.92) + (Math.random() - 0.5) * r * 0.08;
      g.globalAlpha = (1 - q) * 0.8 + 0.1; g.fillStyle = Math.random() < 0.5 ? cores[0] : cores[1];
      const s = Math.random() < 0.06 ? 1.8 : 0.9; g.fillRect(Math.cos(a) * d, Math.sin(a) * d, s, s);
    }
    g.globalAlpha = 0.25; const halo = g.createRadialGradient(0, 0, 0, 0, 0, r); halo.addColorStop(0, cores[1]); halo.addColorStop(1, cores[1] + '00');
    g.fillStyle = halo; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
    return { img: c, x, y, prof, inc, rot: Math.random() * 6, vel: (Math.random() < 0.5 ? -1 : 1) * (0.02 + Math.random() * 0.03) };
  }
  function montarGalaxias() {
    const m = Math.min(W, H);
    galaxias = [novaGalaxia(['#9fc3ff', '#b58cff'], 0.78, 0.22, m * 0.32, 0.12, 0.45), novaGalaxia(['#ff9ad5', '#8f7bff'], 0.18, 0.68, m * 0.26, 0.22, 0.6),
      novaGalaxia(['#ffd59a', '#7fd8ff'], 0.62, 1.15, m * 0.2, 0.32, 0.5)];
  }
  function modoMapa(on) { mapa = !!on; if (mapa && !galaxias.length) montarGalaxias(); }
  function rolar(y) { rol = y; }
  function toque(x, y) {
    toques.push({ x, y, vida: 1 });
    for (const s of estrelas) { const d = Math.hypot(s.x - x, s.y - y); if (d < 120) s.brilho = 1 - d / 120; }
  }

  function iniciar(canvas) {
    cv = canvas; ctx = cv.getContext('2d');
    addEventListener('resize', medir); medir();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) ligar(); });
    ligar();
  }
  function medir() {
    dpr = 1; W = innerWidth; H = innerHeight;   // fundo suave: resolução 1x basta e poupa bateria
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    estrelas = Array.from({ length: Math.round((W * H) / 2600) }, () => ({
      x: Math.random() * W, y: Math.random() * H, r: Math.random() < 0.08 ? 1.6 + Math.random() : 0.4 + Math.random() * 0.9,
      f: 0.5 + Math.random() * 2.5, fase: Math.random() * 6.28, cor: Math.random() < 0.15 ? '#ffe9b0' : Math.random() < 0.2 ? '#b8d8ff' : '#ffffff'
    }));
    pintarFundo(); if (galaxias.length) montarGalaxias();
  }
  function pintarFundo() {
    const t = TEMAS[tema]; fundo = document.createElement('canvas'); fundo.width = cv.width; fundo.height = cv.height;
    const c = fundo.getContext('2d'); c.scale(dpr, dpr);
    const g = c.createLinearGradient(0, 0, W * 0.3, H); t.cores.forEach((cor, i) => g.addColorStop(i / (t.cores.length - 1), cor));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (const [cor, x, y] of t.nebulosa) {
      const r = Math.max(W, H) * 0.55, n = c.createRadialGradient(x * W, y * H, 0, x * W, y * H, r);
      n.addColorStop(0, cor + '55'); n.addColorStop(0.4, cor + '22'); n.addColorStop(1, cor + '00');
      c.fillStyle = n; c.fillRect(0, 0, W, H);
    }
    if (t.faixa) {
      c.save(); c.translate(W / 2, H / 2); c.rotate(-0.6);
      const f = c.createLinearGradient(0, -H * 0.18, 0, H * 0.18);
      f.addColorStop(0, 'rgba(180,200,255,0)'); f.addColorStop(0.5, 'rgba(200,210,255,0.16)'); f.addColorStop(1, 'rgba(180,200,255,0)');
      c.fillStyle = f; c.fillRect(-W * 1.5, -H * 0.18, W * 3, H * 0.36);
      c.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 700; i++) { const x = (Math.random() - 0.5) * W * 2.4, y = (Math.random() + Math.random() + Math.random() - 1.5) * H * 0.12; c.fillRect(x, y, 0.8, 0.8); }
      c.restore();
    }
    const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.8);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,10,0.45)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  }
  function mudarTema(t) { if (TEMAS[t] && t !== tema) { tema = t; pintarFundo(); } }

  function ligar() { if (!rodando) { rodando = true; requestAnimationFrame(quadro); } }
  function quadro(ms) {
    if (document.hidden) { rodando = false; return; }
    requestAnimationFrame(quadro);
    if (globalThis.CC_CONGELAR || ms - ultimo < 40) return;
    const dt = Math.min(0.1, (ms - ultimo) / 1000); ultimo = ms; const t = ms / 1000;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(fundo, 0, 0); ctx.scale(dpr, dpr);
    const tm = TEMAS[tema];
    if (tm.aurora) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      tm.aurora.forEach((cor, k) => {
        for (let faixa = 0; faixa < 3; faixa++) {
          ctx.beginPath(); const y0 = H * (0.16 + k * 0.1 + faixa * 0.03);
          for (let x = -20; x <= W + 20; x += 16) {
            const y = y0 + Math.sin(x * 0.006 + t * 0.35 + k * 2 + faixa) * H * 0.05 + Math.sin(x * 0.017 - t * 0.5) * H * 0.015;
            x === -20 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
          }
          ctx.strokeStyle = cor + (0.07 - faixa * 0.018) + ')'; ctx.lineWidth = H * (0.06 - faixa * 0.012); ctx.stroke();
        }
      });
      ctx.restore();
    }
    rolSuave += (rol - rolSuave) * Math.min(1, dt * 6);
    if (mapa) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const gx of galaxias) {
        gx.rot += gx.vel * dt;
        const y = ((gx.y * H - rolSuave * gx.prof) % (H * 1.6) + H * 1.6) % (H * 1.6) - H * 0.3;
        ctx.save(); ctx.translate(gx.x * W, y); ctx.scale(1, gx.inc); ctx.rotate(gx.rot); ctx.globalAlpha = 0.55;
        ctx.drawImage(gx.img, -gx.img.width / 2, -gx.img.height / 2); ctx.restore();
      }
      ctx.restore();
    }
    for (const s of estrelas) {
      if (s.brilho) s.brilho = Math.max(0, s.brilho - dt * 0.8);
      const a = Math.min(1, 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.f + s.fase)) + (s.brilho || 0));
      const sy = mapa ? (((s.y - rolSuave * (0.03 + s.r * 0.03)) % H) + H) % H : s.y;
      ctx.globalAlpha = a; ctx.fillStyle = s.cor;
      if (mapa) { ctx.save(); ctx.translate(0, sy - s.y); }
      if (s.r > 1.5) { const k = s.r * 2.6 * a; ctx.beginPath(); ctx.moveTo(s.x, s.y - k); ctx.quadraticCurveTo(s.x, s.y, s.x + k, s.y); ctx.quadraticCurveTo(s.x, s.y, s.x, s.y + k); ctx.quadraticCurveTo(s.x, s.y, s.x - k, s.y); ctx.quadraticCurveTo(s.x, s.y, s.x, s.y - k); ctx.fill(); }
      else ctx.fillRect(s.x, s.y, s.r * 1.4, s.r * 1.4);
      if (mapa) ctx.restore();
    }
    if (toques.length) {   // toque no céu do mapa: um anel de luz e estrelinhas
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const q of toques) {
        q.vida -= dt * 1.2; const k = 1 - q.vida;
        ctx.strokeStyle = `rgba(190,210,255,${q.vida * 0.6})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, 10 + k * 70, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = `rgba(255,255,255,${q.vida})`;
        for (let i = 0; i < 6; i++) { const a = i * 1.047 + k; ctx.fillRect(q.x + Math.cos(a) * k * 50, q.y + Math.sin(a) * k * 50, 2, 2); }
      }
      toques = toques.filter((q) => q.vida > 0); ctx.restore();
    }
    ctx.globalAlpha = 1;
    proxCadente -= dt;
    if (proxCadente <= 0) { proxCadente = 4 + Math.random() * 7; cadentes.push({ x: Math.random() * W * 0.8 + W * 0.2, y: Math.random() * H * 0.4, v: 520 + Math.random() * 300, vida: 1 }); }
    cadentes = cadentes.filter((c) => c.vida > 0);
    for (const c of cadentes) {
      c.x -= c.v * dt * 0.8; c.y += c.v * dt * 0.45; c.vida -= dt * 1.1;
      const g = ctx.createLinearGradient(c.x, c.y, c.x + 90, c.y - 50); g.addColorStop(0, `rgba(255,255,255,${c.vida})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x + 90, c.y - 50); ctx.stroke();
    }
  }
  CC.ceu = { iniciar, mudarTema, tema: () => tema, modoMapa, rolar, toque };
})(globalThis.CC = globalThis.CC || {});
