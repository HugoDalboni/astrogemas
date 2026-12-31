/* Gerador de fases a partir da 31: cria capítulos novos de 10 fases conforme o jogador avança.
   Mesma semente para todo mundo: a fase 57 é sempre a mesma.
   Regras (as mesmas das fases feitas à mão):
   - uma meta por fase; cada capítulo passa por todos os tipos e nunca repete o mesmo tipo seguido;
   - mapas simétricos; os obstáculos combinam com a meta e nunca trancam o tabuleiro
     (linha de cima sempre livre, no máximo 5 casas fixas por linha, sem buracos no meio em fase de bichinhos);
   - nada que volte ou se espalhe; dificuldade sobe aos poucos e a cada 10 fases vem uma difícil;
   - movimentos vêm de calibragem-geradas.js (o robô jogou cada fase); depois dela, de uma conta tirada desses testes. */
(function (CC) {
  'use strict';
  const MANUAIS = 30, POR_CAP = 10;
  const TIPOS = ['cor', 'nuvem', 'estrela', 'gelo', 'tesouro', 'bloco', 'especial'];

  function sorteio(semente) {
    let s = semente >>> 0;
    const prox = () => { s = (s + 0x6D2B79F5) | 0; let t = s; t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    return { prox, int: (n) => Math.floor(prox() * n), um: (l) => l[Math.floor(prox() * l.length)], entre: (a, b) => a + Math.floor(prox() * (b - a + 1)) };
  }

  /* ---------- capítulos ---------- */
  const NOMES_A = ['Nebulosa', 'Aglomerado', 'Cinturão', 'Galáxia', 'Constelação', 'Quasar', 'Pulsar', 'Mar de Estrelas', 'Anel', 'Véu'];
  const NOMES_B = ['de Safira', 'Esmeralda', 'Dourado', 'Boreal', 'das Brumas', 'Ametista', 'de Rubi', 'Polar', 'de Opala', 'Cristalino', 'das Marés', 'de Topázio'];
  const FRASES = ['Joias perdidas entre as estrelas.', 'O céu fica mais cheio de desafios.', 'Cada fase pede uma coisa diferente.',
    'Gelo, cristal e tesouros pelo caminho.', 'Os bichinhos contam com você.', 'Um setor novo para explorar.'];
  const CEUS = ['aurora', 'nebulosa', 'galaxia'];
  function capitulo(ci) {
    const r = sorteio(ci * 2654435761 + 97);
    const nome = r.um(NOMES_A) + ' ' + r.um(NOMES_B);
    return { nome, ceu: CEUS[ci % 3], descricao: `Setor ${ci + 1}. ${r.um(FRASES)}`, gerado: true };
  }
  /* ordem das metas no capítulo: os 7 tipos embaralhados + 3 extras, sem repetir vizinho */
  const memo = {};
  function metasDoCapitulo(ci) {
    if (memo[ci]) return memo[ci];
    const r = sorteio(ci * 40503 + 7), ultimoAntes = ci > 3 ? metasDoCapitulo(ci - 1)[POR_CAP - 1] : null;
    for (let tent = 0; tent < 80; tent++) {
      const l = TIPOS.slice();
      for (let i = l.length - 1; i > 0; i--) { const j = r.int(i + 1); [l[i], l[j]] = [l[j], l[i]]; }
      while (l.length < POR_CAP) l.splice(r.int(l.length + 1), 0, r.um(TIPOS));
      if (l.every((t, i) => !i || t !== l[i - 1]) && l[0] !== ultimoAntes) return (memo[ci] = l);
    }
    return (memo[ci] = TIPOS.concat(['cor', 'nuvem', 'estrela']));
  }

  /* ---------- formatos (metade esquerda; a direita é espelho) ---------- */
  const FORMAS = [
    { m: ['....', '....', '....', '....', '....', '....', '....', '....'], meio: false },
    { m: ['  ..', ' ...', '....', '....', '....', '....', ' ...', '  ..'], meio: false },
    { m: [' ...', '....', '....', '....', '....', '....', '....', '....'], meio: false },
    { m: ['....', '....', '... ', '..  ', '..  ', '... ', '....', '....'], meio: true },
    { m: ['....', '....', '....', '.. .', '.. .', '....', '....', '....'], meio: true },
    { m: [' ...', '....', '....', '....', '....', '....', '....', ' ...'], meio: false },
    { m: ['....', '....', '....', '....', '....', '....', '....', '....', '....'], meio: false },
    { m: ['.. .', '....', '....', '....', '....', '....', '....', '....'], meio: false },
    { m: ['  ..', '  ..', '....', '....', '....', '....', '  ..', '  ..'], meio: true }
  ];
  const espelhar = (l) => l + l.split('').reverse().join('');

  function gerarFase(n) {
    const k = n - MANUAIS, ci = Math.floor((n - 1) / POR_CAP), r = sorteio(n * 2246822519 + 31337);
    const nivel = Math.min(1, (k - 1) / 70), dificil = n % POR_CAP === 0;
    const tipo = metasDoCapitulo(ci)[(n - 1) % POR_CAP];
    const opcoes = FORMAS.filter((f) => !(tipo === 'estrela' && f.meio));
    const forma = r.um(opcoes), H = forma.m.length;
    /* grade com metades; marcamos só a metade esquerda e espelhamos no fim */
    const g = forma.m.map((l) => l.split(''));
    const livres = [];
    g.forEach((l, y) => l.forEach((ch, x) => { if (ch === '.' && y > 0) livres.push([y, x]); }));
    const fixosNaLinha = (y) => g[y].filter((ch) => 'bBXkgGpP'.includes(ch)).length * 2;
    const pode = (y, x, fixo) => g[y][x] === '.' && y > 0 && (!fixo || fixosNaLinha(y) + 2 <= 5);
    const espalhar = (qtd, escolher, fixo, filtro) => {
      const lista = livres.filter(([y, x]) => !filtro || filtro(y, x)); if (!lista.length) return;
      for (let i = 0, feitos = 0; i < 200 && feitos < qtd; i++) {
        const [y, x] = r.um(lista); if (!pode(y, x, fixo)) continue;
        g[y][x] = escolher(y, x); feitos++;
      }
    };
    const camada2 = (p) => r.prox() < p;
    const forte = dificil ? 0.25 : 0;
    const objetivo = { tipo };
    let cores = 5, estrelasNaTela;
    if (tipo === 'cor') {
      objetivo.cor = r.int(5); objetivo.n = 28 + Math.round(nivel * 18 + r.int(8) + (dificil ? 6 : 0));
      if (nivel > 0.4 && r.prox() < 0.3) { cores = 6; objetivo.n -= 12; }
      espalhar(r.entre(1, 2 + Math.round(nivel * 3)), () => (camada2(nivel * 0.7) ? 'B' : 'b'), true);
    } else if (tipo === 'especial') {
      objetivo.n = 4 + Math.round(nivel * 4) + (dificil ? 2 : 0);
      espalhar(r.entre(2, 6), () => (camada2(nivel * 0.6) ? 'G' : 'g'), true);
    } else if (tipo === 'nuvem') {
      const desde = Math.max(1, Math.round(H * (0.5 - nivel * 0.35 - forte)));
      for (let y = desde; y < H; y++) for (let x = 0; x < 4; x++) if (g[y][x] === '.') g[y][x] = camada2(0.15 + nivel * 0.45 + forte) && y > desde ? 'N' : 'n';
      espalhar(r.entre(0, 3), () => 'b', true, (y) => y < desde);
    } else if (tipo === 'gelo') {
      espalhar(r.entre(4, 6 + Math.round(nivel * 4)), () => (camada2(0.15 + nivel * 0.35 + forte) ? 'G' : 'g'), true);
    } else if (tipo === 'bloco') {
      espalhar(r.entre(3, 4 + Math.round(nivel * 3)) - (forma.meio ? 1 : 0), () => (camada2(0.25 + nivel * 0.35 + forte) ? (nivel > 0.6 && camada2(0.3) ? 'X' : 'B') : 'b'), true, (y) => y >= 2);
    } else if (tipo === 'tesouro') {
      const qtd = r.entre(2, 3 + Math.round(nivel * 3)) + (dificil ? 1 : 0);
      espalhar(qtd, () => (camada2(0.35) ? 'k' : camada2(0.3 + nivel * 0.4 + forte) ? 'T' : 't'), false, (y) => y >= 2);
      if (r.prox() < 0.5 + nivel * 0.3) espalhar(r.entre(3, 8), () => 'n', false);
    } else if (tipo === 'estrela') {
      const presos = r.prox() < 0.5 ? r.entre(1, 1 + Math.round(nivel * 1.5)) : 0;
      espalhar(presos, () => (camada2(nivel * 0.6 + forte) ? 'P' : 'p'), true, (y) => y >= 1 && y < H - 2);
      const soltos = r.entre(1, 2 + Math.round(nivel)) - (presos ? 1 : 0);
      objetivo.n = presos * 2 + Math.max(1, soltos);
      estrelasNaTela = objetivo.n - presos * 2 >= 2 && nivel > 0.3 ? 2 : 1;
      espalhar(r.entre(0, 2 + Math.round(nivel * 3)), () => 'g', true, (y) => y >= 2 && y < H - 1);
    }
    const mapa = g.map((l) => espelhar(l.join('')));
    const f = { mapa, cores, objetivos: [objetivo], gerada: true };
    if (dificil) f.dificil = true;
    if (estrelasNaTela) f.estrelasNaTela = estrelasNaTela;
    return f;
  }

  /* movimentos e estrelas: tabela calibrada com o robô; depois dela, uma estimativa pela meta */
  function calibrar(f, n) {
    const tab = CC.CALIBRAGEM_GERADA || [], c = tab[n - MANUAIS - 1];
    if (c) return { movimentos: c[0], estrelas: [0, c[1], c[2]] };
    /* conta tirada da calibragem das fases 31 a 230 (movimentos por unidade da meta, com folga; pontos medianos das estrelas) */
    const m = new CC.Motor(Object.assign({ movimentos: 99 }, f), 1), o = m.objetivos[0];
    const C = { cor: [0.87, 7600, 10500], nuvem: [0.53, 9700, 13300], gelo: [1.5, 6100, 9100], bloco: [2.3, 5500, 7300], tesouro: [4.5, 9200, 12000], especial: [3.6, 7200, 9700], estrela: [9, 10200, 13600] }[o.tipo] || [1, 6000, 8000];
    const mov = Math.max(18, Math.ceil(o.n * C[0])) + (f.dificil ? 4 : 0);
    return { movimentos: Math.min(60, mov), estrelas: [0, C[1], C[2]] };
  }

  /* garante que CC.fases tenha pelo menos até a fase n (completando o capítulo) */
  function garantir(n) {
    const alvo = Math.ceil(n / POR_CAP) * POR_CAP;
    while (CC.fases.length < alvo) {
      const num = CC.fases.length + 1, ci = Math.floor((num - 1) / POR_CAP);
      if (!CC.capitulos[ci]) CC.capitulos[ci] = capitulo(ci);
      const base = gerarFase(num);
      CC.fases.push(Object.assign({ n: num, capitulo: ci }, base, calibrar(base, num)));
    }
    return CC.fases;
  }

  CC.gerador = { gerarFase, garantir, capitulo, metasDoCapitulo, MANUAIS };
  if (typeof module !== 'undefined') module.exports = CC;
})(globalThis.CC = globalThis.CC || {});
