'use strict';

(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Subtle Nothing / Space Observatory background canvas
  const spaceCanvas = document.getElementById('space-canvas');
  if (spaceCanvas && spaceCanvas.getContext) {
    const ctx = spaceCanvas.getContext('2d');
    let width = 0;
    let height = 0;
    let rafId = null;

    const stars = Array.from({ length: 58 }, (_, i) => ({
      rx: ((i * 73 + 19) % 997) / 997,
      ry: ((i * 191 + 43) % 991) / 991,
      size: i % 5 === 0 ? 1.5 : i % 2 === 0 ? 1.0 : 0.7,
      baseAlpha: 0.14 + ((i * 37) % 30) / 100,
      phase: (i * 1.17) % (Math.PI * 2),
      speed: 0.0005 + ((i * 13) % 10) * 0.00008
    }));

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      spaceCanvas.width = Math.floor(width * dpr);
      spaceCanvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawFrame(now) {
      ctx.clearRect(0, 0, width, height);

      // Two subtle orbital arcs in the upper-right sky
      const cx = width * 0.84;
      const cy = height * 0.16;
      const r1 = Math.max(width, height) * 0.34;
      const r2 = Math.max(width, height) * 0.52;

      ctx.strokeStyle = 'rgba(245, 245, 247, 0.035)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 8]);
      ctx.beginPath();
      ctx.arc(cx, cy, r1, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(245, 245, 247, 0.025)';
      ctx.beginPath();
      ctx.arc(cx, cy, r2, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle degree ticks along the inner orbital arc
      ctx.strokeStyle = 'rgba(245, 245, 247, 0.06)';
      for (let i = 0; i < 24; i += 1) {
        const a = (i / 24) * Math.PI * 2;
        const innerR = r1 - (i % 3 === 0 ? 6 : 3);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
        ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.stroke();
      }

      // Tiny orbital marker dot
      const angle = prefersReducedMotion ? -0.45 : -0.45 + now * 0.000035;
      const mx = cx + Math.cos(angle) * r1;
      const my = cy + Math.sin(angle) * r1;
      ctx.fillStyle = 'rgba(215, 25, 33, 0.55)';
      ctx.beginPath();
      ctx.arc(mx, my, 2, 0, Math.PI * 2);
      ctx.fill();

      // Crisp stars
      for (const s of stars) {
        const twinkle = prefersReducedMotion ? 1 : 0.72 + 0.28 * Math.sin(s.phase + now * s.speed);
        ctx.fillStyle = `rgba(245, 245, 247, ${(s.baseAlpha * twinkle).toFixed(3)})`;
        ctx.fillRect(Math.round(s.rx * width), Math.round(s.ry * height), s.size, s.size);
      }
    }

    function loop(now) {
      if (!document.hidden && !prefersReducedMotion) {
        drawFrame(now);
        rafId = requestAnimationFrame(loop);
      }
    }

    resizeCanvas();
    drawFrame(0);
    if (!prefersReducedMotion) {
      rafId = requestAnimationFrame(loop);
    }

    window.addEventListener('resize', () => {
      resizeCanvas();
      drawFrame(performance.now());
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && !prefersReducedMotion && !rafId) {
        rafId = requestAnimationFrame(loop);
      }
    });
  }

  // 2. Navigation, smooth scroll-to-top, mobile menu, scroll-spy
  const scrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';
  document.querySelectorAll('.brand, .back-to-top').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: scrollBehavior });
    });
  });

  document.querySelectorAll('.back-to-work').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('work')?.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
    });
  });

  const burger = document.getElementById('burger');
  const navMenu = document.getElementById('nav-menu');

  function closeMenu() {
    if (!burger || !navMenu) return;
    navMenu.classList.remove('open');
    burger.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
  }

  burger?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = navMenu.classList.toggle('open');
    burger.classList.toggle('open', isOpen);
    burger.setAttribute('aria-expanded', String(isOpen));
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
  const sections = navLinks
    .map((a) => document.getElementById(a.dataset.nav))
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          navLinks.forEach((a) => {
            a.classList.toggle('active', a.dataset.nav === id);
          });
        }
      });
    }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
    sections.forEach((sec) => spy.observe(sec));
  }

  // 3. Hero Telemetry Viewer
  const heroCases = [
    {
      idx: '01 / 03',
      caseId: 'charodeyka',
      status: 'Коммерческий заказ',
      isDemo: false,
      url: 'blinoed-uwu.github.io/charodeyka',
      img: 'img/case3-hero.jpg',
      alt: 'Салон красоты «Чародейка» — главный экран',
      title: 'Салон красоты «Чародейка», Тольятти',
      detail: 'Тольятти · 5 разделов прайса · DIKIDI + MAX',
      href: 'https://blinoed-uwu.github.io/charodeyka/'
    },
    {
      idx: '02 / 03',
      caseId: 'dom-kofe',
      status: 'Флагманское демо · 3D',
      isDemo: true,
      url: 'dom-kofe / 3d demo',
      img: 'img/case-hero.jpg',
      alt: 'Кофейня «Дом Кофе» — главный экран',
      title: 'Кофейня «Дом Кофе»',
      detail: '3D-чашка, рулетки меню, реверс-анимация и кейтеринг',
      href: 'dom-kofe/index.html'
    },
    {
      idx: '03 / 03',
      caseId: 'britva',
      status: 'Демо-концепт',
      isDemo: true,
      url: 'barbershop / demo',
      img: 'img/case2-hero.jpg',
      alt: 'Барбершоп «Бритва» — главный экран',
      title: 'Барбершоп «Бритва»',
      detail: 'Прайс, слоты под фото клиента и запись в Telegram',
      href: 'barbershop/index.html'
    }
  ];

  let heroCaseIndex = 0;
  const heroIdxEl = document.getElementById('hero-idx');
  const heroKindEl = document.getElementById('hero-kind');
  const heroUrlEl = document.getElementById('hero-url');
  const heroStageImg = document.getElementById('hero-stage-img');
  const heroStageBtn = document.getElementById('hero-stage-btn');
  const heroTitleEl = document.getElementById('hero-title');
  const heroDetailEl = document.getElementById('hero-detail');
  const heroLinkEl = document.getElementById('hero-link');
  const heroSwitchBtns = Array.from(document.querySelectorAll('[data-hero-case]'));

  function setHeroCase(index) {
    const item = heroCases[index];
    if (!item) return;
    heroCaseIndex = index;
    if (heroIdxEl) heroIdxEl.textContent = item.idx;
    if (heroKindEl) {
      heroKindEl.textContent = item.status;
      heroKindEl.classList.toggle('is-demo', item.isDemo);
    }
    if (heroUrlEl) heroUrlEl.textContent = item.url;
    if (heroStageImg) {
      heroStageImg.src = item.img;
      heroStageImg.alt = item.alt;
    }
    if (heroTitleEl) heroTitleEl.textContent = item.title;
    if (heroDetailEl) heroDetailEl.textContent = item.detail;
    if (heroLinkEl) heroLinkEl.href = item.href;

    heroSwitchBtns.forEach((btn, i) => {
      const active = i === index;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  heroSwitchBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setHeroCase(Number(btn.dataset.heroCase || '0'));
    });
  });

  // 4. Case filters + single-project compact switcher
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const caseRows = Array.from(document.querySelectorAll('.case-row[data-kind]'));
  const caseTabs = Array.from(document.querySelectorAll('.case-tab[data-case-tab]'));
  const casePrevBtn = document.getElementById('case-prev');
  const caseNextBtn = document.getElementById('case-next');
  const workCount = document.getElementById('work-count');

  let activeFilter = 'all';
  let activeCaseId = caseRows[0]?.dataset.case || 'charodeyka';

  function getFilteredRows() {
    return caseRows.filter((row) => activeFilter === 'all' || row.dataset.kind === activeFilter);
  }

  function renderCompactCases() {
    const visibleRows = getFilteredRows();
    if (!visibleRows.some((r) => r.dataset.case === activeCaseId)) {
      activeCaseId = visibleRows[0]?.dataset.case || '';
    }

    caseRows.forEach((row) => {
      row.hidden = row.dataset.case !== activeCaseId;
    });

    caseTabs.forEach((tab) => {
      const id = tab.dataset.caseTab;
      const row = caseRows.find((r) => r.dataset.case === id);
      const allowed = row ? (activeFilter === 'all' || row.dataset.kind === activeFilter) : false;
      tab.hidden = !allowed;
      const isCurrent = id === activeCaseId;
      tab.classList.toggle('active', isCurrent);
      tab.setAttribute('aria-pressed', String(isCurrent));
    });

    const activePos = Math.max(1, visibleRows.findIndex((r) => r.dataset.case === activeCaseId) + 1);
    const total = visibleRows.length;
    if (workCount) {
      workCount.textContent = `${String(activePos).padStart(2, '0')} / ${String(total).padStart(2, '0')} · показан 1 проект`;
    }
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter || 'all';
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderCompactCases();
    });
  });

  caseTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeCaseId = tab.dataset.caseTab || activeCaseId;
      renderCompactCases();
    });
  });

  function stepCompactCase(delta) {
    const visibleRows = getFilteredRows();
    if (visibleRows.length <= 1) return;
    const idx = visibleRows.findIndex((r) => r.dataset.case === activeCaseId);
    const nextIdx = (idx + delta + visibleRows.length) % visibleRows.length;
    activeCaseId = visibleRows[nextIdx].dataset.case || activeCaseId;
    renderCompactCases();
  }

  casePrevBtn?.addEventListener('click', () => stepCompactCase(-1));
  caseNextBtn?.addEventListener('click', () => stepCompactCase(1));
  renderCompactCases();

  // 5. Device viewers + Lightbox (with scroll lock, focus trap, swipe, timer cleanup)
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

  function setFrameSlide(frame, idx) {
    if (!frame) return;
    const stageImg = frame.querySelector('.device-stage img');
    const thumbs = Array.from(frame.querySelectorAll('.thumb'));
    const targetBtn = thumbs[idx];
    if (!targetBtn) return;

    thumbs.forEach((t, i) => {
      const active = i === idx;
      t.classList.toggle('active', active);
      t.setAttribute('aria-pressed', String(active));
    });

    if (stageImg) {
      stageImg.src = targetBtn.dataset.src || '';
      stageImg.alt = targetBtn.dataset.alt || '';
    }
    frame.dataset.activeIndex = String(idx);
  }

  function renderLightboxSlide() {
    if (!currentSlides.length || !lightboxImg || !lightboxCaption) return;
    const slide = currentSlides[currentIndex];
    lightboxImg.src = slide.src;
    lightboxImg.alt = slide.alt;
    const num = String(currentIndex + 1).padStart(2, '0');
    const total = String(currentSlides.length).padStart(2, '0');
    lightboxCaption.textContent = `${num} / ${total} · ${slide.alt}`;
    if (activeFrameRef) {
      setFrameSlide(activeFrameRef, currentIndex);
    }
  }

  function lockBodyScroll() {
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    document.body.classList.add('lightbox-open');
  }

  function unlockBodyScroll() {
    document.body.classList.remove('lightbox-open');
    document.body.style.paddingRight = '';
  }

  function openLightbox(slides, startIndex, frameRef = null) {
    if (!lightbox || !slides.length) return;
    clearTimeout(lightboxCloseTimer);
    lastFocusedEl = document.activeElement;
    activeFrameRef = frameRef;
    currentSlides = slides;
    currentIndex = startIndex;
    renderLightboxSlide();
    lockBodyScroll();
    lightbox.hidden = false;
    requestAnimationFrame(() => {
      lightbox.classList.add('open');
      lightboxClose?.focus();
    });
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    clearTimeout(lightboxCloseTimer);
    lightbox.classList.remove('open');
    unlockBodyScroll();
    lightboxCloseTimer = setTimeout(() => {
      lightbox.hidden = true;
      if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
        lastFocusedEl.focus();
      }
    }, 180);
  }

  function stepLightbox(delta) {
    if (!currentSlides.length) return;
    currentIndex = (currentIndex + delta + currentSlides.length) % currentSlides.length;
    renderLightboxSlide();
  }

  document.querySelectorAll('.device-frame').forEach((frame) => {
    const stage = frame.querySelector('.device-stage');
    const thumbs = Array.from(frame.querySelectorAll('.thumb'));

    thumbs.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        setFrameSlide(frame, idx);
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
      openLightbox(slides, 0, matchingFrame);
    }
  });

  lightboxClose?.addEventListener('click', closeLightbox);
  lightboxPrev?.addEventListener('click', () => stepLightbox(-1));
  lightboxNext?.addEventListener('click', () => stepLightbox(1));
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  lightbox?.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0]?.clientX || 0;
  }, { passive: true });

  lightbox?.addEventListener('touchend', (e) => {
    const endX = e.changedTouches[0]?.clientX || 0;
    const dx = endX - touchStartX;
    if (Math.abs(dx) > 40) {
      stepLightbox(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeLightbox();
      closeMenu();
    }
    if (lightbox && !lightbox.hidden) {
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
      if (e.key === 'Tab') {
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

  // 6. Niche prefill builder in Contact
  const nicheMessages = {
    beauty: 'Привет! Нужен сайт для салона красоты по стартовой цене 2 500 ₽. Вот ссылка на наши Карты / DIKIDI: ',
    barber: 'Привет! Нужен сайт для барбершопа по стартовой цене 2 500 ₽. Вот ссылка на наши Карты / YClients: ',
    coffee: 'Привет! Нужен сайт для кофейни по стартовой цене 2 500 ₽. Вот ссылка на наши Карты / соцсети: ',
    other: 'Привет! Хочу обсудить сайт для бизнеса за 2 500 ₽. Расскажу коротко о проекте: '
  };

  const nicheBtns = Array.from(document.querySelectorAll('.niche-btn'));
  const nichePreview = document.getElementById('niche-preview');
  const tgDirectLink = document.getElementById('tg-direct-link');

  nicheBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.niche || 'beauty';
      const msg = nicheMessages[key] || nicheMessages.beauty;
      nicheBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      if (nichePreview) {
        nichePreview.textContent = `«${msg}»`;
      }
      if (tgDirectLink) {
        tgDirectLink.href = `https://t.me/phant0mnight?text=${encodeURIComponent(msg)}`;
      }
    });
  });

  // 7. Copy @phant0mnight with fallback and safe toast timers
  const copyBtn = document.getElementById('copy-tg');
  const toast = document.getElementById('toast');
  let toastHideTimer = null;
  let toastVisibleTimer = null;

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
      }, 180);
    }, 2400);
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

  copyBtn?.addEventListener('click', async () => {
    const value = copyBtn.dataset.copy || '@phant0mnight';
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(value);
        showToast(`Скопировано: ${value}`);
        return;
      } catch {
        // fall through to textarea fallback
      }
    }
    if (fallbackCopy(value)) {
      showToast(`Скопировано: ${value}`);
    } else {
      showToast(`Ник в Telegram: ${value}`);
    }
  });

  // 8. Section reveal
  const revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObs = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' });
    revealEls.forEach((el) => revealObs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }
})();
