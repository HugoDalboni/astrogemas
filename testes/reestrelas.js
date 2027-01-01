/* Refaz só os pontos de 2 e 3 estrelas, mantendo os movimentos já calibrados (para quando mudam os pontos, não a dificuldade).
   O robô joga com os movimentos de verdade da fase. 3 estrelas = 70% dos pontos que o robô passa em 60% das vitórias
   (assim, vencendo com uns 3 movimentos ou mais sobrando, quase sempre dá 3 estrelas); 2 estrelas = 75% da meta de 3.
   Uso: node testes/reestrelas.js manuais [partidas]      → regrava jogo/js/nucleo/calibragem.js
        node testes/reestrelas.js geradas [partidas] de-até → grava /tmp/estrelas-de-até.json (juntar depois) */
'use strict';
const fs = require('fs'), path = require('path');
const CC = require(path.join(__dirname, '../jogo/js/nucleo/motor.js'));
require(path.join(__dirname, '../jogo/js/nucleo/calibragem.js'));
require(path.join(__dirname, '../jogo/js/nucleo/fases.js'));
require(path.join(__dirname, '../jogo/js/nucleo/calibragem-geradas.js'));
require(path.join(__dirname, '../jogo/js/nucleo/gerador.js'));
const { jogar } = require('./robo.js');
const qual = process.argv[2], N = +process.argv[3] || (qual === 'manuais' ? 24 : 12);
const tab = qual === 'manuais' ? CC.CALIBRAGEM : CC.CALIBRAGEM_GERADA, base0 = qual === 'manuais' ? 1 : 31;
const [de, ate] = (process.argv[4] || (qual === 'manuais' ? '1-30' : '31-230')).split('-').map(Number);
CC.gerador.garantir(ate);
const saida = {};
for (let n = de; n <= ate; n++) {
  const f = CC.fases[n - 1], linha = tab[n - base0], mov = linha[0];
  const pts = []; for (let i = 0; i < N; i++) { const r = jogar(Object.assign({}, f, { movimentos: mov }), (qual === 'manuais' ? 5000 : 7000) + i * 104729); if (r.venceu) pts.push(r.pontos); }
  pts.sort((a, b) => a - b);
  const q = (p) => (pts.length ? Math.round(pts[Math.min(pts.length - 1, Math.floor(p * pts.length))] / 100) * 100 : linha[1]);
  const s3 = Math.round((0.7 * q(0.4)) / 100) * 100; saida[n] = [linha[0], Math.max(500, Math.round((0.75 * s3) / 100) * 100), s3];
  console.log(`fase ${n}: ${linha[0]} movimentos, estrelas ${linha[1]}/${linha[2]} → ${saida[n][1]}/${saida[n][2]}`);
}
if (qual === 'manuais') {
  const arr = []; for (let n = 1; n <= 30; n++) arr.push(saida[n] || tab[n - 1]);
  const txt = fs.readFileSync(path.join(__dirname, '../jogo/js/nucleo/calibragem.js'), 'utf8').replace(/CC\.CALIBRAGEM = \[[^;]*\];/, `CC.CALIBRAGEM = ${JSON.stringify(arr)};`);
  fs.writeFileSync(path.join(__dirname, '../jogo/js/nucleo/calibragem.js'), txt);
} else fs.writeFileSync(`/tmp/estrelas-${de}-${ate}.json`, JSON.stringify(saida));
