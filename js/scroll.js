/* =====================================================================
   SCROLL.JS
   Tudo que depende da rolagem. A rolagem continua NATIVA (sem
   sequestro de scroll): só lemos a posição e movemos elementos.

   Organização:
   - revelações por IntersectionObserver (entram uma vez)
   - troca de tema e link ativo do menu por seção
   - um único loop requestAnimationFrame com os efeitos contínuos
   ===================================================================== */
(function () {
  'use strict';

  const { $, $$, clamp, lerp, damp, easeOutCubic, prefersReducedMotion, debounce } = window.LG;

  const reduced = prefersReducedMotion();
  const state = {
    y: window.scrollY,
    lastY: window.scrollY,
    velocity: 0, // pixels por quadro de 60 Hz
    dt: 1,       // duração do último quadro (1 = 60 Hz, 0.5 = 120 Hz)
    vh: window.innerHeight,
    vw: window.innerWidth,
  };

  /* -------------------------------------------------------------------
     1. Revelações
     Blocos com [data-reveal] sobem e aparecem; títulos com
     [data-reveal-lines] sobem linha por linha. Irmãos ganham atraso
     em cascata pela variável --i.
     ------------------------------------------------------------------- */
  function initReveals() {
    // cascata entre irmãos que revelam juntos
    const groups = new Map();
    $$('[data-reveal]').forEach((el) => {
      const parent = el.parentElement;
      const index = groups.get(parent) || 0;
      el.style.setProperty('--i', Math.min(index, 6));
      groups.set(parent, index + 1);
    });
    $$('[data-reveal-lines]').forEach((title) => {
      $$('.line > span', title).forEach((span, i) => span.style.setProperty('--i', i));
    });

    const targets = $$('[data-reveal], [data-reveal-lines], [data-project]');

    if (reduced || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-in'));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.12 }
    );
    targets.forEach((el) => io.observe(el));
  }

  /* -------------------------------------------------------------------
     2. Tema por seção + link ativo
     A seção que cruza o meio da tela define o tema do <body>
     (o CSS anima a troca de cores) e destaca o link do menu.
     ------------------------------------------------------------------- */
  function initThemes() {
    const sections = $$('[data-theme]').filter((el) => el !== document.body);
    const links = $$('.nav__link');
    const metaTheme = $('meta[name="theme-color"]');

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const theme = entry.target.dataset.theme;
          if (document.body.dataset.theme !== theme) {
            document.body.dataset.theme = theme;
            if (metaTheme) metaTheme.content = theme === 'paper' ? '#ece5da' : '#0d0c0b';
          }
          const id = entry.target.id;
          links.forEach((a) => a.classList.toggle('is-current', !!id && a.getAttribute('href') === `#${id}`));
        });
      },
      { rootMargin: '-50% 0px -50% 0px' }
    );
    sections.forEach((s) => io.observe(s));
  }

  /* -------------------------------------------------------------------
     3. Efeitos contínuos (rodam no loop)
     Cada efeito é um objeto com setup() (medidas) e update() (por frame).
     ------------------------------------------------------------------- */
  const effects = [];

  /* 3.1 Barra de progresso + cabeçalho que some ao descer */
  effects.push({
    bar: $('[data-progress]'),
    header: $('[data-header]'),
    update() {
      const max = document.documentElement.scrollHeight - state.vh;
      if (this.bar) this.bar.style.transform = `scaleX(${max > 0 ? clamp(state.y / max) : 0})`;

      if (!this.header || window.LG.menuOpen) return;
      this.header.classList.toggle('is-scrolled', state.y > 40);
      if (state.velocity > 4 && state.y > state.vh * 0.6) this.header.classList.add('is-hidden');
      else if (state.velocity < -4 || state.y < 120) this.header.classList.remove('is-hidden');
    },
  });

  /* 3.2 Hero: nome sobe mais rápido, foto desce mais devagar, palavra fica */
  effects.push({
    intro: $('[data-hero-intro]'),
    aside: $('[data-hero-aside]'),
    photo: $('[data-hero-photo]'),
    word: $('.hero__word'),
    setup() {
      // tela diminuiu: tira o deslocamento, que só vale no layout de desktop
      if (state.vw > 1024) return;
      [this.intro, this.aside, this.photo, this.word].forEach((el) => el && (el.style.transform = ''));
    },
    update() {
      if (reduced || state.vw <= 1024 || !this.photo) return;
      if (state.y > state.vh * 1.2) return; // fora da tela: não gasta nada
      const y = state.y;
      this.intro.style.transform = `translate3d(0, ${y * -0.18}px, 0)`;
      this.aside.style.transform = `translate3d(0, ${y * -0.1}px, 0)`;
      this.photo.style.transform = `translate3d(0, ${y * 0.22}px, 0) scale(${1 + y * 0.00008})`;
      this.word.style.transform = `translate3d(0, ${y * 0.06}px, 0)`;
    },
  });

  /* 3.3 Faixa em movimento: acelera com a rolagem e inverte o sentido */
  effects.push({
    track: $('[data-marquee-track]'),
    x: 0,
    dir: 1,
    half: 0,
    setup() {
      if (!this.track) return;
      this.items = this.items || Array.from(this.track.children);
      const clone = () => this.items.forEach((el) => this.track.appendChild(el.cloneNode(true)));
      if (this.track.children.length === this.items.length) clone();
      // largura de uma cópia: distância entre um item e o seu clone
      const start = this.items[0].getBoundingClientRect().left;
      this.half = this.track.children[this.items.length].getBoundingClientRect().left - start;
      // repete até cobrir a tela inteira, mesmo em monitores muito largos
      while (this.half > 0 && this.track.children.length < 200 &&
             this.track.scrollWidth < this.half + state.vw) clone();
    },
    update() {
      if (reduced || !this.track) return;
      if (Math.abs(state.velocity) > 0.5) this.dir = state.velocity > 0 ? 1 : -1;
      const speed = 1.1 + Math.min(Math.abs(state.velocity) * 0.35, 24);
      this.x -= speed * this.dir * state.dt;
      if (this.x <= -this.half) this.x += this.half;
      if (this.x > 0) this.x -= this.half;
      this.track.style.transform = `translate3d(${this.x}px, 0, 0)`;
    },
  });

  /* 3.4 Parallax interno nas fotos com [data-parallax] */
  effects.push({
    items: $$('[data-parallax]'),
    update() {
      if (reduced) return;
      this.items.forEach((frame) => {
        const rect = frame.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > state.vh) return;
        const p = clamp((state.vh - rect.top) / (state.vh + rect.height));
        const pic = frame.firstElementChild;
        // a imagem tem 118% da altura: desliza de 0 até −15% enquanto atravessa a tela
        pic.style.transform = `translate3d(0, ${-p * 15}%, 0)`;
      });
    },
  });

  /* 3.5 PROJETOS: trilha horizontal presa (o "grande momento" da página) */
  effects.push({
    section: $('[data-work]'),
    track: $('[data-work-track]'),
    bar: $('[data-work-bar]'),
    counter: $('[data-work-current]'),
    projects: $$('[data-project]'),
    infos: $$('.project__info'),
    depths: $$('[data-depth] > *'),
    enabled: false,
    dist: 0,
    current: 0,
    setup() {
      if (!this.section) return;
      this.enabled = !reduced && state.vw > 900;
      this.section.classList.toggle('is-pinned', this.enabled);
      // janela baixa demais para mostrar um projeto inteiro: volta para a lista vertical
      if (this.enabled && this.infos.some((el) => el.scrollHeight > el.clientHeight + 2)) {
        this.enabled = false;
        this.section.classList.remove('is-pinned');
      }
      if (!this.enabled) {
        this.section.style.height = '';
        this.track.style.transform = '';
        this.depths.forEach((el) => (el.style.transform = ''));
        return;
      }
      if (!this.focusReady) {
        // Teclado: ao focar um link fora da tela, rola a página até o projeto dele
        this.focusReady = true;
        this.track.addEventListener('focusin', (e) => {
          if (!this.enabled || !e.target.matches(':focus-visible')) return;
          const item = e.target.closest('.project, .work__end');
          if (!item) return;
          const left = item.getBoundingClientRect().left - this.track.getBoundingClientRect().left;
          const top = this.section.getBoundingClientRect().top + window.scrollY;
          const margin = parseFloat(getComputedStyle(this.track).paddingLeft) || 0;
          window.scrollTo({ top: top + clamp(left - margin, 0, this.dist), behavior: 'instant' });
        });
      }
      const viewport = this.track.parentElement;
      this.dist = Math.max(0, this.track.scrollWidth - viewport.clientWidth);
      // a seção fica alta o bastante para a trilha percorrer toda a distância
      this.section.style.height = `${this.dist + state.vh}px`;
    },
    update() {
      if (!this.enabled) return;
      const rect = this.section.getBoundingClientRect();
      const scrollable = rect.height - state.vh;
      const p = scrollable > 0 ? clamp(-rect.top / scrollable) : 0;
      this.current = lerp(this.current, p * this.dist, damp(0.12, state.dt));
      this.track.style.transform = `translate3d(${-this.current}px, 0, 0)`;
      this.bar.style.transform = `scaleX(${p})`;

      // projeto mais próximo do centro da tela + leve profundidade nas ilustrações
      let closest = 0;
      let best = Infinity;
      this.projects.forEach((project, i) => {
        const r = project.getBoundingClientRect();
        const offset = (r.left + r.width / 2 - state.vw / 2) / state.vw;
        if (Math.abs(offset) < best) { best = Math.abs(offset); closest = i; }
        const depth = project.querySelector('[data-depth] > *');
        if (depth) depth.style.transform = `translate3d(${offset * -8}%, 0, 0)`;
      });
      const label = String(closest + 1).padStart(2, '0');
      if (this.counter.textContent !== label) this.counter.textContent = label;
    },
  });

  /* 3.6 PROCESSO: a linha desce e as etapas acendem */
  effects.push({
    wrap: $('.steps-wrap'),
    line: $('[data-process-line]'),
    steps: $$('[data-step]'),
    update() {
      if (!this.wrap) return;
      const rect = this.wrap.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > state.vh + 200) return;
      const p = reduced ? 1 : clamp((state.vh * 0.65 - rect.top) / rect.height);
      this.line.style.transform = `scaleY(${p})`;
      this.steps.forEach((step) => {
        const top = step.getBoundingClientRect().top;
        step.classList.toggle('is-active', reduced || top < state.vh * 0.7);
      });
    },
  });

  /* 3.7 TRAJETÓRIA: o "5+" enche de baixo para cima, como um medidor */
  effects.push({
    number: $('[data-journey-number]'),
    update() {
      if (!this.number) return;
      if (reduced) { this.number.style.setProperty('--fill', '100%'); return; }
      const rect = this.number.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > state.vh) return;
      const p = clamp((state.vh * 0.95 - rect.top) / (state.vh * 0.75));
      this.number.style.setProperty('--fill', `${(easeOutCubic(p) * 100).toFixed(2)}%`);
    },
  });

  /* 3.8 MANIFESTO: as duas metades vêm das laterais e se encontram */
  effects.push({
    section: $('[data-manifesto]'),
    left: $('[data-manifesto-left]'),
    right: $('[data-manifesto-right]'),
    setup() {
      if (!this.section || state.vw > 700) return;
      this.left.style.transform = '';
      this.right.style.transform = '';
    },
    update() {
      if (!this.section || reduced || state.vw <= 700) return;
      const rect = this.section.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > state.vh) return;
      const p = easeOutCubic(clamp((state.vh - rect.top) / (state.vh * 0.85)));
      const shift = (1 - p) * 18; // em vw
      this.left.style.transform = `translate3d(${-shift}vw, 0, 0)`;
      this.right.style.transform = `translate3d(${shift}vw, 0, 0)`;
    },
  });

  /* -------------------------------------------------------------------
     4. Loop principal
     ------------------------------------------------------------------- */
  function measure() {
    state.vh = window.innerHeight;
    state.vw = window.innerWidth;
    effects.forEach((fx) => fx.setup && fx.setup());
  }

  let lastTime = performance.now();
  function loop(now = performance.now()) {
    state.dt = clamp((now - lastTime) / 16.67, 0.2, 4);
    lastTime = now;
    state.y = window.scrollY;
    state.velocity = (state.y - state.lastY) / state.dt;
    state.lastY = state.y;
    window.LG.scrollVelocity = state.velocity; // usado pelo equalizador
    effects.forEach((fx) => fx.update());
    requestAnimationFrame(loop);
  }

  window.LG.scroll = {
    init() {
      initReveals();
      initThemes();
      measure();
      loop();
      window.addEventListener('resize', debounce(measure, 150));
      // As fontes mudam a largura dos textos: mede de novo quando chegarem
      if (document.fonts) document.fonts.ready.then(measure);
      window.addEventListener('load', measure);
    },
    measure,
  };
})();
