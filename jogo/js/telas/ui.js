/* Peças de interface comuns: troca de telas, janelas (folhas), avisos curtos e ícones em SVG. */
(function (CC) {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const telas = {}; let atual = null;

  function registrar(nome, obj) { telas[nome] = obj; }
  function mostrar(nome, dados) {
    const app = $('#app'), velha = $('.tela', app);
    if (atual && telas[atual].sair) telas[atual].sair();
    const nova = document.createElement('section'); nova.className = 'tela entrando'; nova.dataset.tela = nome;
    app.appendChild(nova); atual = nome;
    telas[nome].montar(nova, dados || {});
    requestAnimationFrame(() => requestAnimationFrame(() => nova.classList.remove('entrando')));
    if (velha) { velha.classList.add('saindo'); setTimeout(() => velha.remove(), 320); }
  }

  function folha(html, op) {
    op = op || {};
    fecharFolha(true);
    const f = document.createElement('div'); f.id = 'folha'; f.className = 'fundo-folha';
    f.innerHTML = `<div class="folha ${op.classe || ''}" role="dialog" aria-modal="true">${op.fechar === false ? '' : '<button class="fechar" data-fechar aria-label="Fechar">' + ICONES.fechar + '</button>'}${html}</div>`;
    document.body.appendChild(f);
    f.addEventListener('click', (e) => {
      if (e.target.closest('[data-fechar]') || (e.target === f && op.fechar !== false)) { CC.som.tocar('botao'); fecharFolha(); if (op.aoFechar) op.aoFechar(); }
    });
    f.aoFechar = op.aoFechar; f.fechavel = op.fechar !== false;
    requestAnimationFrame(() => f.classList.add('aberta'));
    return $('.folha', f);
  }
  function fecharFolha(ja) {
    const f = $('#folha'); if (!f) return false;
    f.id = ''; f.classList.remove('aberta'); setTimeout(() => f.remove(), ja ? 0 : 250); return true;
  }
  function folhaAberta() { return $('#folha'); }

  function avisar(txt, tipo) {
    const a = document.createElement('div'); a.className = 'aviso ' + (tipo || ''); a.textContent = txt;
    document.body.appendChild(a); requestAnimationFrame(() => a.classList.add('visivel'));
    setTimeout(() => { a.classList.remove('visivel'); setTimeout(() => a.remove(), 400); }, 2600);
  }

  const ICONES = {
    fechar: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    voltar: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    pausa: '<svg viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg>',
    ajustes: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>',
    ajuda: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1 1-1 1.7M12 16.8v.2"/></svg>',
    martelo: '<svg viewBox="0 0 24 24"><path d="M13.5 4.5l6 6-2.5 2.5-6-6z"/><path d="M12.2 8.8L4 17a1.8 1.8 0 0 0 2.5 2.5l8.3-8.2"/></svg>',
    troca: '<svg viewBox="0 0 24 24"><path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/></svg>',
    embaralhar: '<svg viewBox="0 0 24 24"><path d="M3 7h3.5c4 0 6 10 10 10H21M18 14l3 3-3 3M3 17h3.5c1.6 0 2.8-1.6 3.8-3.4M13.7 10.4C14.7 8.6 15.9 7 17.5 7H21M18 4l3 3-3 3"/></svg>',
    cadeado: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
    presente: '<svg viewBox="0 0 24 24"><rect x="3.5" y="9" width="17" height="11.5" rx="2"/><path d="M2.5 9h19v3.5h-19zM12 9v11.5M12 9c-1.5-3.5-6.5-4.5-6.5-1.5C5.5 9 9 9 12 9zM12 9c1.5-3.5 6.5-4.5 6.5-1.5C18.5 9 15 9 12 9z"/></svg>',
    vida: '<svg viewBox="0 0 24 24" class="cheia"><path d="M12 20.6l-1.3-1.2C5.9 15 3 12.4 3 9.1 3 6.4 5.1 4.3 7.8 4.3c1.6 0 3.1.7 4.2 1.9 1.1-1.2 2.6-1.9 4.2-1.9 2.7 0 4.8 2.1 4.8 4.8 0 3.3-2.9 5.9-7.7 10.3z"/></svg>',
    estrela: '<svg viewBox="0 0 24 24" class="cheia"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>',
    som: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  };
  function estrelasHTML(n, total) { return Array.from({ length: total || 3 }, (_, i) => `<span class="est ${i < n ? 'on' : ''}">${ICONES.estrela}</span>`).join(''); }

  CC.ui = { $, $$, esc, registrar, mostrar, atual: () => ({ nome: atual }), folha, fecharFolha, folhaAberta, avisar, ICONES, estrelasHTML, telas };

  /* Botão voltar do Android (MainActivity chama voltarAndroid()). */
  globalThis.voltarAndroid = function () {
    const f = folhaAberta();
    if (f) { if (f.fechavel) { fecharFolha(); if (f.aoFechar) f.aoFechar(); } return; }
    const t = telas[atual];
    if (t && t.voltar && t.voltar()) return;
    if (globalThis.AstroNativo && globalThis.AstroNativo.sair) globalThis.AstroNativo.sair();
  };
})(globalThis.CC = globalThis.CC || {});
