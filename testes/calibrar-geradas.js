/* Calibra as fases geradas (gerador.js) com o robô, do mesmo jeito que testes/calibrar.js faz com as fases feitas à mão.
   Uso: node testes/calibrar-geradas.js [até a fase] [partidas] [de-até para rodar só um pedaço, ex.: 31-80]
   Grava jogo/js/nucleo/calibragem-geradas.js (ou, com pedaço, um arquivo parcial em /tmp para juntar depois). */
'use strict';
const fs = require('fs'), path = require('path');
const CC = require(path.join(__dirname, '../jogo/js/nucleo/motor.js'));
require(path.join(__dirname, '../jogo/js/nucleo/config.js'));
require(path.join(__dirname, '../jogo/js/nucleo/calibragem.js'));
require(path.join(__dirname, '../jogo/js/nucleo/fases.js'));
require(path.join(__dirname, '../jogo/js/nucleo/gerador.js'));
const { jogar } = require('./robo.js');
const ATE = +process.argv[2] || 230, N = +process.argv[3] || 12;
const [de, ate] = (process.argv[4] || `31-${ATE}`).split('-').map(Number);
CC.CALIBRAGEM_GERADA = [];
CC.gerador.garantir(ATE);
const saida = {};
for (let n = de; n <= ate; n++) {
  const base = CC.fases[n - 1], alvo = base.dificil ? 0.72 : 0.88;
  const rodar = (mov) => { const f = Object.assign({}, base, { movimentos: mov }), rs = []; for (let i = 0; i < N; i++) rs.push(jogar(f, 7000 + i * 104729)); return rs; };
  let lo = 8, hi = 60, melhor = hi;
  while (lo <= hi) { const mid = (lo + hi) >> 1, t = rodar(mid).filter((r) => r.venceu).length / N; if (t >= alvo) { melhor = mid; hi = mid - 1; } else lo = mid + 1; }
  const rs = rodar(melhor), pts = rs.filter((r) => r.venceu).map((r) => r.pontos).sort((a, b) => a - b);
  const q = (p) => (pts.length ? Math.round(pts[Math.min(pts.length - 1, Math.floor(p * pts.length))] / 100) * 100 : 0);
  const linha = [Math.max(18, melhor + (base.dificil ? 4 : 3)), q(0.35), Math.max(q(0.35) + 500, q(0.8))];
  saida[n] = linha;
  console.log(`fase ${n} (${base.objetivos[0].tipo}): ${linha[0]} movimentos, estrelas ${linha[1]} / ${linha[2]}`);
}
if (process.argv[4]) fs.writeFileSync(`/tmp/geradas-${de}-${ate}.json`, JSON.stringify(saida));
else {
  const lista = []; for (let n = 31; n <= ATE; n++) lista.push(saida[n]);
  fs.writeFileSync(path.join(__dirname, '../jogo/js/nucleo/calibragem-geradas.js'), `/* GERADO por testes/calibrar-geradas.js: [movimentos, pontos para 2 estrelas, pontos para 3 estrelas] das fases geradas, a partir da 31. */
(function (CC) { CC.CALIBRAGEM_GERADA = ${JSON.stringify(lista)}; if (typeof module !== 'undefined') module.exports = CC; })(globalThis.CC = globalThis.CC || {});
`);
}
