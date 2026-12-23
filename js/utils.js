/* =====================================================================
   UTILS.JS
   Funções pequenas usadas pelos outros arquivos.
   Tudo fica dentro do objeto global LG para não poluir o window.
   ===================================================================== */
(function () {
  'use strict';

  const LG = (window.LG = window.LG || {});

  /** Seleciona um elemento (atalho para querySelector). */
  LG.$ = (selector, scope = document) => scope.querySelector(selector);

  /** Seleciona vários elementos e devolve um Array de verdade. */
  LG.$$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  /** Limita um número entre min e max. */
  LG.clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

  /** Interpolação linear: aproxima "a" de "b" na proporção t. */
  LG.lerp = (a, b, t) => a + (b - a) * t;

  /** Ajusta a proporção "t" (pensada para 60 quadros/s) ao tempo real do quadro.
      Assim a suavização tem a mesma velocidade em telas de 60, 120 ou 144 Hz. */
  LG.damp = (t, frames) => 1 - Math.pow(1 - t, LG.clamp(frames, 0, 6));

  /** Curva de saída suave (desacelera no fim). */
  LG.easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  /** Preferências do usuário e do dispositivo. */
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fineQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  LG.prefersReducedMotion = () =>
    reducedQuery.matches && !document.documentElement.classList.contains('force-motion');
  LG.hasFinePointer = () => fineQuery.matches;

  /** Executa a função só depois que o usuário parar de redimensionar. */
  LG.debounce = (fn, wait = 150) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  };

  /**
   * Progresso de um elemento atravessando a tela.
   * 0 = o topo do elemento acabou de entrar por baixo
   * 1 = a base do elemento saiu por cima
   */
  LG.viewProgress = (el) => {
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight;
    return LG.clamp((vh - rect.top) / (vh + rect.height));
  };
})();
