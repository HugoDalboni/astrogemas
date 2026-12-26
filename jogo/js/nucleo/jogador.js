/* Progresso do jogador: estrelas por fase, vidas, reforços, derrotas seguidas e ajustes. Sem moedas e sem compras. */
(function (CC) {
  'use strict';
  const novo = () => ({
    v: 1, fases: {}, reforcos: Object.assign({}, CC.config.reforcosIniciais), derrotas: {}, presentes: {}, vidas: { n: CC.config.vidasMax, desde: 0 },
    ajustes: { som: true, musica: true, vibrar: true, tremor: true }, vistos: {}, visto: { atualizacao: 0 }
  });
  class Jogador {
    constructor(cofre) {
      this.cofre = cofre || new CC.Cofre();
      const d = this.cofre.carregar();
      this.d = Object.assign(novo(), d || {});
      this.d.ajustes = Object.assign(novo().ajustes, this.d.ajustes);
    }
    salvar() { return this.cofre.gravar(this.d); }
    fase(n) { return this.d.fases[n] || null; }
    estrelas(n) { const f = this.fase(n); return f ? f.estrelas : 0; }
    liberada(n) { return n === 1 || !!this.fase(n - 1); }
    atual() { let n = 1; while (CC.fases[n - 1] && this.fase(n)) n++; return Math.min(n, CC.fases.length); }
    totalEstrelas() { return Object.values(this.d.fases).reduce((s, f) => s + f.estrelas, 0); }
    temPresente(n) { return n % CC.config.presenteACada === 0; }
    /* Registra vitória. Devolve o presente ganho agora (só na primeira vez), ou null. */
    vitoria(n, estrelas, pontos) {
      const f = this.fase(n), primeira = !f;
      this.d.fases[n] = { estrelas: Math.max(estrelas, f ? f.estrelas : 0), pontos: Math.max(pontos, f ? f.pontos : 0) };
      this.d.derrotas[n] = 0;
      if (primeira) this.ganharVida(1);
      let presente = null;
      if (primeira && this.temPresente(n) && !this.d.presentes[n]) {
        presente = { martelo: 1, troca: 1, embaralhar: 1 };
        for (const k in presente) this.d.reforcos[k] = (this.d.reforcos[k] || 0) + presente[k];
        this.d.presentes[n] = true;
        if (this.vidas() < CC.config.vidasMax) this.d.vidas = { n: CC.config.vidasMax, desde: 0 };   // presente também enche as vidas
      }
      this.salvar(); return presente;
    }
    /* Vidas: gastar uma dá mais movimentos para continuar a partida. Ganha uma a cada fase nova vencida;
       abaixo de vidasMax, uma volta sozinha a cada vidaMinutos. Dá para juntar mais que vidasMax. */
    vidas(agora) {
      const V = this.d.vidas, max = CC.config.vidasMax, passo = CC.config.vidaMinutos * 60000; agora = agora || Date.now();
      if (V.n >= max) { V.desde = 0; return V.n; }   // pode ter mais que o máximo (ganhas vencendo fases)
      if (!V.desde || V.desde > agora) V.desde = agora;
      const ganhas = Math.floor((agora - V.desde) / passo);
      if (ganhas > 0) { V.n = Math.min(max, V.n + ganhas); V.desde = V.n >= max ? 0 : V.desde + ganhas * passo; this.salvar(); }
      return V.n;
    }
    /* Milissegundos até a próxima vida (0 se estiver cheio). */
    proximaVida(agora) { agora = agora || Date.now(); if (this.vidas(agora) >= CC.config.vidasMax) return 0; return this.d.vidas.desde + CC.config.vidaMinutos * 60000 - agora; }
    perderVida(agora) { const n = this.vidas(agora); if (n <= 0) return 0; if (n >= CC.config.vidasMax) this.d.vidas.desde = agora || Date.now(); this.d.vidas.n = n - 1; this.salvar(); return n - 1; }
    ganharVida(k, agora) { const n = this.vidas(agora); this.d.vidas.n = Math.min(CC.config.vidasLimite, n + (k || 1)); if (this.d.vidas.n >= CC.config.vidasMax) this.d.vidas.desde = 0; this.salvar(); return this.d.vidas.n; }
    derrota(n) { this.d.derrotas[n] = (this.d.derrotas[n] || 0) + 1; this.salvar(); return this.d.derrotas[n]; }
    derrotasSeguidas(n) { return this.d.derrotas[n] || 0; }
    usar(k) { if ((this.d.reforcos[k] || 0) <= 0) return false; this.d.reforcos[k]--; this.salvar(); return true; }
    devolver(usados) { for (const k in usados) this.d.reforcos[k] = (this.d.reforcos[k] || 0) + usados[k]; this.salvar(); }
    ajuste(k, v) { if (v !== undefined) { this.d.ajustes[k] = v; this.salvar(); } return this.d.ajustes[k]; }
    viu(k) { if (this.d.vistos[k]) return true; this.d.vistos[k] = true; this.salvar(); return false; }
    apagar() { this.d = novo(); this.salvar(); }
  }
  CC.Jogador = Jogador;
  if (typeof module !== 'undefined') module.exports = CC;
})(globalThis.CC = globalThis.CC || {});
