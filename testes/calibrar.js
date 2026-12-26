/* Calibra cada fase com o robô: acha o número de movimentos que dá a taxa de vitória desejada
   e tira os pontos de 2 e 3 estrelas das partidas vencidas. Grava jogo/js/nucleo/calibragem.js.
   Uso: node testes/calibrar.js [partidas]      (mais partidas = mais preciso e mais lento)
   Alvo de vitória do robô: 95% nas 3 primeiras fases, 50% nas difíceis e 75% nas outras.
   Depois soma uma folga de movimentos (2, ou 3 nas difíceis), porque o robô calcula cada jogada a fundo
   e uma pessoa jogando no celular não. A folga é a favor do jogador, de propósito. */
'use strict';
const fs = require('fs'), path = require('path');
const CC = require(path.join(__dirname, '../jogo/js/nucleo/motor.js'));
require(path.join(__dirname, '../jogo/js/nucleo/fases.js'));
const { jogar } = require('./robo.js');
const N = +process.argv[2] || 24;
const so = (process.argv[3] || '').split(',').filter(Boolean).map(Number);   // só estas fases (as outras ficam como estão)
let antigo = []; try { antigo = require(path.join(__dirname, '../jogo/js/nucleo/calibragem.js')).CALIBRAGEM || []; } catch (e) { /* primeira vez */ }
const saida = [];
for (const base of CC.fases) {
  if (so.length && !so.includes(base.n) && antigo[base.n - 1]) { saida.push(antigo[base.n - 1]); continue; }
  const alvo = base.n <= 3 ? 0.95 : base.dificil ? 0.5 : 0.75;
  const rodar = (mov) => {
    const f = Object.assign({}, base, { movimentos: mov }), rs = [];
    for (let i = 0; i < N; i++) rs.push(jogar(f, 5000 + i * 104729));
    return rs;
  };
  let lo = 6, hi = 45, melhor = hi;
  while (lo <= hi) { const mid = (lo + hi) >> 1, t = rodar(mid).filter((r) => r.venceu).length / N; if (t >= alvo) { melhor = mid; hi = mid - 1; } else lo = mid + 1; }
  const rs = rodar(melhor), pts = rs.filter((r) => r.venceu).map((r) => r.pontos).sort((a, b) => a - b);
  const q = (p) => Math.round(pts[Math.min(pts.length - 1, Math.floor(p * pts.length))] / 100) * 100;
  const linha = [melhor + (base.dificil ? 3 : 2), q(0.35), Math.max(q(0.35) + 500, q(0.8))];
  saida.push(linha);
  console.log(`fase ${base.n}: ${linha[0]} movimentos, 2 estrelas ${linha[1]}, 3 estrelas ${linha[2]} (robô vence ${Math.round(100 * pts.length / N)}%)`);
}
const txt = `/* GERADO por testes/calibrar.js: [movimentos, pontos para 2 estrelas, pontos para 3 estrelas] de cada fase.
   Pode editar à mão; rodar o calibrador de novo sobrescreve. */
(function (CC) { CC.CALIBRAGEM = ${JSON.stringify(saida)}; if (typeof module !== 'undefined') module.exports = CC; })(globalThis.CC = globalThis.CC || {});
`;
fs.writeFileSync(path.join(__dirname, '../jogo/js/nucleo/calibragem.js'), txt);
