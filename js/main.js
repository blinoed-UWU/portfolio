'use strict';

(() => {
  const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReducedMotion = reducedMotionMq.matches;
  reducedMotionMq.addEventListener('change', (e) => {
    prefersReducedMotion = e.matches;
  });

  // 0. 5x7 SVG Dot-Matrix LED Counter renderer (Nothing precision hardware display)
  const LED_GLYPHS = {
    '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
    '/': ['00010', '00010', '00100', '00100', '01000', '01000', '00000']
  };

  function renderLedCounter(container, valueStr) {
    if (!container) return;
    const chars = String(valueStr).split('');
    const pitch = 2.6;
    const radius = 1.02;
    const charStep = 5 * pitch + 3.4;
    const totalW = Math.max(1, chars.length * charStep - 3.4 + 1.6);
    const totalH = 7 * pitch + 1.2;
    const slashIdx = chars.indexOf('/');

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${totalW.toFixed(1)} ${totalH.toFixed(1)}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');

    chars.forEach((ch, ci) => {
      const matrix = LED_GLYPHS[ch];
      if (!matrix) return;
      const offsetX = ci * charStep + 1.2;
      const isSlash = ch === '/';
      const isDenom = slashIdx !== -1 && ci > slashIdx;
      const activeFill = isSlash ? '#D71921' : isDenom ? '#9898A6' : '#F4F4F6';

      for (let row = 0; row < 7; row += 1) {
        const line = matrix[row];
        for (let col = 0; col < 5; col += 1) {
          const on = line[col] === '1';
          if (!on && isSlash) continue;
          const dot = document.createElementNS(svgNS, 'circle');
          dot.setAttribute('cx', (offsetX + col * pitch).toFixed(2));
          dot.setAttribute('cy', (1.2 + row * pitch).toFixed(2));
          dot.setAttribute('r', on ? radius.toFixed(2) : '0.68');
          dot.setAttribute('fill', on ? activeFill : 'rgba(244, 244, 246, 0.13)');
          svg.appendChild(dot);
        }
      }
    });

    container.replaceChildren(svg);
  }

  // Blur-bridge transition helper (Emil Kowalski recipe) with race protection
  const blurTimers = new WeakMap();
  function swapWithBlur(el, updateFn) {
    if (!el) {
      updateFn();
      return;
    }
    const existing = blurTimers.get(el);
    if (existing) clearTimeout(existing);

    if (prefersReducedMotion) {
      updateFn();
      return;
    }

    el.classList.add('is-swapping');
    const timer = setTimeout(() => {
      updateFn();
      requestAnimationFrame(() => {
        el.classList.remove('is-swapping');
      });
      blurTimers.delete(el);
    }, 85);
    blurTimers.set(el, timer);
  }

  // 1. Low-CPU Celestial Telemetry Canvas (settles to 0% CPU at rest) + Scroll Progress
  const spaceCanvas = document.getElementById('space-canvas');
  const scrollProgressBar = document.getElementById('scroll-progress-bar');

  if (spaceCanvas && spaceCanvas.getContext) {
    const ctx = spaceCanvas.getContext('2d');
    let width = 0;
    let height = 0;
    let rafId = null;

    let targetPX = 0;
    let targetPY = 0;
    let currPX = 0;
    let currPY = 0;
    let targetScroll = 0;
    let currScroll = 0;

    const stars = Array.from({ length: 54 }, (_, i) => ({
      rx: ((i * 73 + 19) % 997) / 997,
      ry: ((i * 191 + 43) % 991) / 991,
      size: i % 6 === 0 ? 1.5 : i % 2 === 0 ? 1.0 : 0.75,
      depth: 0.35 + ((i * 29) % 65) / 100,
      alpha: 0.14 + ((i * 37) % 30) / 100
    }));

    function getScrollRatio() {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      return Math.min(1, Math.max(0, window.scrollY / maxScroll));
    }

    function updateProgressBar(ratio) {
      if (scrollProgressBar) {
        scrollProgressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
    }

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      spaceCanvas.width = Math.floor(width * dpr);
      spaceCanvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawFrame() {
      ctx.clearRect(0, 0, width, height);

      const px = prefersReducedMotion ? 0 : currPX;
      const py = prefersReducedMotion ? 0 : currPY;
      const scrollNorm = prefersReducedMotion ? 0 : currScroll;

      // Subtle architectural dot-matrix calibration grid in upper viewport
      const pitch = 40;
      const cols = Math.ceil(width / pitch);
      const rows = Math.min(16, Math.ceil(height / pitch));
      ctx.fillStyle = 'rgba(244, 244, 246, 0.024)';
      for (let r = 1; r < rows; r += 1) {
        for (let c = 1; c < cols; c += 1) {
          if ((r + c) % 2 === 0) {
            ctx.fillRect(c * pitch, r * pitch, 1, 1);
          }
        }
      }

      // Two precision orbital arcs in the upper-right sky
      const cx = width * 0.85 + px * 14;
      const cy = height * 0.16 + py * 10 - scrollNorm * 36;
      const r1 = Math.max(width, height) * 0.33;
      const r2 = Math.max(width, height) * 0.51;

      ctx.strokeStyle = 'rgba(244, 244, 246, 0.04)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 8]);
      ctx.beginPath();
      ctx.arc(cx, cy, r1, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(244, 244, 246, 0.026)';
      ctx.beginPath();
      ctx.arc(cx, cy, r2, 0, Math.PI * 2);
      ctx.stroke();

      // Degree ticks along inner orbit
      ctx.strokeStyle = 'rgba(244, 244, 246, 0.07)';
      const tickOffset = scrollNorm * 0.35;
      for (let i = 0; i < 24; i += 1) {
        const a = (i / 24) * Math.PI * 2 + tickOffset;
        const innerR = r1 - (i % 3 === 0 ? 6 : 3);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
        ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.stroke();
      }

      // Crimson orbital telemetry marker synced to scroll trajectory
      const angle = -0.52 + scrollNorm * 1.45 + px * 0.08;
      const mx = cx + Math.cos(angle) * r1;
      const my = cy + Math.sin(angle) * r1;
      ctx.fillStyle = 'rgba(215, 25, 33, 0.22)';
      ctx.beginPath();
      ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(215, 25, 33, 0.85)';
      ctx.beginPath();
      ctx.arc(mx, my, 2, 0, Math.PI * 2);
      ctx.fill();

      // Crisp stars with subtle depth parallax
      for (const s of stars) {
        const sx = (s.rx * width + px * 18 * s.depth + width) % width;
        const sy = (s.ry * height + py * 12 * s.depth - scrollNorm * 45 * s.depth + height) % height;
        ctx.fillStyle = `rgba(244, 244, 246, ${s.alpha.toFixed(3)})`;
        ctx.fillRect(Math.round(sx), Math.round(sy), s.size, s.size);
      }
    }

    function stepCanvas() {
      rafId = null;
      if (document.hidden) return;

      const ease = 0.12;
      currPX += (targetPX - currPX) * ease;
      currPY += (targetPY - currPY) * ease;
      currScroll += (targetScroll - currScroll) * 0.18;

      drawFrame();

      const stillMoving =
        !prefersReducedMotion &&
        (Math.abs(targetPX - currPX) > 0.0008 ||
          Math.abs(targetPY - currPY) > 0.0008 ||
          Math.abs(targetScroll - currScroll) > 0.0005);

      if (stillMoving) {
        rafId = requestAnimationFrame(stepCanvas);
      }
    }

    function scheduleCanvas() {
      if (document.hidden) return;
      if (prefersReducedMotion) {
        drawFrame();
        return;
      }
      if (!rafId) {
        rafId = requestAnimationFrame(stepCanvas);
      }
    }

    resizeCanvas();
    targetScroll = getScrollRatio();
    currScroll = targetScroll;
    updateProgressBar(targetScroll);
    drawFrame();

    window.addEventListener('resize', () => {
      resizeCanvas();
      targetScroll = getScrollRatio();
      updateProgressBar(targetScroll);
      drawFrame();
    }, { passive: true });

    window.addEventListener('scroll', () => {
      targetScroll = getScrollRatio();
      updateProgressBar(targetScroll);
      scheduleCanvas();
    }, { passive: true });

    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      window.addEventListener('pointermove', (e) => {
        if (prefersReducedMotion) return;
        targetPX = (e.clientX / Math.max(1, width) - 0.5) * 2;
        targetPY = (e.clientY / Math.max(1, height) - 0.5) * 2;
        scheduleCanvas();
      }, { passive: true });
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    });
  }

  // 2. Navigation, smooth scroll, mobile menu, reliable 5-section scroll-spy
  function getScrollBehavior() {
    return prefersReducedMotion ? 'auto' : 'smooth';
  }

  document.querySelectorAll('.brand, .back-to-top').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: getScrollBehavior() });
    });
  });

  document.querySelectorAll('.back-to-work').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('work')?.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' });
    });
  });

  const burger = document.getElementById('burger');
  const navMenu = document.getElementById('nav-menu');

  function closeMenu() {
    if (!burger || !navMenu) return;
    navMenu.classList.remove('open');
    burger.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
  }

  burger?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = navMenu.classList.toggle('open');
    burger.classList.toggle('open', isOpen);
    burger.setAttribute('aria-expanded', String(isOpen));
    burger.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
  });

  navMenu?.addEventListener('click', (e) => {
    if (e.target.closest('a')) closeMenu();
  });

  document.addEventListener('click', (e) => {
    if (navMenu?.classList.contains('open') && !navMenu.contains(e.target) && !burger?.contains(e.target)) {
      closeMenu();
    }
  });

  const desktopMq = window.matchMedia('(min-width: 768px)');
  desktopMq.addEventListener('change', (e) => {
    if (e.matches) closeMenu();
  });

  const navLinks = Array.from(document.querySelectorAll('[data-nav]'));
  const spySections = navLinks
    .map((a) => document.getElementById(a.dataset.nav))
    .filter(Boolean);

  let spyTicking = false;
  function updateScrollSpy() {
    spyTicking = false;
    if (!spySections.length) return;

    const scrollY = window.scrollY;
    const viewportH = window.innerHeight;
    const docH = document.documentElement.scrollHeight;
    let activeId = '';

    // Bottom of document highlights the last visible section cleanly
    if (scrollY + viewportH >= docH - 24) {
      activeId = spySections[spySections.length - 1].id;
    } else {
      const probe = scrollY + Math.min(220, viewportH * 0.32);
      for (const sec of spySections) {
        if (sec.offsetTop <= probe) {
          activeId = sec.id;
        }
      }
    }

    navLinks.forEach((a) => {
      const isCurrent = a.dataset.nav === activeId;
      a.classList.toggle('active', isCurrent);
      if (isCurrent) {
        a.setAttribute('aria-current', 'location');
      } else {
        a.removeAttribute('aria-current');
      }
    });
  }

  window.addEventListener('scroll', () => {
    if (!spyTicking) {
      spyTicking = true;
      requestAnimationFrame(updateScrollSpy);
    }
  }, { passive: true });
  window.addEventListener('resize', updateScrollSpy, { passive: true });
  updateScrollSpy();

  // 3. Hero Studio Monitor + Bidirectional Sync with #work
  const heroCases = [
    {
      idx: '01/04',
      srIdx: 'Проект 01 из 04',
      caseId: 'charodeyka',
      status: 'Коммерческий заказ',
      isDemo: false,
      url: 'blinoed-uwu.github.io/charodeyka',
      img: 'img/case3-hero.jpg',
      alt: 'Салон красоты «Чародейка» — главный экран',
      stageLabel: 'Открыть экран проекта «Чародейка» на весь экран',
      linkLabel: 'Открыть сайт проекта «Чародейка»',
      title: 'Салон красоты «Чародейка», Тольятти',
      detail: '5 разделов прайса, блок стерильности, DIKIDI и MAX',
      stack: 'HTML / CSS / JS',
      host: '0\u00A0₽/мес',
      term: '3\u00A0дня',
      href: 'https://blinoed-uwu.github.io/charodeyka/'
    },
    {
      idx: '02/04',
      srIdx: 'Проект 02 из 04',
      caseId: 'dom-kofe',
      status: 'Флагманское 3D-демо',
      isDemo: true,
      url: 'dom-kofe / 3d demo',
      img: 'img/case-hero.jpg',
      alt: 'Кофейня «Дом Кофе» — главный экран',
      stageLabel: 'Открыть экран проекта «Дом Кофе» на весь экран',
      linkLabel: 'Открыть 3D-демо «Дом Кофе»',
      title: 'Кофейня «Дом Кофе»',
      detail: '3D-чашка, рулетки меню, десерты с БЖУ и кофе-брейк',
      stack: 'Three.js / WebGL',
      host: '0\u00A0₽/мес',
      term: '3D-демо',
      href: 'dom-kofe/index.html'
    },
    {
      idx: '03/04',
      srIdx: 'Проект 03 из 04',
      caseId: 'britva',
      status: 'Демо-концепт',
      isDemo: true,
      url: 'barbershop / demo',
      img: 'img/case2-hero.jpg',
      alt: 'Барбершоп «Бритва» — главный экран',
      stageLabel: 'Открыть экран проекта «Бритва» на весь экран',
      linkLabel: 'Открыть демо барбершопа «Бритва»',
      title: 'Барбершоп «Бритва»',
      detail: 'Без стоковых лиц, фильтр прайса и сборка записи в Telegram',
      stack: 'HTML / CSS / JS',
      host: '0\u00A0₽/мес',
      term: 'Демо',
      href: 'barbershop/index.html'
    },
    {
      idx: '04/04',
      srIdx: 'Проект 04 из 04',
      caseId: 'emal',
      status: 'Флагманское 3D-демо',
      isDemo: true,
      url: 'dentistry / 3d demo',
      img: 'img/case4-hero.jpg',
      alt: 'Клиника стоматологии «Эмаль» — 3D-диагностика эмали',
      stageLabel: 'Открыть экран проекта «Эмаль» на весь экран',
      linkLabel: 'Открыть 3D-демо клиники «Эмаль»',
      title: 'Клиника стоматологии «Эмаль»',
      detail: '3D-моляр с КТ-просветом, имплант по слоям, формула FDI и вычет 13%',
      stack: 'Three.js / WebGL',
      host: '0\u00A0₽/мес',
      term: '3D-демо',
      href: 'dentistry/index.html'
    }
  ];

  let heroCaseIndex = 0;
  const heroLedEl = document.getElementById('hero-led');
  const heroIdxSrEl = document.getElementById('hero-idx-sr');
  const heroKindEl = document.getElementById('hero-kind');
  const heroUrlEl = document.getElementById('hero-url');
  const heroStageImg = document.getElementById('hero-stage-img');
  const heroStageBtn = document.getElementById('hero-stage-btn');
  const heroMetaCopy = document.querySelector('.viewer-meta-copy');
  const heroTitleEl = document.getElementById('hero-title');
  const heroDetailEl = document.getElementById('hero-detail');
  const heroSpecStack = document.getElementById('hero-spec-stack');
  const heroSpecHost = document.getElementById('hero-spec-host');
  const heroSpecTerm = document.getElementById('hero-spec-term');
  const heroLinkEl = document.getElementById('hero-link');
  const heroJumpBtn = document.getElementById('hero-jump-btn');
  const heroSwitchIndicator = document.getElementById('hero-switch-indicator');
  const heroSwitchBtns = Array.from(document.querySelectorAll('[data-hero-case]'));

  function getActiveSlideForCase(caseId) {
    const frame = document.querySelector(`.device-frame[data-case="${caseId}"]`);
    if (!frame) return null;
    const activeIdx = Number(frame.dataset.activeIndex || '0');
    const thumbs = Array.from(frame.querySelectorAll('.thumb'));
    const target = thumbs[activeIdx] || thumbs[0];
    return target
      ? { src: target.dataset.src || '', alt: target.dataset.alt || '', index: activeIdx, frame }
      : null;
  }

  function positionHeroSwitchIndicator(index, { immediate = false } = {}) {
    const activeBtn = heroSwitchBtns[index];
    if (!heroSwitchIndicator || !activeBtn) return;
    if (immediate) {
      heroSwitchIndicator.style.transition = 'none';
    }
    heroSwitchIndicator.style.width = `${activeBtn.offsetWidth}px`;
    heroSwitchIndicator.style.height = `${activeBtn.offsetHeight}px`;
    heroSwitchIndicator.style.transform = `translate3d(${activeBtn.offsetLeft}px, ${activeBtn.offsetTop}px, 0)`;
    if (immediate) {
      requestAnimationFrame(() => {
        heroSwitchIndicator.style.transition = '';
      });
    }
  }

  window.addEventListener('resize', () => {
    positionHeroSwitchIndicator(heroCaseIndex, { immediate: true });
  }, { passive: true });

  document.fonts?.ready?.then(() => {
    positionHeroSwitchIndicator(heroCaseIndex, { immediate: true });
  });

  function applyHeroCase(index, { animate = true, syncWork = false } = {}) {
    const item = heroCases[index];
    if (!item) return;
    const changed = index !== heroCaseIndex;
    heroCaseIndex = index;

    renderLedCounter(heroLedEl, item.idx);
    if (heroIdxSrEl) heroIdxSrEl.textContent = item.srIdx;
    if (heroKindEl) {
      heroKindEl.textContent = item.status;
      heroKindEl.classList.toggle('is-demo', item.isDemo);
    }
    if (heroUrlEl) heroUrlEl.textContent = item.url;
    if (heroSpecStack) heroSpecStack.textContent = item.stack;
    if (heroSpecHost) heroSpecHost.textContent = item.host;
    if (heroSpecTerm) heroSpecTerm.textContent = item.term;
    if (heroLinkEl) {
      heroLinkEl.href = item.href;
      heroLinkEl.setAttribute('aria-label', item.linkLabel);
    }
    if (heroStageBtn) {
      heroStageBtn.setAttribute('aria-label', item.stageLabel);
    }

    heroSwitchBtns.forEach((btn, i) => {
      const active = i === index;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    positionHeroSwitchIndicator(index, { immediate: !animate || !changed });

    const syncedSlide = getActiveSlideForCase(item.caseId);
    const nextSrc = syncedSlide?.src || item.img;
    const nextAlt = syncedSlide?.alt || item.alt;

    const updateVisuals = () => {
      if (heroStageImg) {
        heroStageImg.src = nextSrc;
        heroStageImg.alt = nextAlt;
      }
      if (heroTitleEl) heroTitleEl.textContent = item.title;
      if (heroDetailEl) heroDetailEl.textContent = item.detail;
    };

    if (animate && changed) {
      swapWithBlur(heroStageImg, updateVisuals);
      swapWithBlur(heroMetaCopy, () => {});
    } else {
      updateVisuals();
    }

    if (syncWork) {
      selectCaseFromExternal(item.caseId, { forceAllFilter: false, updateUrl: true });
    }
  }

  heroSwitchBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyHeroCase(Number(btn.dataset.heroCase || '0'), { animate: true, syncWork: true });
    });
  });

  heroJumpBtn?.addEventListener('click', () => {
    const current = heroCases[heroCaseIndex];
    if (current) {
      selectCaseFromExternal(current.caseId, { forceAllFilter: true, updateUrl: true });
    }
    document.getElementById('work')?.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' });
  });

  // 4. Unified #work Case Switcher + Filters + Keyboard + URL Sync
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const caseRows = Array.from(document.querySelectorAll('.case-row[data-kind]'));
  const caseTabsContainer = document.getElementById('case-tabs');
  const caseTabs = Array.from(document.querySelectorAll('.case-tab[data-case-tab]'));
  const casesStack = document.getElementById('cases-stack');
  const casePrevBtn = document.getElementById('case-prev');
  const caseNextBtn = document.getElementById('case-next');
  const workLedEl = document.getElementById('work-led');
  const workCountEl = document.getElementById('work-count');

  let activeFilter = 'all';
  let activeCaseId = caseRows[0]?.dataset.case || 'charodeyka';

  function getFilteredRows() {
    return caseRows.filter((row) => activeFilter === 'all' || row.dataset.kind === activeFilter);
  }

  function syncUrlCase(caseId) {
    try {
      const url = new URL(window.location.href);
      if (caseId && caseId !== 'charodeyka') {
        url.searchParams.set('case', caseId);
      } else {
        url.searchParams.delete('case');
      }
      window.history.replaceState(null, '', url.toString());
    } catch {
      // ignore if restricted protocol (e.g. file://)
    }
  }

  function renderCompactCases({ animate = false, syncHero = false, updateUrl = false } = {}) {
    const visibleRows = getFilteredRows();
    if (!visibleRows.some((r) => r.dataset.case === activeCaseId)) {
      activeCaseId = visibleRows[0]?.dataset.case || '';
    }

    const applyDOM = () => {
      caseRows.forEach((row) => {
        row.hidden = row.dataset.case !== activeCaseId;
      });
    };

    if (animate) {
      swapWithBlur(casesStack, applyDOM);
    } else {
      applyDOM();
    }

    caseTabs.forEach((tab) => {
      const id = tab.dataset.caseTab;
      const row = caseRows.find((r) => r.dataset.case === id);
      const allowed = row ? (activeFilter === 'all' || row.dataset.kind === activeFilter) : false;
      tab.hidden = !allowed;
      const isCurrent = id === activeCaseId;
      tab.classList.toggle('active', isCurrent);
      tab.setAttribute('aria-selected', String(isCurrent));
      tab.setAttribute('tabindex', isCurrent ? '0' : '-1');
    });

    const singleItem = visibleRows.length <= 1;
    if (casePrevBtn) {
      casePrevBtn.disabled = singleItem;
      casePrevBtn.setAttribute('aria-disabled', String(singleItem));
    }
    if (caseNextBtn) {
      caseNextBtn.disabled = singleItem;
      caseNextBtn.setAttribute('aria-disabled', String(singleItem));
    }

    const activePos = Math.max(1, visibleRows.findIndex((r) => r.dataset.case === activeCaseId) + 1);
    const total = visibleRows.length;
    const ledText = `${String(activePos).padStart(2, '0')}/${String(total).padStart(2, '0')}`;
    renderLedCounter(workLedEl, ledText);

    if (workCountEl) {
      workCountEl.textContent = total === 1
        ? 'Показан 1 проект из 1'
        : `Показан ${activePos}-й проект из ${total}`;
    }

    if (syncHero) {
      const heroIdx = heroCases.findIndex((c) => c.caseId === activeCaseId);
      if (heroIdx !== -1 && heroIdx !== heroCaseIndex) {
        applyHeroCase(heroIdx, { animate: true, syncWork: false });
      }
    }

    if (updateUrl && activeCaseId) {
      syncUrlCase(activeCaseId);
    }
  }

  function selectCaseFromExternal(caseId, { forceAllFilter = false, updateUrl = false } = {}) {
    const targetRow = caseRows.find((r) => r.dataset.case === caseId);
    if (!targetRow) return;

    const currentlyAllowed = activeFilter === 'all' || targetRow.dataset.kind === activeFilter;
    if (!currentlyAllowed) {
      if (!forceAllFilter) return;
      activeFilter = 'all';
      filterBtns.forEach((b) => {
        const active = b.dataset.filter === 'all';
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    }

    const changed = activeCaseId !== caseId;
    activeCaseId = caseId;
    renderCompactCases({ animate: changed, syncHero: false, updateUrl });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextFilter = btn.dataset.filter || 'all';
      if (nextFilter === activeFilter) return;
      activeFilter = nextFilter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderCompactCases({ animate: true, syncHero: true, updateUrl: true });
    });
  });

  caseTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const nextId = tab.dataset.caseTab || activeCaseId;
      if (nextId === activeCaseId) return;
      activeCaseId = nextId;
      renderCompactCases({ animate: true, syncHero: true, updateUrl: true });
    });
  });

  caseTabsContainer?.addEventListener('keydown', (e) => {
    const visibleTabs = caseTabs.filter((t) => !t.hidden);
    if (visibleTabs.length <= 1) return;
    const currentIdx = visibleTabs.indexOf(document.activeElement);
    if (currentIdx === -1) return;

    let nextIdx = currentIdx;
    if (e.key === 'ArrowRight') nextIdx = (currentIdx + 1) % visibleTabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (currentIdx - 1 + visibleTabs.length) % visibleTabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = visibleTabs.length - 1;
    else return;

    e.preventDefault();
    const targetTab = visibleTabs[nextIdx];
    activeCaseId = targetTab.dataset.caseTab || activeCaseId;
    renderCompactCases({ animate: true, syncHero: true, updateUrl: true });
    targetTab.focus();
  });

  function stepCompactCase(delta) {
    const visibleRows = getFilteredRows();
    if (visibleRows.length <= 1) return;
    const idx = visibleRows.findIndex((r) => r.dataset.case === activeCaseId);
    const nextIdx = (idx + delta + visibleRows.length) % visibleRows.length;
    activeCaseId = visibleRows[nextIdx].dataset.case || activeCaseId;
    renderCompactCases({ animate: true, syncHero: true, updateUrl: true });
  }

  casePrevBtn?.addEventListener('click', () => stepCompactCase(-1));
  caseNextBtn?.addEventListener('click', () => stepCompactCase(1));

  // Deep-link initial state from ?case=
  try {
    const initialParam = new URLSearchParams(window.location.search).get('case');
    if (initialParam && caseRows.some((r) => r.dataset.case === initialParam)) {
      activeCaseId = initialParam;
      const hIdx = heroCases.findIndex((c) => c.caseId === initialParam);
      if (hIdx !== -1) heroCaseIndex = hIdx;
    }
  } catch {
    // ignore URL parsing errors
  }

  applyHeroCase(heroCaseIndex, { animate: false, syncWork: false });
  renderCompactCases({ animate: false, syncHero: false, updateUrl: false });

  // 5. Device viewers + Lightbox (scroll-safe close, preventScroll focus return, swipe velocity)
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');

  let currentSlides = [];
  let currentIndex = 0;
  let activeFrameRef = null;
  let lastFocusedEl = null;
  let lightboxCloseTimer = null;
  let touchStartX = 0;
  let touchStartTime = 0;
  let touchIgnored = false;

  function setFrameSlide(frame, idx, { animate = true } = {}) {
    if (!frame) return;
    const stageImg = frame.querySelector('.device-stage img');
    const thumbs = Array.from(frame.querySelectorAll('.thumb'));
    const targetBtn = thumbs[idx];
    if (!targetBtn) return;

    const prevIdx = Number(frame.dataset.activeIndex || '0');
    thumbs.forEach((t, i) => {
      const active = i === idx;
      t.classList.toggle('active', active);
      t.setAttribute('aria-pressed', String(active));
    });

    const applyImg = () => {
      if (stageImg) {
        stageImg.src = targetBtn.dataset.src || '';
        stageImg.alt = targetBtn.dataset.alt || '';
      }
    };

    if (animate && prevIdx !== idx) {
      swapWithBlur(stageImg, applyImg);
    } else {
      applyImg();
    }
    frame.dataset.activeIndex = String(idx);

    // Sync hero preview if showing the same project
    if (heroCases[heroCaseIndex]?.caseId === frame.dataset.case && heroStageImg) {
      heroStageImg.src = targetBtn.dataset.src || '';
      heroStageImg.alt = targetBtn.dataset.alt || '';
    }
  }

  function renderLightboxSlide(animate = false) {
    if (!currentSlides.length || !lightboxImg || !lightboxCaption) return;
    const slide = currentSlides[currentIndex];
    const num = String(currentIndex + 1).padStart(2, '0');
    const total = String(currentSlides.length).padStart(2, '0');

    const update = () => {
      lightboxImg.src = slide.src;
      lightboxImg.alt = slide.alt;
      lightboxCaption.textContent = `${num} / ${total} — ${slide.alt}`;
    };

    if (animate) {
      swapWithBlur(lightboxImg, update);
    } else {
      update();
    }

    if (activeFrameRef) {
      setFrameSlide(activeFrameRef, currentIndex, { animate: false });
    }
  }

  function lockBodyScroll() {
    document.body.classList.add('lightbox-open');
  }

  function unlockBodyScroll() {
    document.body.classList.remove('lightbox-open');
  }

  function openLightbox(slides, startIndex, frameRef = null) {
    if (!lightbox || !slides.length) return;
    clearTimeout(lightboxCloseTimer);
    lastFocusedEl = document.activeElement;
    activeFrameRef = frameRef;
    currentSlides = slides;
    currentIndex = Math.max(0, Math.min(startIndex, slides.length - 1));
    renderLightboxSlide(false);
    lockBodyScroll();
    lightbox.hidden = false;
    requestAnimationFrame(() => {
      lightbox.classList.add('open');
      lightboxClose?.focus({ preventScroll: true });
    });
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    clearTimeout(lightboxCloseTimer);
    lightbox.classList.remove('open');
    const finishClose = () => {
      lightbox.hidden = true;
      unlockBodyScroll();
      if (lastFocusedEl && lastFocusedEl.isConnected && typeof lastFocusedEl.focus === 'function') {
        lastFocusedEl.focus({ preventScroll: true });
      }
      lastFocusedEl = null;
    };
    if (prefersReducedMotion) {
      finishClose();
    } else {
      lightboxCloseTimer = setTimeout(finishClose, 185);
    }
  }

  function stepLightbox(delta) {
    if (!currentSlides.length) return;
    currentIndex = (currentIndex + delta + currentSlides.length) % currentSlides.length;
    renderLightboxSlide(true);
  }

  document.querySelectorAll('.device-frame').forEach((frame) => {
    const stage = frame.querySelector('.device-stage');
    const thumbs = Array.from(frame.querySelectorAll('.thumb'));

    thumbs.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        setFrameSlide(frame, idx, { animate: true });
      });
    });

    stage?.addEventListener('click', () => {
      const slides = thumbs.map((t) => ({
        src: t.dataset.src || '',
        alt: t.dataset.alt || ''
      }));
      const activeIdx = Number(frame.dataset.activeIndex || '0');
      openLightbox(slides, activeIdx, frame);
    });
  });

  heroStageBtn?.addEventListener('click', () => {
    const currentHero = heroCases[heroCaseIndex];
    const matchingFrame = document.querySelector(`.device-frame[data-case="${currentHero.caseId}"]`);
    if (matchingFrame) {
      const thumbs = Array.from(matchingFrame.querySelectorAll('.thumb'));
      const slides = thumbs.map((t) => ({
        src: t.dataset.src || '',
        alt: t.dataset.alt || ''
      }));
      const activeIdx = Number(matchingFrame.dataset.activeIndex || '0');
      openLightbox(slides, activeIdx, matchingFrame);
    }
  });

  lightboxClose?.addEventListener('click', closeLightbox);
  lightboxPrev?.addEventListener('click', () => stepLightbox(-1));
  lightboxNext?.addEventListener('click', () => stepLightbox(1));
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  lightbox?.addEventListener('touchstart', (e) => {
    if (e.touches.length > 1) {
      touchIgnored = true;
      return;
    }
    touchIgnored = false;
    touchStartX = e.changedTouches[0]?.clientX || 0;
    touchStartTime = performance.now();
  }, { passive: true });

  lightbox?.addEventListener('touchend', (e) => {
    if (touchIgnored) return;
    const endX = e.changedTouches[0]?.clientX || 0;
    const dx = endX - touchStartX;
    const elapsed = Math.max(1, performance.now() - touchStartTime);
    const velocity = Math.abs(dx) / elapsed;
    if (Math.abs(dx) > 40 || (Math.abs(dx) > 18 && velocity > 0.14)) {
      stepLightbox(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeLightbox();
      closeMenu();
    }
    if (lightbox && !lightbox.hidden) {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepLightbox(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepLightbox(1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        currentIndex = 0;
        renderLightboxSlide(true);
      } else if (e.key === 'End') {
        e.preventDefault();
        currentIndex = currentSlides.length - 1;
        renderLightboxSlide(true);
      } else if (e.key === 'Tab') {
        const focusables = [lightboxClose, lightboxPrev, lightboxNext].filter(Boolean);
        if (!focusables.length) return;
        const idx = focusables.indexOf(document.activeElement);
        e.preventDefault();
        if (e.shiftKey) {
          focusables[(idx - 1 + focusables.length) % focusables.length].focus();
        } else {
          focusables[(idx + 1) % focusables.length].focus();
        }
      }
    }
  });

  // 6. Interactive 3-Day Signal-Path Timeline (#process)
  const processStages = [
    {
      client: 'Ссылка на Яндекс Карты, 2ГИС или DIKIDI и пара пожеланий по стилю — займёт 5 минут.',
      output: 'Разбираю прайс, отбираю лучшие фото, фиксирую структуру экранов и сразу сажусь за вёрстку.'
    },
    {
      client: 'Открываете живую ссылку на своём телефоне и смотрите, всё ли считывается за 5 секунд.',
      output: 'Полноценный рабочий черновик на реальном адресе — с прайсом, кнопками записи и адаптацией под мобильные.'
    },
    {
      client: 'Пишете списком или голосовым, что поправить: тексты, порядок блоков, фото или акценты.',
      output: 'Вношу все правки бесплатно и без ограничений до полного совпадения с тем, как вы видите бизнес.'
    },
    {
      client: 'Принимаете итоговую версию и переводите оплату по СБП только после полной проверки.',
      output: 'Публикую сайт на бесплатном GitHub Pages (0\u00A0₽/мес), отдаю исходники и помогаю поставить ссылку в Карты, 2ГИС и DIKIDI.'
    }
  ];

  const timelineSteps = Array.from(document.querySelectorAll('.timeline-step[data-step]'));
  const timelineBtns = Array.from(document.querySelectorAll('[data-step-btn]'));
  const signalRail = document.querySelector('.signal-rail');
  const signalRailFill = document.getElementById('signal-rail-fill');
  const signalReadout = document.getElementById('signal-readout');
  const signalClientEl = document.getElementById('signal-client');
  const signalOutputEl = document.getElementById('signal-output');
  let activeProcessStep = 0;

  function syncSignalRail(stepIdx) {
    if (!signalRail || !signalRailFill) return;
    const activeStep = timelineSteps[stepIdx];
    const node = activeStep?.querySelector('.timeline-node');
    const railRect = signalRail.getBoundingClientRect();
    if (!node || railRect.width <= 0) return;
    const nodeRect = node.getBoundingClientRect();
    const centerRatio = (nodeRect.left + nodeRect.width / 2 - railRect.left) / railRect.width;
    const clamped = Math.max(0.006, Math.min(1, centerRatio));
    signalRailFill.style.transform = `scaleX(${clamped.toFixed(4)})`;
  }

  function setProcessStep(stepIdx, { animate = true } = {}) {
    const stage = processStages[stepIdx];
    if (!stage) return;
    const changed = stepIdx !== activeProcessStep;
    activeProcessStep = stepIdx;

    timelineSteps.forEach((li, i) => {
      li.classList.toggle('is-active', i === stepIdx);
      li.classList.toggle('is-passed', i < stepIdx);
    });

    timelineBtns.forEach((btn, i) => {
      btn.setAttribute('aria-pressed', String(i === stepIdx));
    });

    syncSignalRail(stepIdx);

    const updateReadout = () => {
      if (signalClientEl) signalClientEl.textContent = stage.client;
      if (signalOutputEl) signalOutputEl.textContent = stage.output;
    };

    if (animate && changed) {
      swapWithBlur(signalReadout, updateReadout);
    } else {
      updateReadout();
    }
  }

  window.addEventListener('resize', () => syncSignalRail(activeProcessStep), { passive: true });

  timelineBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setProcessStep(Number(btn.dataset.stepBtn || '0'), { animate: true });
    });

    btn.addEventListener('keydown', (e) => {
      const idx = Number(btn.dataset.stepBtn || '0');
      let next = idx;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (idx + 1) % timelineBtns.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (idx - 1 + timelineBtns.length) % timelineBtns.length;
      else return;
      e.preventDefault();
      setProcessStep(next, { animate: true });
      timelineBtns[next]?.focus();
    });
  });
  setProcessStep(0, { animate: false });

  // 7. Live Telegram Dispatch Composer (#contact) + Inline Checkmark Morph
  const nicheTemplates = {
    beauty: {
      base: 'Привет! Нужен сайт для салона красоты по стартовой цене 2 500 ₽.',
      suffix: 'Вот ссылка на наши Карты / DIKIDI: '
    },
    barber: {
      base: 'Привет! Нужен сайт для барбершопа по стартовой цене 2 500 ₽.',
      suffix: 'Вот ссылка на наши Карты / YClients: '
    },
    coffee: {
      base: 'Привет! Нужен сайт для кофейни по стартовой цене 2 500 ₽.',
      suffix: 'Вот ссылка на наши Карты / соцсети: '
    },
    dental: {
      base: 'Привет! Нужен сайт для стоматологии по стартовой цене 2 500 ₽.',
      suffix: 'Вот ссылка на наши Карты / сайт клиники: '
    },
    other: {
      base: 'Привет! Хочу обсудить сайт для бизнеса за 2 500 ₽.',
      suffix: 'Расскажу коротко о проекте: '
    }
  };

  const nicheBtns = Array.from(document.querySelectorAll('.niche-btn'));
  const clientRefInput = document.getElementById('client-ref');
  const nichePreview = document.getElementById('niche-preview');
  const tgDirectLink = document.getElementById('tg-direct-link');
  let activeNiche = 'beauty';

  function buildDispatchMessage() {
    const tpl = nicheTemplates[activeNiche] || nicheTemplates.beauty;
    const rawRef = (clientRefInput?.value || '').trim();
    if (rawRef) {
      return `${tpl.base} ${tpl.suffix}${rawRef}`;
    }
    return `${tpl.base} ${tpl.suffix}`;
  }

  function updateDispatchPreview() {
    const msg = buildDispatchMessage();
    if (nichePreview) {
      nichePreview.textContent = `«${msg}»`;
    }
    if (tgDirectLink) {
      tgDirectLink.href = `https://t.me/phant0mnight?text=${encodeURIComponent(msg)}`;
    }
  }

  nicheBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeNiche = btn.dataset.niche || 'beauty';
      nicheBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      updateDispatchPreview();
    });
  });

  clientRefInput?.addEventListener('input', updateDispatchPreview);
  updateDispatchPreview();

  // Copy helpers with inline checkmark morph + accessible toast
  const copyTgBtn = document.getElementById('copy-tg');
  const copyDraftBtn = document.getElementById('copy-draft');
  const toast = document.getElementById('toast');
  let toastHideTimer = null;
  let toastVisibleTimer = null;
  const copyBtnTimers = new WeakMap();

  function showToast(text) {
    if (!toast) return;
    clearTimeout(toastHideTimer);
    clearTimeout(toastVisibleTimer);
    toast.textContent = text;
    toast.hidden = false;
    requestAnimationFrame(() => toast.classList.add('show'));
    toastVisibleTimer = setTimeout(() => {
      toast.classList.remove('show');
      toastHideTimer = setTimeout(() => {
        toast.hidden = true;
      }, 280);
    }, 2400);
  }

  function flashCopyButton(btn, successText) {
    if (!btn) return;
    const labelEl = btn.querySelector('.copy-label');
    if (!btn.dataset.originalLabel && labelEl) {
      btn.dataset.originalLabel = labelEl.textContent || '';
    }
    const prevTimer = copyBtnTimers.get(btn);
    if (prevTimer) clearTimeout(prevTimer);

    btn.classList.add('is-copied');
    if (labelEl) labelEl.textContent = successText;

    const timer = setTimeout(() => {
      btn.classList.remove('is-copied');
      if (labelEl && btn.dataset.originalLabel) {
        labelEl.textContent = btn.dataset.originalLabel;
      }
      copyBtnTimers.delete(btn);
    }, 2000);
    copyBtnTimers.set(btn, timer);
  }

  function fallbackCopy(value) {
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  async function copyText(value) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(value);
        return true;
      } catch {
        // fall through to textarea fallback
      }
    }
    return fallbackCopy(value);
  }

  copyTgBtn?.addEventListener('click', async () => {
    const value = copyTgBtn.dataset.copy || '@phant0mnight';
    const ok = await copyText(value);
    if (ok) {
      flashCopyButton(copyTgBtn, 'Скопировано');
      showToast(`Скопировано: ${value}`);
    } else {
      showToast(`Ник в Telegram: ${value}`);
    }
  });

  copyDraftBtn?.addEventListener('click', async () => {
    const draft = buildDispatchMessage().trim();
    const ok = await copyText(draft);
    if (ok) {
      flashCopyButton(copyDraftBtn, 'Текст скопирован');
      showToast('Текст сообщения скопирован');
    } else {
      showToast('Скопируйте текст из окна выше');
    }
  });

  // 8. Smooth WAI-ARIA FAQ Accordions (#faq)
  const faqTriggers = Array.from(document.querySelectorAll('.faq-trigger'));
  faqTriggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      const panelId = btn.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      const nextExpanded = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(nextExpanded));
      panel?.classList.toggle('is-open', nextExpanded);
    });
  });
})();
