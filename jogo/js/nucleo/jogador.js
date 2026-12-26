/* Progresso do jogador: estrelas por fase, reforços, derrotas seguidas e ajustes. Sem vidas e sem moedas. */
(function (CC) {
  'use strict';
  const novo = () => ({
    v: 1, fases: {}, reforcos: Object.assign({}, CC.config.reforcosIniciais), derrotas: {}, presentes: {},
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
      let presente = null;
      if (primeira && this.temPresente(n) && !this.d.presentes[n]) {
        presente = { martelo: 1, troca: 1, embaralhar: 1 };
        for (const k in presente) this.d.reforcos[k] = (this.d.reforcos[k] || 0) + presente[k];
        this.d.presentes[n] = true;
      }
      this.salvar(); return presente;
    }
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
