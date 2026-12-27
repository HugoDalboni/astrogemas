/* Luz: camada de efeitos em WebGL por cima do tabuleiro (partículas que brilham somadas, rastros, anéis de choque).
   Tudo que é brilho dos especiais passa por aqui; o desenho das joias continua no canvas 2D.
   Cada partícula vira um retângulo (2 triângulos) e o shader desenha a forma: brilho suave, faísca de 4 pontas,
   anel ou rastro esticado na direção do movimento. Se o aparelho não tiver WebGL, a camada só não aparece. */
(function (CC) {
  'use strict';
  const MAX = 5000, POR = 6, ATR = 11;   // atributos por vértice: x, y, ax, ay, larg, r, g, b, a, forma, canto
  const VS = `
    attribute vec2 aCentro; attribute vec2 aEixo; attribute float aLarg; attribute vec4 aCor; attribute float aForma; attribute float aCanto;
    uniform vec2 uTela; varying vec2 vUV; varying vec4 vCor; varying float vForma;
    void main() {
      vec2 cantos[4]; cantos[0] = vec2(-1.0, -1.0); cantos[1] = vec2(1.0, -1.0); cantos[2] = vec2(-1.0, 1.0); cantos[3] = vec2(1.0, 1.0);
      int i = int(aCanto); vec2 c = i == 0 ? cantos[0] : i == 1 ? cantos[1] : i == 2 ? cantos[2] : cantos[3];
      vec2 dir = length(aEixo) > 0.0001 ? normalize(aEixo) : vec2(1.0, 0.0), nor = vec2(-dir.y, dir.x);
      float comp = max(length(aEixo), aLarg);
      vec2 p = aCentro + dir * c.x * comp + nor * c.y * aLarg;
      vUV = c; vCor = aCor; vForma = aForma;
      gl_Position = vec4(p / uTela * 2.0 - 1.0, 0.0, 1.0); gl_Position.y = -gl_Position.y;
    }`;
  const FS = `
    precision mediump float; varying vec2 vUV; varying vec4 vCor; varying float vForma;
    void main() {
      float d = length(vUV), a;
      if (vForma < 0.5) a = exp(-d * d * 4.0);                                         // brilho suave
      else if (vForma < 1.5) { float x = abs(vUV.x), y = abs(vUV.y);                  // faísca de 4 pontas
        a = max(exp(-x * 10.0) * exp(-y * 1.6), exp(-y * 10.0) * exp(-x * 1.6)) + exp(-d * d * 9.0) * 0.8; }
      else if (vForma < 2.5) { float r = abs(d - 0.82); a = exp(-r * r * 260.0) + exp(-r * r * 30.0) * 0.35; }   // anel
      else { a = exp(-vUV.y * vUV.y * 5.0) * smoothstep(1.0, 0.2, abs(vUV.x)) * (0.55 + 0.45 * (vUV.x * 0.5 + 0.5)); }  // rastro
      gl_FragColor = vec4(vCor.rgb * vCor.a * a, 0.0);
    }`;

  function hexRGB(h) { if (Array.isArray(h)) return h; const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }

  class Luz {
    constructor(canvas) {
      this.cv = canvas; this.ps = []; this.ok = false;
      const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false }) || canvas.getContext('experimental-webgl');
      if (!gl) return;
      this.gl = gl;
      const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      try {
        const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
        this.prog = p;
      } catch (e) { this.gl = null; return; }
      gl.useProgram(this.prog);
      this.dados = new Float32Array(MAX * POR * ATR);
      this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.dados.byteLength, gl.DYNAMIC_DRAW);
      const L = ATR * 4, at = (nome, n, off) => { const l = gl.getAttribLocation(this.prog, nome); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, L, off * 4); };
      at('aCentro', 2, 0); at('aEixo', 2, 2); at('aLarg', 1, 4); at('aCor', 4, 5); at('aForma', 1, 9); at('aCanto', 1, 10);
      this.uTela = gl.getUniformLocation(this.prog, 'uTela');
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);   // luz soma luz sem estourar no branco (mistura tipo "tela")
      this.ok = true;
    }
    medir(w, h, dpr) {
      this.w = w; this.h = h; this.dpr = Math.min(2, dpr || 1);
      this.cv.width = Math.round(w * this.dpr); this.cv.height = Math.round(h * this.dpr); this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px';
      if (this.gl) this.gl.viewport(0, 0, this.cv.width, this.cv.height);
    }
    /* o: x, y, vx, vy, vida (s), tam (px), cor ('#hex' ou [r,g,b]), alfa, forma (brilho|faisca|anel|rastro),
          arrasto (0..1 por segundo), grav (px/s²), cresce (px/s), estica (comprimento do rastro em segundos de velocidade), atraso (s) */
    emitir(o) {
      if (!this.ok || this.ps.length >= MAX) return null;
      const p = Object.assign({ vx: 0, vy: 0, vida: 1, tam: 8, alfa: 1, forma: 'brilho', arrasto: 0, grav: 0, cresce: 0, estica: 0, atraso: 0, gira: 0 }, o);
      p.c = hexRGB(p.cor || '#ffffff'); p.t = 0; p.vida0 = p.vida; p.f = { brilho: 0, faisca: 1, anel: 2, rastro: 3 }[p.forma] || 0;
      this.ps.push(p); return p;
    }
    explosao(x, y, cor, n, forca, extra) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = forca * (0.25 + Math.random() * 0.75);
        this.emitir(Object.assign({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0.5 + Math.random() * 0.6, tam: 3 + Math.random() * 6, cor, forma: Math.random() < 0.3 ? 'faisca' : 'rastro', estica: 0.05, arrasto: 2.2 }, extra || {}));
      }
    }
    anel(x, y, raio, cor, dur, extra) { return this.emitir(Object.assign({ x, y, tam: 2, cresce: raio / dur, vida: dur, cor, forma: 'anel', alfa: 1 }, extra || {})); }
    clarao(x, y, tam, cor, dur, alfa) { return this.emitir({ x, y, tam, vida: dur, cor, alfa: alfa || 1, forma: 'brilho', cresce: tam * 0.5 / dur }); }
    limpar() { this.ps = []; }
    quadro(dt) {
      if (!this.ok) return;
      const gl = this.gl, d = this.dados, s = this.dpr; let n = 0;
      const vivos = [];
      for (const p of this.ps) {
        if (p.atraso > 0) { p.atraso -= dt; vivos.push(p); continue; }
        p.t += dt; if (p.t >= p.vida) { if (p.fim) p.fim(p); continue; }
        if (p.segue) p.segue(p, dt);
        const k = 1 - Math.min(0.95, p.arrasto * dt);
        p.vx *= k; p.vy *= k; p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.tam = Math.max(0.5, p.tam + p.cresce * dt);
        vivos.push(p);
        if (n >= MAX) continue;
        const q = p.t / p.vida, al = p.alfa * (p.forma === 'anel' ? 1 - q : q < 0.15 ? q / 0.15 : 1 - Math.pow((q - 0.15) / 0.85, 1.6));
        const ex = p.estica ? p.vx * p.estica : 0, ey = p.estica ? p.vy * p.estica : 0;
        const larg = p.forma === 'rastro' ? p.tam * 0.6 : p.tam;
        let o = n * POR * ATR;
        for (const c of [0, 1, 2, 2, 1, 3]) {
          d[o++] = p.x * s; d[o++] = p.y * s; d[o++] = ex * s; d[o++] = ey * s; d[o++] = larg * s;
          d[o++] = p.c[0]; d[o++] = p.c[1]; d[o++] = p.c[2]; d[o++] = Math.max(0, al); d[o++] = p.f; d[o++] = c;
        }
        n++;
      }
      this.ps = vivos;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (!n) return;
      gl.useProgram(this.prog); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.subarray(0, n * POR * ATR));
      gl.uniform2f(this.uTela, this.cv.width, this.cv.height);
      gl.drawArrays(gl.TRIANGLES, 0, n * POR);
    }
    get ativo() { return this.ps.length > 0; }
    destruir() { const x = this.gl && this.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); this.ps = []; this.ok = false; }
  }
  CC.Luz = Luz;
})(globalThis.CC = globalThis.CC || {});
