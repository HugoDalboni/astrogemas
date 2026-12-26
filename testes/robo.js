/* Robô que joga cada fase várias vezes, para calibrar movimentos e estrelas.
   Uso: node testes/robo.js [partidas por fase] [fase]   (ex.: node testes/robo.js 20 7)
   Ele escolhe, a cada jogada, a troca que mais avança os objetivos (olhando só uma jogada à frente,
   sem saber quais peças vão cair, como uma pessoa).
   Uma pessoa costuma jogar melhor que ele, então a taxa de vitória do robô é um piso. */
'use strict';
const path = require('path');
const CC = require(path.join(__dirname, '../jogo/js/nucleo/motor.js'));
try { require(path.join(__dirname, '../jogo/js/nucleo/calibragem.js')); } catch (e) { /* ainda não calibrado */ }
require(path.join(__dirname, '../jogo/js/nucleo/fases.js'));

function nota(m) {
  let s = 0;
  for (const o of m.objetivos) s += (m.progresso(o) / Math.max(1, o.n)) * 1000;
  /* empurra as estrelas cadentes para baixo */
  if (m.objetivo('estrela')) m.cada((x, r) => { if (x.peca && x.peca.tipo === 'estrela') s += (r / m.H) * 150; });
  return s + m.pontos / 50;
}
function jogar(fase, semente) {
  const m = new CC.Motor(fase, semente);
  while (m.mov > 0 && !m.completo()) {
    const lista = m.listarJogadas();
    if (!lista.length) break;
    let melhor = null, mn = -Infinity;
    for (const j of lista) {
      const c = m.clonar(); c.sorte.s = (Math.random() * 4294967296) >>> 0; // não pode ver as peças que vão cair
      const r = c.trocar(j.a[0], j.a[1], j.b[0], j.b[1]);
      if (!r.ok) continue;
      const n = nota(c) + Math.random() * 5;
      if (n > mn) { mn = n; melhor = j; }
    }
    if (!melhor) break;
    m.trocar(melhor.a[0], melhor.a[1], melhor.b[0], melhor.b[1]);
  }
  const venceu = m.completo(), sobra = m.mov;
  if (venceu) m.bonusFinal();
  return { venceu, pontos: m.pontos, sobra, jogadas: m.jogadas };
}
module.exports = { jogar };
if (require.main === module) {
  const N = +process.argv[2] || 12, so = +process.argv[3] || 0;
  for (const fase of CC.fases) {
    if (so && fase.n !== so) continue;
    const t0 = Date.now(), rs = [];
    for (let i = 0; i < N; i++) rs.push(jogar(fase, 1000 + i * 7919));
    const v = rs.filter((r) => r.venceu), pts = v.map((r) => r.pontos).sort((a, b) => a - b);
    const q = (p) => pts.length ? pts[Math.min(pts.length - 1, Math.floor(p * pts.length))] : 0;
    const sobra = v.length ? (v.reduce((a, r) => a + r.sobra, 0) / v.length).toFixed(1) : '-';
    console.log(`fase ${String(fase.n).padStart(2)} mov ${fase.movimentos} vitórias ${Math.round(100 * v.length / N)}% sobra ${sobra} pontos p30 ${q(0.3)} p75 ${q(0.75)} (${Date.now() - t0} ms)`);
  }
}
