/* Ajustes gerais do jogo. A versão daqui vira o versionName/versionCode do APK (android/app/build.gradle). */
(function (CC) {
  'use strict';
  CC.config = {
    versao: '1.7.2',
    /* Aviso de versão nova no app Android: confere a última versão publicada no GitHub (releases). */
    atualizacao: { repo: 'HugoDalboni/astrogemas', arquivo: 'astrogemas.apk', intervaloHoras: 12 },
    /* Reforços com que o jogador começa. Usar um reforço e perder a fase devolve o reforço. */
    reforcosIniciais: { martelo: 3, troca: 3, embaralhar: 3 },
    /* Presente fixo (mostrado no mapa antes): a cada 5 fases concluídas pela primeira vez, +1 de cada reforço. */
    presenteACada: 5,
    vidasMax: 5,          // vidas cheias
    vidaMinutos: 30,      // abaixo de vidasMax, uma vida volta sozinha a cada tanto tempo
    vidaMovimentos: 10,   // movimentos ganhos ao gastar uma vida para continuar a partida
    vidasLimite: 99,
    /* Ajuda do céu: depois de perder 3 vezes seguidas a mesma fase, dá para continuar com +5 movimentos, de graça. */
    ajudaDepoisDe: 3, ajudaMovimentos: 5,
    /* Tempo parado (ms) até o jogo mostrar uma dica. */
    dicaDepoisDe: 6000
  };
  if (typeof module !== 'undefined') module.exports = CC;
})(globalThis.CC = globalThis.CC || {});
