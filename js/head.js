/* =====================================================================
   HEAD.JS
   Roda antes de a página ser pintada (por isso é carregado sem defer).
   Fica em arquivo próprio, e não dentro do HTML, para a política de
   segurança (CSP) poder bloquear qualquer script embutido na página.
   ===================================================================== */
(function () {
  'use strict';
  var root = document.documentElement;

  // Marca a página como "com JavaScript": libera os estados iniciais das animações
  root.classList.add('js');

  // ?motion=1 força as animações mesmo com "reduzir movimento" ativo no sistema (útil para testar)
  if (/[?&]motion=(1|on)\b/.test(location.search)) root.classList.add('force-motion');

  // Se o JS principal falhar em 2,5 s, remove a classe: o conteúdo nunca fica escondido
  setTimeout(function () {
    if (!window.__LG_BOOTED) root.classList.remove('js');
  }, 2500);
})();
