/* Testes das regras. Uso: node --test testes/ */
'use strict';
const test = require('node:test'), assert = require('node:assert');
const path = require('path');
const CC = require(path.join(__dirname, '../jogo/js/nucleo/motor.js'));
try { require(path.join(__dirname, '../jogo/js/nucleo/calibragem.js')); } catch (e) { /* ainda não calibrado */ }
require(path.join(__dirname, '../jogo/js/nucleo/fases.js'));
require(path.join(__dirname, '../jogo/js/nucleo/config.js'));
require(path.join(__dirname, '../jogo/js/nucleo/jogador.js'));
const { Motor } = CC;

function invariantes(m, onde) {
  assert.strictEqual(m.acharGrupos().length, 0, `${onde}: sobrou combinação no tabuleiro parado`);
  assert.ok(m.temJogada(), `${onde}: tabuleiro sem jogada`);
  const ids = new Set();
  m.cada((x) => { if (x.peca) { assert.ok(!ids.has(x.peca.id), `${onde}: peça repetida`); ids.add(x.peca.id); } if (x.bloco) assert.strictEqual(x.peca, null); });
  for (const o of m.objetivos) if (['nuvem', 'gelo', 'bloco'].includes(o.tipo)) assert.ok(o.feito <= o.n, `${onde}: objetivo passou do total`);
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

test('arrastar especial para qualquer lado estoura no destino, mesmo sem trio', () => {
  const m = new Motor(fase(Array(6).fill('......')), 33);
  const mov = m.mov;
  m.g[2][2].peca.esp = 'lv'; const id = m.g[2][2].peca.id;
  const r = m.trocar(2, 2, 2, 3); assert.ok(r.ok, 'troca aceita');
  assert.strictEqual(m.mov, mov - 1);
  const exp = r.passos.find((p) => p.tipo === 'explosao');
  assert.ok(exp.removidas.some((x) => x.id === id), 'a especial estourou');
  assert.ok(exp.removidas.filter((x) => x.c === 3).length >= 5, 'raio vertical na coluna de destino');
  invariantes(m, 'arrastar');
});

test('vidas: perde ao perder, volta com o tempo, presente enche', () => {
  const salvo = {}; const cofre = { carregar: () => null, gravar: (d) => { salvo.d = d; return true; } };
  const J = new CC.Jogador(cofre), t0 = 1e12, passo = CC.config.vidaMinutos * 60000;
  assert.strictEqual(J.vidas(t0), 5);
  J.perderVida(t0); J.perderVida(t0 + 1000);
  assert.strictEqual(J.vidas(t0 + 2000), 3);
  assert.strictEqual(J.vidas(t0 + passo + 10), 4);
  assert.ok(J.proximaVida(t0 + passo + 10) <= passo);
  assert.strictEqual(J.vidas(t0 + passo * 5), 5); assert.strictEqual(J.proximaVida(t0 + passo * 5), 0);
  for (let i = 0; i < 7; i++) J.perderVida(t0 + passo * 6);
  assert.strictEqual(J.vidas(t0 + passo * 6), 0);
  J.vitoria(5, 1, 100); assert.ok(J.vidas() >= 5, 'presente enche as vidas e a vitória dá mais uma');
});

test('tesouro aparece quando a casa fica limpa e conta no objetivo', () => {
  const m = new Motor(fase(['......', '......', '..t...', '......', '......', '......'], { objetivos: [{ tipo: 'tesouro' }] }), 9);
  assert.strictEqual(m.objetivo('tesouro').n, 1);
  const p = m.novoPasso('explosao', 1); m.atingir(p, 2, 2);
  assert.ok(m.completo(), 'tesouro achado'); assert.ok(p.camadas.some((c) => c.achou));
  const m2 = new Motor(fase(['......', '..k...', '......', '......', '......', '......'], { objetivos: [{ tipo: 'tesouro' }] }), 9);
  const p2 = m2.novoPasso('explosao', 1); m2.atingir(p2, 1, 2); assert.ok(!m2.completo(), 'cristal ainda tem uma camada');
  const p3 = m2.novoPasso('explosao', 1); m2.atingir(p3, 1, 2); assert.ok(m2.completo());
});

test('bichinho preso no gelo: combinação ao lado quebra o gelo e ele desce até o rodapé', () => {
  const m = new Motor(fase(['......', '......', '..p...', '......', '......', '......'], { objetivos: [{ tipo: 'estrela' }] }), 4);
  const o = m.objetivo('estrela'); assert.strictEqual(o.n, 1); assert.strictEqual(m.g[2][2].peca.tipo, 'estrela');
  assert.ok(!m.movel(m.g[2][2]), 'preso não se mexe');
  const p = m.novoPasso('explosao', 1); m.atingir(p, 2, 2); assert.strictEqual(m.g[2][2].gelo, 0);
  // abre caminho embaixo dele até o rodapé
  for (let r = 3; r < 6; r++) { const q = m.novoPasso('explosao', 1); m.atingir(q, r, 2); m.cair(); }
  m.resolver([]);
  let n = 0; for (let k = 0; k < 6 && !m.completo(); k++) { for (let r = 3; r < 6; r++) { const x = m.g[r][2]; if (x.peca && x.peca.tipo !== 'estrela') { const q = m.novoPasso('explosao', 1); m.atingir(q, r, 2); } } m.cair(); m.resolver([]); n++; }
  assert.ok(m.completo(), 'bichinho saiu pelo rodapé');
});

test('vidas passam de 5 ao vencer fases novas', () => {
  const J = new CC.Jogador({ carregar: () => null, gravar: () => true });
  J.vitoria(1, 1, 10); J.vitoria(2, 1, 10); assert.strictEqual(J.vidas(), 7);
  J.vitoria(2, 2, 20); assert.strictEqual(J.vidas(), 7, 'repetir fase não dá vida');
});

test('asteroide mira no gelo que prende o bichinho', () => {
  const m = new Motor(fase(['......', '......', '..p...', '......', '......', '......'], { objetivos: [{ tipo: 'estrela' }] }), 3);
  const p = m.novoPasso('explosao', 1);
  for (let i = 0; i < 10; i++) { const a = m.alvoCometa(p, 5, 5); assert.deepStrictEqual(a, [2, 2]); }
});

test('combinação ao lado quebra o gelo', () => {
  const m = new Motor(fase(['......', '......', '......', '......', '......', '......']), 8);
  m.g[2][3].gelo = 1;
  for (let c = 0; c < 3; c++) m.g[2][c].peca.cor = 0;
  m.g[2][3].peca.cor = 1; m.g[1][0].peca.cor = 2; m.g[1][1].peca.cor = 3; m.g[1][2].peca.cor = 2; m.g[3][0].peca.cor = 3; m.g[3][1].peca.cor = 2; m.g[3][2].peca.cor = 3;
  m.explodir(m.acharGrupos().filter((g) => g.cels.some(([r]) => r === 2)), 1);
  assert.strictEqual(m.g[2][3].gelo, 0);
});

test('fases geradas: sempre as mesmas, uma meta, sem repetir tipo seguido, tabuleiro jogável', () => {
  require(path.join(__dirname, '../jogo/js/nucleo/calibragem-geradas.js'));
  require(path.join(__dirname, '../jogo/js/nucleo/gerador.js'));
  CC.gerador.garantir(400);
  assert.ok(CC.fases.length >= 400 && CC.capitulos.length >= 40);
  const a = JSON.stringify(CC.gerador.gerarFase(57)), b = JSON.stringify(CC.gerador.gerarFase(57)); assert.strictEqual(a, b);
  let antes = null;
  for (const f of CC.fases.slice(30)) {
    assert.strictEqual(f.objetivos.length, 1, `fase ${f.n}`);
    const t = f.objetivos[0].tipo; assert.notStrictEqual(t, antes, `fase ${f.n} repete o tipo da anterior`); antes = t;
    assert.ok(f.movimentos >= 18 && f.movimentos <= 64, `fase ${f.n}: ${f.movimentos} movimentos`);
    assert.ok(!f.mapa[0].includes('b') && !f.mapa[0].includes('B') && !f.mapa[0].includes('X'), `fase ${f.n}: linha de cima livre`);
    f.mapa.forEach((l) => assert.strictEqual(l, l.split('').reverse().join(''), `fase ${f.n}: simétrica`));
    const m = new Motor(f, 11); assert.ok(m.temJogada(), `fase ${f.n} sem jogada`); assert.ok(m.objetivos[0].n > 0, `fase ${f.n} meta vazia`);
  }
});

test('no fim da fase todos os especiais estouram e os pontos contam', () => {
  for (let s = 1; s <= 15; s++) {
    const m = new Motor(fase(['........', '........', '........', '........', '........', '........', '........', '........'], { movimentos: 12 }), s * 31);
    let k = 0; const tipos = ['lh', 'lv', 'bomba', 'cometa', 'prisma'];
    m.cada((x) => { if (x.peca && x.peca.tipo === 'joia' && k < 8 && m.sorte.int(6) === 0) { x.peca.esp = tipos[k % 5]; if (x.peca.esp === 'prisma') x.peca.cor = -1; k++; } });
    const antes = m.pontos; m.bonusFinal();
    assert.strictEqual(m.especiaisNoTabuleiro().length, 0, `semente ${s}: sobrou especial`);
    assert.strictEqual(m.mov, 0); assert.ok(m.pontos > antes);
    invariantes(m, `faxina ${s}`);
  }
});
