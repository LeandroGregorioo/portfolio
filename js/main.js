/* =====================================================================
   MAIN.JS
   Ponto de entrada: prepara os textos, ajusta a palavra gigante,
   liga os módulos e dispara a entrada da página.
   ===================================================================== */
(function () {
  'use strict';

  const { $$ } = window.LG;
  const root = document.documentElement;

  /** Quebra o texto em letras (<span class="char">) para animar uma a uma. */
  function splitChars() {
    $$('[data-split-chars]').forEach((el) => {
      const text = el.textContent.trim();
      el.textContent = '';
      [...text].forEach((ch, i) => {
        const span = document.createElement('span');
        span.className = 'char';
        span.textContent = ch;
        span.style.setProperty('--i', i);
        el.appendChild(span);
      });
    });
  }

  /** Ajusta a fonte de [data-fit] para o texto ocupar exatamente a largura da tela. */
  function fitText() {
    $$('[data-fit]').forEach((el) => {
      const chars = el.querySelectorAll('.char');
      if (!chars.length) return;
      el.style.transition = 'none'; // nenhuma transição pode atrasar a medida
      el.style.fontSize = '100px';
      const first = chars[0].getBoundingClientRect();
      const last = chars[chars.length - 1].getBoundingClientRect();
      const width = last.right - first.left;
      // data-fit="0.7" → ocupa 70% da largura da tela (sem valor: 98,5%)
      const ratio = parseFloat(el.dataset.fit) || 0.985;
      const target = window.innerWidth * ratio;
      el.style.fontSize = `${(100 * target) / width}px`;
    });
  }

  /** Espera as fontes (com limite de tempo) antes de tirar a cortina. */
  function whenFontsReady(timeout = 1600) {
    // pede as fontes explicitamente: document.fonts.ready sozinho pode resolver
    // antes de o navegador começar a baixar a Anton
    const fonts = document.fonts
      ? Promise.all([
          document.fonts.load('400 100px Anton'),
          document.fonts.load('400 16px "Instrument Sans"'),
        ]).then(() => document.fonts.ready)
      : Promise.resolve();
    return Promise.race([fonts, new Promise((r) => setTimeout(r, timeout))]);
  }

  function boot() {
    window.__LG_BOOTED = true; // avisa o script do <head> que está tudo certo

    splitChars();
    fitText();
    window.LG.interactions.init();
    window.LG.scroll.init();

    window.addEventListener('resize', window.LG.debounce(fitText, 120));
    // se alguma fonte chegar atrasada, reajusta a palavra gigante
    if (document.fonts) document.fonts.addEventListener('loadingdone', fitText);

    // a cortina fica pelo menos 900 ms na tela, para a logo ser vista
    const minTime = new Promise((r) => setTimeout(r, 900));
    Promise.all([whenFontsReady(), minTime]).then(() => {
      fitText();
      window.LG.scroll.measure();
      // espera o estado inicial ser pintado antes de disparar a entrada
      // (setTimeout em vez de rAF: funciona mesmo com a aba em segundo plano)
      setTimeout(() => {
        root.classList.add('is-ready');
        // depois da entrada, o cabeçalho volta a reagir sem atraso
        setTimeout(() => root.classList.add('is-settled'), 2200);
      }, 60);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
