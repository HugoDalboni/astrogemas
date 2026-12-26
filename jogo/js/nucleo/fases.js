/* Fases da primeira versão: 3 capítulos de 10. Legenda do mapa em motor.js.
   Cores das joias: 0 azul (diamante), 1 rosa (hexágono), 2 dourada (gota), 3 verde (triângulo), 4 violeta (redonda), 5 coral (quadrada).
   Objetivos: cor (cor, n), especial (n: estourar joias especiais), nuvem, gelo, bloco, estrela (n). Toda fase tem um objetivo concreto.
   "estrelas" = pontos para 2 e 3 estrelas (vencer já dá 1). "movimentos" e estrelas foram calibrados com o robô de testes/robo.js. */
(function (CC) {
  'use strict';
  const C8 = '........';
  const cheio = (n) => Array(n).fill(C8);

  const capitulos = [
    { nome: 'Aurora', ceu: 'aurora', descricao: 'O céu acorda: aprenda a juntar cristais.' },
    { nome: 'Nebulosa', ceu: 'nebulosa', descricao: 'Gelo e cristal bruto no caminho.' },
    { nome: 'Via Láctea', ceu: 'galaxia', descricao: 'Tudo junto, no coração da galáxia.' }
  ];

  const f = [
    /* ---------- Aurora ---------- */
    { mapa: cheio(8), cores: 5, objetivos: [{ tipo: 'cor', cor: 3, n: 20 }], ensina: 'troca' },
    { mapa: cheio(8), cores: 5, objetivos: [{ tipo: 'cor', cor: 0, n: 40 }], ensina: 'cor' },
    { mapa: ['  ....  ', ' ...... ', C8, C8, C8, C8, ' ...... ', '  ....  '], cores: 5, objetivos: [{ tipo: 'especial', n: 4 }], ensina: 'especiais' },
    { mapa: ['nnnnnnnn', 'nnnnnnnn', 'nnnnnnnn', 'nnnnnnnn', 'nnnnnnnn', 'nnnnnnnn', 'nnnnnnnn', 'nnnnnnnn'], cores: 5, objetivos: [{ tipo: 'nuvem' }], ensina: 'nuvem' },
    { mapa: cheio(9), cores: 5, objetivos: [{ tipo: 'cor', cor: 1, n: 50 }, { tipo: 'especial', n: 3 }] },
    { mapa: ['nnnnnnnn', 'nnnnnnnn', 'nnNNNNnn', 'nnNNNNnn', 'nnNNNNnn', 'nnNNNNnn', 'nnnnnnnn', 'nnnnnnnn'], cores: 5, objetivos: [{ tipo: 'nuvem' }] },
    { mapa: cheio(8), cores: 5, objetivos: [{ tipo: 'estrela', n: 2 }], ensina: 'estrela' },
    { mapa: ['   ..   ', '  ....  ', ' ...... ', C8, C8, C8, ' ...... ', '  ....  ', '   ..   '], cores: 5, objetivos: [{ tipo: 'cor', cor: 4, n: 50 }] },
    { mapa: [C8, C8, C8, 'nnnnnnnn', 'nnnnnnnn', 'nnnnnnnn', 'NNNNNNNN', 'NNNNNNNN'], cores: 5, objetivos: [{ tipo: 'nuvem' }, { tipo: 'estrela', n: 2 }] },
    { mapa: ['NNNNNNNN', 'NNNNNNNN', 'NNnnnnNN', 'NNnnnnNN', 'NNnnnnNN', 'NNnnnnNN', 'NNNNNNNN', 'NNNNNNNN'], cores: 5, objetivos: [{ tipo: 'nuvem' }], dificil: true },

    /* ---------- Nebulosa ---------- */
    { mapa: [C8, 'G.g..g.G', '.g.GG.g.', 'g.g..g.g', 'g.g..g.g', '.g.GG.g.', 'G.g..g.G', C8], cores: 5, objetivos: [{ tipo: 'gelo' }], ensina: 'gelo' },
    { mapa: [C8, 'G.G.G.G.', '.G.G.G.G', C8, C8, C8, 'g.g.g.g.', '.g.g.g.g'], cores: 5, objetivos: [{ tipo: 'gelo' }, { tipo: 'cor', cor: 3, n: 30 }] },
    { mapa: [C8, 'bb.bb.bb', 'BB.BB.BB', C8, 'b.b..b.b', 'B.BXXB.B', C8, C8], cores: 5, objetivos: [{ tipo: 'bloco' }], ensina: 'bloco' },
    { mapa: ['nnnnnnnn', 'nb....bn', 'nbNNNNbn', 'nbNNNNbn', 'nbNNNNbn', 'nbNNNNbn', 'nBBBBBBn', 'nnnnnnnn'], cores: 5, objetivos: [{ tipo: 'nuvem' }, { tipo: 'bloco' }] },
    { mapa: [C8, C8, C8, '..GGGG..', C8, C8, C8, C8], cores: 5, objetivos: [{ tipo: 'estrela', n: 3 }, { tipo: 'gelo' }], estrelasNaTela: 2 },
    { mapa: ['  ....  ', '  ....  ', C8, C8, C8, C8, '  ....  ', '  ....  '], cores: 6, objetivos: [{ tipo: 'cor', cor: 2, n: 35 }] },
    { mapa: ['G......G', '.G....G.', '..G..G..', '...GG...', '...GG...', '..G..G..', '.G....G.', 'G......G'], cores: 5, objetivos: [{ tipo: 'gelo' }, { tipo: 'especial', n: 5 }] },
    { mapa: [C8, 'BB.BB.BB', 'nnnnnnnn', 'nnnnnnnn', 'NNNNNNNN', 'nnnnnnnn', 'nnnnnnnn', C8], cores: 5, objetivos: [{ tipo: 'nuvem' }, { tipo: 'bloco' }] },
    { mapa: [C8, C8, '..b..b..', '..B..B..', C8, C8, C8, C8], cores: 5, objetivos: [{ tipo: 'estrela', n: 3 }, { tipo: 'bloco' }], estrelasNaTela: 2 },
    { mapa: ['nnnnnnnn', 'nBBnnBBn', 'nGNNNNGn', 'nnNNNNnn', 'nnNNNNnn', 'nGNNNNGn', 'nBBnnBBn', 'nnnnnnnn'], cores: 5, objetivos: [{ tipo: 'nuvem' }, { tipo: 'gelo' }, { tipo: 'bloco' }], dificil: true },

    /* ---------- Via Láctea ---------- */
    { mapa: ['nnn  nnn', 'nnn  nnn', 'nnnnnnnn', 'nnNNNNnn', 'nnNNNNnn', 'nnnnnnnn', 'nnn  nnn', 'nnn  nnn'], cores: 5, objetivos: [{ tipo: 'nuvem' }] },
    { mapa: cheio(8), cores: 5, objetivos: [{ tipo: 'estrela', n: 3 }, { tipo: 'cor', cor: 4, n: 30 }], estrelasNaTela: 2 },
    { mapa: [C8, '.X.XX.X.', 'X.X..X.X', 'B.B..B.B', '.B.BB.B.', '.b.bb.b.', 'b.b..b.b', C8], cores: 5, objetivos: [{ tipo: 'bloco' }] },
    { mapa: [C8, 'GgGgGgGg', 'gGgGgGgG', C8, C8, C8, C8, C8], cores: 5, objetivos: [{ tipo: 'gelo' }, { tipo: 'estrela', n: 2 }] },
    { mapa: [C8, C8, 'b.b..b.b', 'NNNNNNNN', 'NNNNNNNN', 'nnnnnnnn', 'nnnnnnnn', 'nnnnnnnn'], cores: 5, objetivos: [{ tipo: 'nuvem' }, { tipo: 'bloco' }] },
    { mapa: [' ...... ', C8, C8, C8, C8, C8, C8, ' ...... '], cores: 6, objetivos: [{ tipo: 'cor', cor: 0, n: 30 }, { tipo: 'especial', n: 4 }] },
    { mapa: ['.. .. ..', 'nnnnnnnn', 'nnnnnnnn', 'nNN..NNn', 'nNN..NNn', 'nnnnnnnn', 'nnnnnnnn', '.. .. ..'], cores: 5, objetivos: [{ tipo: 'nuvem' }, { tipo: 'estrela', n: 2 }] },
    { mapa: ['nnnnnnnn', 'BnBnnBnB', 'nnnnnnnn', 'nGGnnGGn', 'nnnnnnnn', 'NnNNNNnN', 'NNNNNNNN', 'NNNNNNNN'], cores: 5, objetivos: [{ tipo: 'nuvem' }, { tipo: 'gelo' }, { tipo: 'bloco' }] },
    { mapa: ['   ..   ', '  ....  ', ' ...... ', C8, C8, C8, C8, C8], cores: 5, objetivos: [{ tipo: 'estrela', n: 4 }], estrelasNaTela: 2 },
    { mapa: ['XnnnnnnX', 'nBnNNnBn', 'nnGNNGnn', 'nNNNNNNn', 'nNNNNNNn', 'nnGNNGnn', 'nBnNNnBn', 'XnnnnnnX'], cores: 5, objetivos: [{ tipo: 'nuvem' }, { tipo: 'gelo' }, { tipo: 'bloco' }], dificil: true }
  ];

  /* Movimentos e pontos das estrelas vêm de calibragem.js, gerado por testes/calibrar.js. */
  const cal = CC.CALIBRAGEM || [];
  const fases = f.map((x, i) => Object.assign({ n: i + 1, capitulo: Math.floor(i / 10) }, x,
    cal[i] ? { movimentos: cal[i][0], estrelas: [0, cal[i][1], cal[i][2]] } : { estrelas: [0, 4000 + i * 300, 7000 + i * 500] }));
  CC.capitulos = capitulos; CC.fases = fases;
  if (typeof module !== 'undefined') module.exports = CC;
})(globalThis.CC = globalThis.CC || {});
