# Astrogemas

Jogo de combinar joias (estilo "três em linha") para Android, original, 100% offline e feito em HTML/JS. Troque joias vizinhas para formar linhas de 3 ou mais, crie joias especiais e cumpra os objetivos de cada fase. São 30 fases em 3 capítulos (Aurora, Nebulosa e Via Láctea).

## Jogo justo (as regras que guiam o projeto)
- **Vidas sem compras.** Acabaram os movimentos? Gaste 1 vida para ganhar +10 e continuar, ou desista. Ganha 1 vida por fase nova vencida e elas voltam com o tempo.
- **Nenhum obstáculo volta.** Gelo, nuvem e cristal bruto só diminuem; não existe peça que se regenera ou se espalha.
- **Sorteio honesto.** As peças novas caem por sorteio uniforme; não há ajuste escondido de dificuldade. Se o tabuleiro ficar sem jogada, ele é embaralhado de graça.
- **Ajuda do céu.** Depois de 3 derrotas seguidas na mesma fase, o jogo oferece continuar com +5 movimentos, de graça.
- **Reforços só são gastos quando você vence.** Perder, recomeçar ou sair devolve o martelo, a troca livre e o embaralhar usados. A cada 5 fases concluídas, +1 de cada (o presente aparece no mapa antes).
- **Sem anúncios, sem compras, sem moeda.**

## Como se joga
| Formação | Especial | O que faz |
|---|---|---|
| 4 em linha | Estrela cadente | limpa a linha ou a coluna |
| Quadrado 2x2 | Asteroide | voa até um obstáculo ou objetivo |
| L ou T | Sol | explode tudo em volta (alcance 2) |
| 5 em linha | Buraco negro | suga todas as joias de uma cor |

Trocar dois especiais entre si faz uma combinação maior (estrela cadente + estrela cadente = cruz, estrela cadente + sol = cruz larga, sol + sol = explosão grande, asteroide + especial = o asteroide leva o especial, buraco negro + especial = todas as joias da cor viram aquele especial, buraco negro + buraco negro = limpa o tabuleiro).

Tocar numa joia especial também faz ela estourar na hora, gastando um movimento. Arrastar uma especial para qualquer lado faz ela estourar na casa de destino, mesmo sem formar trio.

Vidas: começa com 5. Quando os movimentos acabam sem cumprir o objetivo, dá para gastar 1 vida e ganhar +10 movimentos na mesma partida, ou desistir; sem vidas, a fase recomeça. Ganha 1 vida a cada fase nova vencida (dá para juntar mais de 5); abaixo de 5, uma volta sozinha a cada 30 minutos, e as vidas enchem a cada 5 fases novas. Não há compra de vidas.

Uma meta por fase, variando de fase para fase. Movimentos que sobram no fim viram especiais que estouram sozinhos. Tipos de meta: juntar joias de uma cor, estourar especiais, limpar nuvens, quebrar gelo e cristal bruto, achar tesouros escondidos sob nuvens e cristais (t, T, k no mapa) e levar bichinhos até o rodapé, alguns presos no gelo (p, P no mapa). Toda fase tem um objetivo concreto (juntar joias, estourar especiais, limpar nuvens, gelo ou cristal, ou trazer estrelas cadentes), mostrado num quadro no começo da fase.

Objetivos de fase: pontos, juntar joias de uma cor, limpar nuvens, quebrar gelo, quebrar cristal bruto e trazer estrelas cadentes até embaixo.

## Rodar no computador
Abra `jogo/index.html` no Chrome. Não precisa de servidor nem de instalação. Para simular um celular: F12 e depois Ctrl+Shift+M.

## Testes e calibragem
- `node --test testes/motor.test.js`: regras (especiais, combinações, obstáculos, estrelas cadentes, partidas inteiras em todas as fases).
- `node testes/robo.js 20`: um robô joga cada fase 20 vezes e mostra a taxa de vitória.
- `node testes/calibrar.js 32`: acha o número de movimentos de cada fase e os pontos das estrelas, e grava `jogo/js/nucleo/calibragem.js`. O alvo é o robô vencer 95% nas 3 primeiras fases, 50% nas difíceis e 75% nas outras; depois entra uma folga de 2 movimentos (3 nas difíceis) a favor do jogador.

## Criar fases
As fases ficam em `jogo/js/nucleo/fases.js`. Cada uma tem um mapa (uma letra por casa), o número de cores e os objetivos:
```
{ mapa: ['........', '..nnnn..', ...], cores: 5, objetivos: [{ tipo: 'nuvem' }] }
```
Letras do mapa: espaço = sem casa, `.` = normal, `n`/`N` = nuvem com 1/2 camadas, `g`/`G` = gelo com 1/2 camadas, `b`/`B`/`X` = cristal bruto com 1/2/3 camadas.
Objetivos: `pontos` (n), `cor` (cor, n), `nuvem`, `gelo`, `bloco`, `estrela` (n). Depois de criar ou mudar fases, rode a calibragem.

## Gerar o APK
**GitHub Actions (nada para instalar):** a cada envio para `main`, a aba *Actions* roda os testes e gera um APK de teste em *Artifacts* (`astrogemas-apk`).
**Android Studio:** abra a pasta `android/` e use *Build > Build APK(s)*.

## Publicar uma versão (com aviso de atualização no app)
Mesmo modelo do Cruzalume. As versões oficiais ficam em *Releases* do GitHub, sempre assinadas com a mesma chave. O app confere a última versão quando tem internet (no máximo a cada 12 horas, ou em *Ajustes > Procurar versão nova*), mostra as novidades e, se o jogador tocar em *Atualizar*, baixa o APK e abre a instalação do Android. O progresso continua.

1. Aumente `versao` em `jogo/js/nucleo/config.js` (o Gradle tira dali o `versionName` e o `versionCode`).
2. Escreva `novidades/vX.Y.Z.md`, uma linha por novidade começando com `-`.
3. Envie para a `main`. **A publicação é automática:** o fluxo *Publicar versão* roda a cada envio e, se essa versão ainda não existe em Releases, monta o APK assinado e publica. Se a versão já existe, ele não faz nada (então mudanças sem aumentar a versão não chegam ao app).

Também dá para rodar à mão em *Actions > Publicar versão > Run workflow*.

Antes da primeira publicação, crie o segredo `ASTROGEMAS_SENHA` (Settings > Secrets and variables > Actions) com uma senha longa (16 caracteres ou mais). A chave oficial é criada no próprio GitHub e guardada no ramo `chave-oficial`, trancada com essa senha. **Não apague esse ramo nem troque a senha**, senão versões novas não instalam por cima.

O repositório precisa ser **público** para o app conseguir ver as versões sem senha. Link fixo do APK mais novo: `https://github.com/HugoDalboni/astrogemas/releases/latest/download/astrogemas.apk`.

## Estrutura
| Pasta | O que tem |
|---|---|
| `jogo/js/nucleo/` | Regras sem tela: motor do tabuleiro, fases, calibragem, salvamento e progresso |
| `jogo/js/telas/` | Arte das joias (desenhada em código), céu animado, tabuleiro, telas, sons e aviso de atualização |
| `testes/` | Testes das regras, robô e calibrador (Node) |
| `android/` | App nativo: WebView, ponte de salvamento e atualização |

## Limitações conhecidas
- O APK ainda não foi testado em aparelho físico; o jogo foi testado em Chromium de computador.
- A arte, os sons e a música são feitos em código. Ficam leves, mas são mais simples que ilustrações feitas à mão.
- Só português.

## Fases geradas (31 em diante)

`jogo/js/nucleo/gerador.js` cria capítulos de 10 fases conforme o jogador avança, sempre um capítulo à frente. A semente é o número da fase, então a fase 57 é igual para todo mundo. Regras: uma meta por fase; cada capítulo passa pelos 7 tipos de meta e nunca repete o tipo da fase anterior; mapas simétricos; linha de cima sempre livre e no máximo 5 casas fixas por linha; sem buracos no meio em fase de bichinhos; nada que volte ou se espalhe; dificuldade sobe aos poucos e a cada 10 fases vem uma difícil.

Movimentos e estrelas das fases 31 a 230 vêm de `calibragem-geradas.js`, feito com o robô por `node testes/calibrar-geradas.js 230 12`. Depois da 230, uma conta tirada desses testes estima os movimentos. Se mudar o gerador, rode a calibragem de novo.

No fim de uma fase vencida, `bonusFinal()` transforma os movimentos que sobraram em especiais e depois estoura, um a um, todo especial que ainda estiver no tabuleiro (inclusive os das cascatas). Esses pontos contam para as estrelas. O placar da partida só soma os pontos de cada passo depois que ele é animado, então sobe junto com as explosões. As metas de estrela são tiradas do robô jogando com os movimentos de verdade: 3 estrelas em 70% dos pontos que ele passa em 60% das vitórias, e 2 estrelas em 75% da meta de 3 (desde a 1.7.3, porque uma pessoa joga pior que o robô). Medido com o robô: sobrando 6 ou mais movimentos, 96% das vitórias dão 3 estrelas; sobrando 0 a 2, cerca de um terço fica em 2. Quando só a pontuação muda (e não a dificuldade), `node testes/reestrelas.js manuais` e `node testes/reestrelas.js geradas 12 31-80` (e os outros trechos, juntando os arquivos de /tmp) refazem só as metas de estrela, mantendo os movimentos.

## Camada de luz (efeitos)

`jogo/js/telas/luz.js` desenha os brilhos em WebGL por cima do tabuleiro: partículas que se somam sem estourar no branco (brilho, faísca, anel e rastro). As joias continuam no canvas 2D (`arte.js`). Em `tabuleiro.js`, `carga()` faz a joia especial juntar energia e `coreografia()` monta o estouro de cada especial; a câmera (zoom, tremor e véu escuro) move o palco inteiro. Sem WebGL, a camada não aparece e o jogo segue igual.

A pasta `previa/` tem a página de prévia dos especiais usada para aprovar o visual.

## Aviso de atualização no app

`jogo/js/telas/atualizacao.js` primeiro pergunta à API do GitHub (`releases/latest`). Sem login, essa API aceita só 60 pedidos por hora por endereço de internet, e nas redes de celular muita gente divide o mesmo endereço. Quando ela recusa, o app lê a versão em `raw.githubusercontent.com` (o `config.js` da main e o `novidades/vX.Y.Z.md`) e baixa o APK de `releases/download/vX.Y.Z/astrogemas.apk`. A parte Android (`Ponte.java`) só aceita baixar APK desse endereço.
