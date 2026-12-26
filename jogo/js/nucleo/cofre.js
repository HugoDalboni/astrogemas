/* Salvamento local com proteção contra encerramento inesperado (mesmo modelo do Cruzalume).
   Duas gavetas (A e B) em rodízio, cada uma com número de série e soma de verificação.
   No Android grava pela ponte nativa (SharedPreferences.commit); no navegador, em localStorage. */
(function (CC) {
  'use strict';
  const PREFIXO = 'astrogemas.';
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  function discoPadrao() {
    const n = globalThis.AstroNativo;
    if (n && n.ler) return { ler: (k) => n.ler(PREFIXO + k) || null, gravar: (k, v) => n.gravar(PREFIXO + k, v) };
    return {
      ler: (k) => { try { return localStorage.getItem(PREFIXO + k); } catch (e) { return null; } },
      gravar: (k, v) => { try { localStorage.setItem(PREFIXO + k, v); return true; } catch (e) { return false; } }
    };
  }
  class Cofre {
    constructor(disco) { this.disco = disco || discoPadrao(); this.serie = 0; }
    abrir(txt) { try { const g = JSON.parse(txt); return g && hash(g.d) === g.h ? { n: g.n, dados: JSON.parse(g.d) } : null; } catch (e) { return null; } }
    carregar() {
      const v = ['A', 'B'].map((g) => this.abrir(this.disco.ler(g))).filter(Boolean).sort((a, b) => b.n - a.n);
      if (!v.length) return null; this.serie = v[0].n; return v[0].dados;
    }
    gravar(dados) {
      const d = JSON.stringify(dados), n = this.serie + 1;
      const ok = this.disco.gravar(n % 2 ? 'A' : 'B', JSON.stringify({ n, h: hash(d), d }));
      if (ok !== false) this.serie = n; return ok !== false;
    }
  }
  CC.Cofre = Cofre; CC.hash = hash;
  if (typeof module !== 'undefined') module.exports = CC;
})(globalThis.CC = globalThis.CC || {});
