/* Aviso de versão nova. Só roda no app Android, quando há internet: confere a última versão
   publicada no GitHub do Astrogemas, mostra as novidades e, se o jogador quiser, o app baixa o
   APK e abre a tela de instalação do Android. O jogo continua 100% offline; nada do progresso sai do aparelho. */
(function (CC) {
  'use strict';
  const U = CC.ui, C = CC.config.atualizacao;
  const TXT = {
    atuProcurando: 'Procurando versão nova…', atuEmDia: 'Você já tem a versão mais nova.', atuSemInternet: 'Sem internet agora. Conecte e tente de novo.', atuSemResposta: 'O servidor de atualizações não respondeu. Tente de novo daqui a pouco.',
    atuTitulo: 'Nova versão {v}', atuSobre: 'Seu progresso continua salvo depois de atualizar.', atuAgora: 'Atualizar', atuDepois: 'Agora não',
    atuBaixando: 'Baixando… {n}%', atuInstalar: 'Toque em Instalar na tela do Android. Se ele pedir, permita que o Astrogemas instale apps.', atuFalhou: 'Não consegui baixar. Tente de novo com internet.'
  };
  const t = (k, p) => TXT[k].replace(/\{(\w+)\}/g, (_, x) => (p && p[x] !== undefined ? p[x] : ''));
  const nativo = () => globalThis.AstroNativo && globalThis.AstroNativo.podeAtualizar ? globalThis.AstroNativo : null;
  const partes = (v) => String(v || '').replace(/^v/, '').split('.').map((x) => parseInt(x, 10) || 0);
  /* true se a versão "a" é mais nova que a "b" (2.1.0 > 2.0.9) */
  function maisNova(a, b) { const x = partes(a), y = partes(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; }
  /* Novidades em texto simples: linhas da descrição da versão, sem marcação. */
  const novidades = (txt) => String(txt || '').split(/\r?\n/).filter((l) => !/^\s*#/.test(l)).map((l) => l.replace(/^[\s#>*-]+/, '').replace(/[*_`]/g, '').trim()).filter(Boolean).slice(0, 8);

  async function buscar(url, opc, ms) {
    const ctl = new AbortController(), rel = setTimeout(() => ctl.abort(), ms || 12000);
    try { const r = await fetch(url, Object.assign({ signal: ctl.signal, cache: 'no-store' }, opc)); return r.ok ? r : null; }
    catch (e) { return null; } finally { clearTimeout(rel); }
  }
  /* 1º caminho: a API do GitHub (traz as novidades e o link do APK). Sem login ela aceita só 60 pedidos por hora
     por endereço de internet, e nas operadoras de celular muita gente divide o mesmo endereço, então às vezes recusa. */
  async function pelaApi() {
    const r = await buscar(`https://api.github.com/repos/${C.repo}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r) return null;
    try {
      const j = await r.json(), apk = (j.assets || []).find((a) => a.name === C.arquivo);
      return apk ? { versao: String(j.tag_name).replace(/^v/, ''), notas: novidades(j.body), url: apk.browser_download_url } : null;
    } catch (e) { return null; }
  }
  /* 2º caminho (reserva, sem esse limite): lê a versão direto do código publicado e as novidades do arquivo da versão. */
  async function pelosArquivos() {
    const base = `https://raw.githubusercontent.com/${C.repo}/main/`;
    const r = await buscar(base + 'jogo/js/nucleo/config.js'); if (!r) return null;
    const m = /versao:\s*'([\d.]+)'/.exec(await r.text().catch(() => '')); if (!m) return null;
    const v = m[1], n = await buscar(`${base}novidades/v${v}.md`, null, 8000);
    return { versao: v, notas: n ? novidades(await n.text().catch(() => '')) : [], url: `https://github.com/${C.repo}/releases/download/v${v}/${C.arquivo}` };
  }
  async function ultima() { return (await pelaApi()) || (await pelosArquivos()); }

  /* manual: vem do botão em Ajustes, então sempre responde algo. */
  async function procurar(manual) {
    const n = nativo(), J = CC.jogador; if (!n) return;
    const agora = Date.now(), visto = J.d.visto;
    if (!manual && (!navigator.onLine || agora - (visto.atualizacao || 0) < C.intervaloHoras * 36e5)) return;
    if (manual) U.avisar(t('atuProcurando'));
    const v = await ultima();
    visto.atualizacao = agora; J.salvar();
    if (!v) { if (manual) U.avisar(t(navigator.onLine === false ? 'atuSemInternet' : 'atuSemResposta'), 'ruim'); return; }
    if (!maisNova(v.versao, CC.config.versao)) { if (manual) U.avisar(t('atuEmDia')); return; }
    if (!manual && (U.atual().nome !== 'inicio' || U.folhaAberta())) return;   // não interrompe partida nem outro aviso
    mostrar(v);
  }

  let painel = null;
  function mostrar(v) {
    painel = U.folha(`<img class="atu-ic" src="${CC.telas.ic('prisma', 0)}" alt=""><h2>${t('atuTitulo', { v: U.esc(v.versao) })}</h2>
      ${v.notas.length ? `<ul class="novidades">${v.notas.map((x) => `<li>${U.esc(x)}</li>`).join('')}</ul>` : ''}
      <p class="atu-estado" aria-live="polite">${t('atuSobre')}</p>
      <div class="dupla"><button class="bt claro" data-fechar>${t('atuDepois')}</button><button class="bt" id="atualizar">${t('atuAgora')}</button></div>`);
    U.$('#atualizar', painel).onclick = (e) => {
      e.target.disabled = true; estado(t('atuBaixando', { n: 0 }));
      try { nativo().atualizar(v.url); } catch (x) { fim(false); }
    };
  }
  function estado(txt) { const e = painel && U.$('.atu-estado', painel); if (e) e.textContent = txt; }
  function progresso(n) { estado(t('atuBaixando', { n })); }
  function fim(ok) {
    estado(ok ? t('atuInstalar') : t('atuFalhou'));
    const b = painel && U.$('#atualizar', painel); if (b && !ok) b.disabled = false;
  }

  CC.atualizacao = { procurar, progresso, fim, maisNova, novidades, ultima, disponivel: () => !!nativo() };
  /* Confere uns segundos depois de abrir, para não atrasar a tela inicial. */
  setTimeout(() => procurar(false), 2500);
})(globalThis.CC = globalThis.CC || {});
