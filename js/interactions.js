/* =====================================================================
   INTERACTIONS.JS
   Tudo que reage ao mouse, ao toque ou ao teclado:
   cursor, botões magnéticos, menu do celular, relógio e equalizador.
   ===================================================================== */
(function () {
  'use strict';

  const { $, $$, clamp, lerp, damp, hasFinePointer, prefersReducedMotion } = window.LG;

  /* -------------------------------------------------------------------
     1. Cursor customizado
     Um ponto que segue o mouse na hora e um anel que vem atrás, suave.
     Em [data-cursor] o anel vira um selo com texto ("Ver", "GitHub"...).
     ------------------------------------------------------------------- */
  function initCursor() {
    if (!hasFinePointer() || prefersReducedMotion()) return;

    const cursor = $('.cursor');
    const dot = $('.cursor__dot');
    const ring = $('.cursor__ring');
    const label = $('[data-cursor-label]');
    if (!cursor) return;

    document.documentElement.classList.add('has-cursor');
    cursor.classList.add('is-hidden'); // só aparece quando o mouse se mexer

    const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
    const ringPos = { ...mouse };

    window.addEventListener('pointermove', (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (cursor.classList.contains('is-hidden')) {
        // reaparece já no lugar certo, sem atravessar a tela
        ringPos.x = mouse.x;
        ringPos.y = mouse.y;
        cursor.classList.remove('is-hidden');
      }
    }, { passive: true });

    document.documentElement.addEventListener('pointerleave', () => cursor.classList.add('is-hidden'));

    // Delegação: um único listener decide o estado do cursor
    document.addEventListener('pointerover', (e) => {
      const labelled = e.target.closest('[data-cursor]');
      const link = e.target.closest('a, button');
      cursor.classList.toggle('is-label', !!labelled);
      cursor.classList.toggle('is-link', !labelled && !!link);
      if (labelled) label.textContent = labelled.dataset.cursor;
    });

    let last = performance.now();
    (function loop(now) {
      const t = damp(0.18, (now - last) / 16.67);
      last = now;
      ringPos.x = lerp(ringPos.x, mouse.x, t);
      ringPos.y = lerp(ringPos.y, mouse.y, t);
      dot.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0)`;
      ring.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0)`;
      requestAnimationFrame(loop);
    })(last);
  }

  /* -------------------------------------------------------------------
     2. Botões magnéticos
     O botão é "puxado" levemente na direção do mouse.
     ------------------------------------------------------------------- */
  function initMagnetic() {
    if (!hasFinePointer() || prefersReducedMotion()) return;

    $$('[data-magnetic]').forEach((el) => {
      const strength = 0.28;

      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - (r.left + r.width / 2)) * strength;
        const y = (e.clientY - (r.top + r.height / 2)) * strength * 1.2;
        el.style.transition = 'transform 150ms ease-out';
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      });

      el.addEventListener('pointerleave', () => {
        el.style.transition = 'transform 700ms cubic-bezier(.16, 1, .3, 1)';
        el.style.transform = '';
      });
    });
  }

  /* -------------------------------------------------------------------
     3. Menu em tela cheia (celular)
     ------------------------------------------------------------------- */
  function initMenu() {
    const toggle = $('[data-menu-toggle]');
    const menu = $('[data-menu]');
    if (!toggle || !menu) return;

    let closeTimer;

    // Com o menu aberto, o conteúdo atrás dele não recebe foco nem leitura
    const setBackground = (inert) => $$('main, .footer').forEach((el) => (el.inert = inert));

    const open = () => {
      clearTimeout(closeTimer);
      menu.hidden = false;
      menu.getBoundingClientRect(); // aplica o estado fechado antes, para a transição acontecer
      menu.classList.add('is-open');
      document.documentElement.classList.add('menu-open');
      setBackground(true);
      toggle.setAttribute('aria-expanded', 'true');
      $('.menu-toggle__label', toggle).textContent = 'Fechar';
      document.body.style.overflow = 'hidden';
      window.LG.menuOpen = true;
    };

    const close = () => {
      menu.classList.remove('is-open');
      document.documentElement.classList.remove('menu-open');
      setBackground(false);
      toggle.setAttribute('aria-expanded', 'false');
      $('.menu-toggle__label', toggle).textContent = 'Menu';
      document.body.style.overflow = '';
      window.LG.menuOpen = false;
      closeTimer = setTimeout(() => (menu.hidden = true), 600);
    };

    toggle.addEventListener('click', () => (window.LG.menuOpen ? close() : open()));
    $$('[data-menu-link]', menu).forEach((a) => a.addEventListener('click', close));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && window.LG.menuOpen) {
        close();
        toggle.focus();
      }
    });
    // Se a tela crescer com o menu aberto, fecha
    window.addEventListener('resize', () => {
      if (innerWidth > 900 && window.LG.menuOpen) close();
    });
  }

  /* -------------------------------------------------------------------
     4. Relógio no horário de Brasília + ano do rodapé
     ------------------------------------------------------------------- */
  function initClock() {
    const el = $('[data-clock]');
    const year = $('[data-year]');
    if (year) year.textContent = new Date().getFullYear();
    if (!el) return;

    const fmt = new Intl.DateTimeFormat('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Sao_Paulo',
    });
    const tick = () => {
      const now = new Date();
      el.textContent = fmt.format(now);
      el.setAttribute('datetime', now.toISOString());
    };
    tick();
    setInterval(tick, 15000);
  }

  /* -------------------------------------------------------------------
     5. Equalizador do Repertório
     Barras que "tocam" sozinhas e sobem mais perto do mouse.
     Só anima enquanto está visível na tela.
     ------------------------------------------------------------------- */
  function initEqualizer() {
    const wrap = $('[data-eq]');
    const holder = $('[data-eq-bars]');
    if (!wrap || !holder) return;

    const count = innerWidth < 640 ? 28 : 56;
    const bars = Array.from({ length: count }, () => {
      const span = document.createElement('span');
      holder.appendChild(span);
      return span;
    });

    // Forma estática (usada também com "menos movimento")
    const shape = (i, t) => {
      const x = i / count;
      const a = 0.5 + 0.5 * Math.sin(t * 2.1 + i * 0.45);
      const b = 0.5 + 0.5 * Math.sin(t * 1.3 + i * 0.17 + 1.7);
      const envelope = 0.55 + 0.45 * Math.sin(x * Math.PI); // mais alto no meio
      return 0.1 + 0.85 * a * b * envelope;
    };

    if (prefersReducedMotion()) {
      bars.forEach((bar, i) => (bar.style.transform = `scaleY(${shape(i, 1.2).toFixed(3)})`));
      return;
    }

    let visible = false;
    let mouseX = -1;          // posição do mouse de 0 a 1 (−1 = fora)
    let energy = 0;           // reforço vindo do mouse, suavizado
    const current = new Array(count).fill(0.2);

    new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(wrap);

    wrap.addEventListener('pointermove', (e) => {
      const r = holder.getBoundingClientRect();
      mouseX = clamp((e.clientX - r.left) / r.width);
    });
    wrap.addEventListener('pointerleave', () => (mouseX = -1));

    (function loop(now) {
      requestAnimationFrame(loop);
      if (!visible) return;

      const t = now / 1000;
      energy = lerp(energy, mouseX >= 0 ? 1 : 0, 0.06);
      const kick = clamp(Math.abs(window.LG.scrollVelocity || 0) / 60, 0, 0.35);

      for (let i = 0; i < count; i++) {
        let v = shape(i, t) + kick * Math.random();
        if (mouseX >= 0 || energy > 0.01) {
          const d = i / count - (mouseX >= 0 ? mouseX : 0.5);
          v += Math.exp(-d * d * 60) * 0.55 * energy;
        }
        v = clamp(v, 0.05, 1);
        current[i] = lerp(current[i], v, 0.25);
        bars[i].style.transform = `scaleY(${current[i].toFixed(3)})`;
        bars[i].classList.toggle('is-hot', current[i] > 0.72);
      }
    })(performance.now());
  }

  window.LG.interactions = {
    init() {
      initCursor();
      initMagnetic();
      initMenu();
      initClock();
      initEqualizer();
    },
  };
})();
