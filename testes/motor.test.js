/* Testes das regras. Uso: node --test testes/ */
'use strict';
const test = require('node:test'), assert = require('node:assert');
const path = require('path');
const CC = require(path.join(__dirname, '../jogo/js/nucleo/motor.js'));
try { require(path.join(__dirname, '../jogo/js/nucleo/calibragem.js')); } catch (e) { /* ainda não calibrado */ }
require(path.join(__dirname, '../jogo/js/nucleo/fases.js'));
const { Motor } = CC;

function invariantes(m, onde) {
  assert.strictEqual(m.acharGrupos().length, 0, `${onde}: sobrou combinação no tabuleiro parado`);
  assert.ok(m.temJogada(), `${onde}: tabuleiro sem jogada`);
  const ids = new Set();
  m.cada((x) => { if (x.peca) { assert.ok(!ids.has(x.peca.id), `${onde}: peça repetida`); ids.add(x.peca.id); } if (x.bloco) assert.strictEqual(x.peca, null); });
  for (const o of m.objetivos) assert.ok(o.feito <= (o.n || Infinity) + 50, `${onde}: objetivo passou muito do total`);
}
const fase = (mapa, extra) => Object.assign({ n: 0, mapa, cores: 5, movimentos: 30, objetivos: [{ tipo: 'pontos', n: 1e9 }], estrelas: [0, 1, 2] }, extra);
function montar(m, linhas) {   // linhas de dígitos (cor) ou '.' (sorteada) para preparar um tabuleiro conhecido
  linhas.forEach((l, r) => [...l].forEach((ch, c) => { if (/\d/.test(ch)) m.g[r][c].peca = m.novaPeca(+ch); }));
}

test('começa sem combinação pronta e com jogada', () => {
  for (const f of CC.fases) for (let s = 1; s < 6; s++) invariantes(new Motor(f, s), `fase ${f.n} semente ${s}`);
});

test('troca sem combinar volta e não gasta movimento', () => {
  const m = new Motor(fase(['01234', '12340', '23401', '34012', '40123'], { cores: 5 }), 1);
  montar(m, ['01234', '12340', '23401', '34012', '40123']);
  const mov = m.mov, r = m.trocar(0, 0, 0, 1);
  assert.strictEqual(r.ok, false); assert.strictEqual(m.mov, mov); assert.strictEqual(m.g[0][0].peca.cor, 0);
});

test('quatro em linha cria raio; L cria bomba; cinco cria prisma; quadrado cria cometa', () => {
  const casos = [
    [['00102', '12041', '23413', '34124', '41232'], [0, 2, 1, 2], 'lh'],
    [['00100', '12034', '23413', '34124', '41232'], [0, 2, 1, 2], 'prisma'],
    [['00104', '12043', '23014', '34121', '41232'], [0, 2, 0, 3], 'bomba'],
    [['00123', '01341', '20413', '34124', '41232'], [1, 1, 2, 1], 'cometa']
  ];
  for (const [mapa, [a, b, c, d], esp] of casos) {
    const m = new Motor(fase(mapa.map(() => '.....')), 3); montar(m, mapa);
    const r = m.trocar(a, b, c, d); assert.ok(r.ok, `troca válida ${esp}`);
    const exp = r.passos.find((p) => p.tipo === 'explosao');
    assert.ok(exp.criadas.some((x) => x.peca.esp === esp), `esperava ${esp}, veio ${JSON.stringify(exp.criadas.map((x) => x.peca.esp))}`);
  }
});

test('raio limpa a linha inteira', () => {
  const m = new Motor(fase(['.....', '.....', '.....', '.....', '.....']), 5);
  montar(m, ['01234', '12340', '23401', '34012', '40123']);
  m.g[2][2].peca.esp = 'lh';
  const p = m.novoPasso('explosao', 1); m.atingir(p, 2, 2); m.rodarFila(p);
  assert.deepStrictEqual(p.removidas.filter((x) => x.r === 2).length, 5);
});

test('nuvem some quando a peça em cima estoura e gelo segura a peça', () => {
  const m = new Motor(fase(['n.g..', '.....', '.....', '.....', '.....'], { objetivos: [{ tipo: 'nuvem' }, { tipo: 'gelo' }] }), 5);
  const p = m.novoPasso('explosao', 1); m.atingir(p, 0, 0); m.atingir(p, 0, 2);
  assert.strictEqual(m.g[0][0].nuvem, 0); assert.strictEqual(m.g[0][2].gelo, 0); assert.ok(m.g[0][2].peca, 'peça continua depois do gelo quebrar');
  assert.ok(m.completo());
});

test('cristal bruto quebra com combinação ao lado e não volta', () => {
  const m2 = new Motor(fase(['.....', '..b..', '.....', '.....', '.....'], { objetivos: [{ tipo: 'bloco' }] }), 9);
  montar(m2, ['00102', '12.41', '23413', '34124', '41232']);
  const r2 = m2.trocar(0, 2, 0, 3); // 0 0 0 na linha de cima, encostado no cristal
  assert.ok(r2.ok); assert.strictEqual(m2.g[1][2].bloco, 0);
  for (let i = 0; i < 20 && m2.mov > 0; i++) { const d = m2.dica(); m2.trocar(d.a[0], d.a[1], d.b[0], d.b[1]); assert.strictEqual(m2.g[1][2].bloco, 0, 'cristal não volta'); }
});

test('estrela cadente sai pela última casa da coluna', () => {
  const m = new Motor(fase(['.....', '.....', '.....'], { objetivos: [{ tipo: 'estrela', n: 1 }] }), 2);
  m.cada((x) => { if (x.peca && x.peca.tipo === 'estrela') x.peca = m.novaPeca(0); });
  m.g[2][1].peca = m.novaPeca(-1, null, 'estrela');
  const p = m.coletar(); assert.ok(p); assert.ok(m.completo());
});

test('partidas inteiras mantêm o tabuleiro válido em todas as fases', () => {
  const { jogar } = require('./robo.js');
  for (const f of CC.fases) {
    const m = new Motor(f, 77);
    for (let k = 0; k < 40 && m.mov > 0 && !m.completo(); k++) {
      const d = m.dica(); assert.ok(d, `fase ${f.n}: sem dica`);
      const r = m.trocar(d.a[0], d.a[1], d.b[0], d.b[1]); assert.ok(r.ok, `fase ${f.n}: dica inválida`);
      invariantes(m, `fase ${f.n} jogada ${k}`);
    }
    void jogar;
  }
});

test('combinações de especiais funcionam todas', () => {
  const tipos = ['lh', 'lv', 'bomba', 'cometa', 'prisma'];
  for (const a of tipos) for (const b of tipos) {
    const m = new Motor(fase(Array(7).fill('.......')), 11);
    m.g[3][3].peca.esp = a; m.g[3][4].peca.esp = b;
    if (a === 'prisma') m.g[3][3].peca.cor = -1; if (b === 'prisma') m.g[3][4].peca.cor = -1;
    const r = m.trocar(3, 3, 3, 4); assert.ok(r.ok, `${a}+${b}`);
    assert.ok(r.passos[1].removidas.length >= 3, `${a}+${b} estourou pouco`);
    invariantes(m, `${a}+${b}`);
  }
});

test('martelo e embaralhar não gastam movimento', () => {
  const m = new Motor(CC.fases[0], 4), mov = m.mov;
  assert.ok(m.martelo(3, 3).ok); assert.ok(m.reforcoEmbaralhar().ok); assert.strictEqual(m.mov, mov);
  invariantes(m, 'reforços');
});

test('tocar numa joia especial estoura e gasta um movimento; joia comum não', () => {
  const m = new Motor(fase(Array(6).fill('......'), { objetivos: [{ tipo: 'especial', n: 1 }] }), 21);
  const mov = m.mov;
  assert.strictEqual(m.ativarToque(2, 2).ok, false, 'joia comum não ativa');
  m.g[2][2].peca.esp = 'lh';
  const r = m.ativarToque(2, 2); assert.ok(r.ok);
  assert.strictEqual(m.mov, mov - 1); assert.ok(m.completo(), 'conta no objetivo de especiais');
  invariantes(m, 'toque');
});

test('toda fase tem objetivo concreto (nenhuma só de pontos)', () => {
  for (const f of CC.fases) assert.ok(f.objetivos.some((o) => o.tipo !== 'pontos'), `fase ${f.n}`);
});
