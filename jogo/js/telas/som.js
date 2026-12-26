/* Sons e música feitos na hora com Web Audio (sem arquivos de áudio).
   O tom do estouro sobe a cada cascata, numa escala pentatônica, para a sequência soar como uma melodia. */
(function (CC) {
  'use strict';
  let ctx = null, mestre = null, musicaGanho = null, musicaTimer = null;
  const ligado = () => !CC.jogador || CC.jogador.ajuste('som');
  const ESCALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
  const freq = (semi, base) => (base || 523.25) * Math.pow(2, semi / 12);

  function iniciar() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
    ctx = new AC(); mestre = ctx.createGain(); mestre.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor(); mestre.connect(comp); comp.connect(ctx.destination);
    musicaGanho = ctx.createGain(); musicaGanho.gain.value = 0; musicaGanho.connect(mestre);
    if (CC.jogador && CC.jogador.ajuste('musica')) musica(true);
  }

  function nota(f, t0, dur, tipo, vol, destino) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g); g.connect(destino || mestre); o.start(t0); o.stop(t0 + dur + 0.05);
    return o;
  }
  function sino(f, t0, vol) { nota(f, t0, 0.9, 'sine', vol); nota(f * 2.01, t0, 0.5, 'sine', vol * 0.35); nota(f * 3.98, t0, 0.25, 'triangle', vol * 0.12); }
  function ruido(t0, dur, vol, filtro, fq, fq2) {
    const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = b;
    const f = ctx.createBiquadFilter(); f.type = filtro || 'bandpass'; f.frequency.setValueAtTime(fq || 1200, t0);
    if (fq2) f.frequency.exponentialRampToValueAtTime(fq2, t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(mestre); s.start(t0); s.stop(t0 + dur);
  }

  function tocar(nome, n) {
    if (!ctx || !ligado()) return;
    const t = ctx.currentTime + 0.005;
    switch (nome) {
      case 'botao': nota(880, t, 0.08, 'triangle', 0.12); break;
      case 'selecionar': nota(1320, t, 0.06, 'sine', 0.08); break;
      case 'troca': ruido(t, 0.12, 0.08, 'bandpass', 900, 2400); nota(660, t, 0.08, 'triangle', 0.05); break;
      case 'invalida': nota(220, t, 0.16, 'triangle', 0.14); nota(196, t + 0.08, 0.18, 'triangle', 0.12); break;
      case 'estouro': {
        const k = Math.min(ESCALA.length - 1, Math.max(0, (n || 1) - 1));
        sino(freq(ESCALA[k]), t, 0.16); if (k > 2) sino(freq(ESCALA[k] + 12), t + 0.04, 0.06);
        break;
      }
      case 'criar': [0, 4, 7, 12].forEach((s, i) => nota(freq(s + 12), t + i * 0.045, 0.3, 'sine', 0.08)); break;
      case 'raio': ruido(t, 0.35, 0.22, 'bandpass', 4000, 300); nota(1760, t, 0.25, 'sawtooth', 0.025); break;
      case 'onda': { const o = nota(140, t, 0.6, 'sine', 0.45); o.frequency.exponentialRampToValueAtTime(45, t + 0.5); ruido(t, 0.5, 0.25, 'lowpass', 900, 120); break; }
      case 'prisma': for (let i = 0; i < 10; i++) nota(freq(ESCALA[i % ESCALA.length]), t + i * 0.035, 0.4, 'sine', 0.07); break;
      case 'cometa': ruido(t, 0.4, 0.16, 'bandpass', 600, 5000); break;
      case 'supernova': { const o = nota(90, t, 1.4, 'sine', 0.55); o.frequency.exponentialRampToValueAtTime(30, t + 1.2); ruido(t, 1.2, 0.3, 'lowpass', 3000, 80); for (let i = 0; i < 12; i++) nota(freq(ESCALA[i % 13], 1046.5), t + 0.2 + i * 0.05, 0.6, 'sine', 0.05); break; }
      case 'gelo': ruido(t, 0.18, 0.2, 'highpass', 3500); nota(2637, t, 0.15, 'triangle', 0.04); break;
      case 'bloco': ruido(t, 0.22, 0.28, 'lowpass', 900, 200); nota(330, t, 0.12, 'square', 0.03); break;
      case 'nuvem': ruido(t, 0.25, 0.08, 'lowpass', 1600, 400); break;
      case 'estrela': [12, 16, 19, 24, 28].forEach((s, i) => sino(freq(s), t + i * 0.06, 0.07)); break;
      case 'martelo': nota(160, t, 0.2, 'square', 0.12); ruido(t, 0.15, 0.25, 'lowpass', 1400); break;
      case 'embaralhar': for (let i = 0; i < 8; i++) ruido(t + i * 0.05, 0.08, 0.06, 'bandpass', 1500 + i * 300); break;
      case 'vitoria': [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => sino(freq(s), t + i * 0.09, 0.12)); break;
      case 'estrelaGanha': sino(freq(ESCALA[(n || 0) * 2 + 4]), t, 0.18); break;
      case 'derrota': [7, 4, 0, -5].forEach((s, i) => nota(freq(s, 392), t + i * 0.18, 0.5, 'triangle', 0.09)); break;
      case 'ajuda': [0, 7, 12, 19].forEach((s, i) => sino(freq(s), t + i * 0.08, 0.1)); break;
    }
  }

  /* Música ambiente: acordes suaves que mudam devagar e sininhos esparsos da escala. */
  const ACORDES = [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]];
  let acorde = 0;
  function passoMusica() {
    if (!ctx) return;
    const t = ctx.currentTime + 0.05, base = 220;
    for (const s of ACORDES[acorde]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = 'triangle'; o.frequency.value = freq(s, base); o.detune.value = (Math.random() - 0.5) * 10;
      f.type = 'lowpass'; f.frequency.value = 900;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 2); g.gain.linearRampToValueAtTime(0.0001, t + 7.8);
      o.connect(f); f.connect(g); g.connect(musicaGanho); o.start(t); o.stop(t + 8);
    }
    for (let i = 0; i < 5; i++) if (Math.random() < 0.7) nota(freq(ESCALA[Math.floor(Math.random() * 8)] + ACORDES[acorde][0], 523.25), t + 0.4 + i * 1.4 + Math.random() * 0.4, 1.2, 'sine', 0.035, musicaGanho);
    acorde = (acorde + 1) % ACORDES.length;
  }
  function musica(ligar) {
    if (!ctx) return;
    clearInterval(musicaTimer); musicaTimer = null;
    musicaGanho.gain.cancelScheduledValues(ctx.currentTime);
    musicaGanho.gain.linearRampToValueAtTime(ligar ? 0.9 : 0, ctx.currentTime + 1);
    if (ligar) { passoMusica(); musicaTimer = setInterval(passoMusica, 7000); }
  }
  function pausar(p) { if (ctx) (p ? ctx.suspend() : ctx.resume()); }

  function vibrar(ms) { if (CC.jogador && !CC.jogador.ajuste('vibrar')) return; try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* sem vibração */ } }

  CC.som = { iniciar, tocar, musica, pausar, vibrar };
  document.addEventListener('visibilitychange', () => pausar(document.hidden));
})(globalThis.CC = globalThis.CC || {});
