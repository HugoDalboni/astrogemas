/* Ponto de partida: carrega o progresso, liga o céu do fundo e abre a tela inicial. */
(function (CC) {
  'use strict';
  CC.jogador = new CC.Jogador();
  /* fases geradas: sempre um capítulo à frente de onde o jogador está */
  if (CC.gerador) { let a; do { a = CC.jogador.atual(); CC.gerador.garantir(a + 10); } while (CC.jogador.atual() !== a); }
  CC.ceu.iniciar(document.getElementById('ceu'));
  const abrir = () => CC.ui.mostrar('inicio');
  if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(abrir); else abrir();
  /* Prepara os ícones das janelas aos poucos, depois que a tela inicial abriu, para elas abrirem na hora. */
  const lista = [['cor', 0], ['cor', 1], ['cor', 2], ['cor', 3], ['cor', 4], ['cor', 5], ['nuvem'], ['gelo'], ['bloco'], ['estrela'], ['tesouro'], ['nave', 0], ['especial'], ['lh', 2], ['cometa', 3], ['bomba', 1], ['prisma', 0]];
  const aquecer = () => { const x = lista.shift(); if (!x) return; CC.telas.ic(x[0], x[1]); setTimeout(aquecer, 60); };
  setTimeout(aquecer, 1500);
  /* O som só pode começar depois do primeiro toque (regra dos navegadores). */
  addEventListener('pointerdown', () => CC.som.iniciar(), { once: true, capture: true });
})(globalThis.CC = globalThis.CC || {});
