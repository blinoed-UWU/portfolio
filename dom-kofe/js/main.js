/* Дом Кофе — интерактив. Без зависимостей. */

(function () {
  'use strict';

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- шапка: тень при прокрутке ---------- */

  var header = document.querySelector('[data-header]');

  function onScrollHeader() {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  /* ---------- статус «открыто / закрыто» ---------- */
  /* Часы работы: ежедневно 8:00–22:00 */

  var OPEN_H = 8;
  var CLOSE_H = 22;

  function isOpenNow() {
    var h = new Date().getHours();
    return h >= OPEN_H && h < CLOSE_H;
  }

  var chip = document.querySelector('.status-chip');
  if (chip) {
    var chipText = chip.querySelector('[data-open-text]');
    chip.classList.toggle('is-closed', !isOpenNow());
    if (chipText) {
      chipText.textContent = isOpenNow()
        ? 'Открыто — до ' + CLOSE_H + ':00'
        : 'Закрыто — откроемся в ' + OPEN_H + ':00';
    }
  }

  var contactStatus = document.querySelector('.contact-card [data-open-status]');
  if (contactStatus) {
    contactStatus.textContent = isOpenNow()
      ? 'сейчас открыто — заходите'
      : 'сейчас закрыто — увидимся завтра';
  }

  /* ---------- бургер и мобильное меню ---------- */

  var burger = document.querySelector('[data-burger]');
  var mobileMenu = document.querySelector('[data-mobile-menu]');
  var menuCloseTimer = null;

  function openMenu() {
    clearTimeout(menuCloseTimer);
    mobileMenu.hidden = false;
    void mobileMenu.offsetHeight; /* принудительный reflow, чтобы transition сработал */
    mobileMenu.classList.add('is-open');
    burger.classList.add('is-open');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Закрыть меню');
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    mobileMenu.classList.remove('is-open');
    burger.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    document.body.style.overflow = '';
    menuCloseTimer = setTimeout(function () {
      mobileMenu.hidden = true;
    }, 320);
  }

  if (burger && mobileMenu) {
    burger.addEventListener('click', function () {
      if (mobileMenu.classList.contains('is-open')) closeMenu();
      else openMenu();
    });

    mobileMenu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
        closeMenu();
        burger.focus();
      }
    });
  }

  /* ---------- появление блоков при прокрутке ---------- */

  var revealTargets = document.querySelectorAll(
    '.section-kicker, .section-title, .about-intro, .fact, .menu-group, .menu-note,' +
    '.catering-grid, .catering-steps .step, .catering-cta, .gallery-intro, .gallery-card,' +
    '.review, .contact-card, .contacts-line, .hero-inner > *, .hero-scene'
  );

  if (!reducedMotion && 'IntersectionObserver' in window) {
    var seen = new WeakMap();

    revealTargets.forEach(function (el) {
      el.classList.add('reveal');

      /* лёгкая задержка для соседей — элементы входят по очереди */
      var parent = el.parentElement;
      var idx = seen.get(parent) || 0;
      seen.set(parent, idx + 1);
      el.style.transitionDelay = Math.min(idx, 5) * 70 + 'ms';
    });

    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    revealTargets.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------- активный пункт меню ---------- */

  var navLinks = document.querySelectorAll('.nav-desktop a');

  if ('IntersectionObserver' in window && navLinks.length) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          link.classList.toggle(
            'is-active',
            link.getAttribute('href') === '#' + entry.target.id
          );
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });

    ['about', 'menu', 'catering', 'gallery', 'reviews', 'contacts'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) sectionObserver.observe(el);
    });
  }

  /* ---------- мобильная панель действий ---------- */

  var ctaBar = document.querySelector('[data-cta-bar]');
  var hero = document.querySelector('.hero');

  if (ctaBar && hero) {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var past = window.scrollY > hero.offsetHeight * 0.55;
        var menuOpen = mobileMenu && mobileMenu.classList.contains('is-open');
        ctaBar.classList.toggle('is-visible', past && !menuOpen);
        ticking = false;
      });
    }, { passive: true });
  }

  /* ---------- карусели: перетаскивание мышью ---------- */
  /* одно поведение и для ленты, и для отзывов */

  function enableDrag(el) {
    var isDown = false;
    var startX = 0;
    var startScroll = 0;
    var moved = false;

    el.addEventListener('mousedown', function (e) {
      isDown = true;
      moved = false;
      startX = e.pageX;
      startScroll = el.scrollLeft;
      el.classList.add('is-dragging');
    });

    window.addEventListener('mousemove', function (e) {
      if (!isDown) return;
      var dx = e.pageX - startX;
      if (Math.abs(dx) > 4) moved = true;
      el.scrollLeft = startScroll - dx;
    });

    window.addEventListener('mouseup', function () {
      if (!isDown) return;
      isDown = false;
      el.classList.remove('is-dragging');
    });

    /* чтобы перетаскивание не срабатывало как клик по ссылке */
    el.addEventListener('click', function (e) {
      if (moved) e.preventDefault();
    });
  }

  var gallery = document.querySelector('[data-gallery]');
  if (gallery) enableDrag(gallery);

  var reviewsTrack = document.querySelector('[data-reviews]');
  if (reviewsTrack) enableDrag(reviewsTrack);

  /* ---------- отзывы: точки-навигация ---------- */

  var track = document.querySelector('[data-reviews]');
  var dotsBox = document.querySelector('[data-reviews-dots]');

  if (track && dotsBox) {
    var cards = Array.prototype.slice.call(track.children);

    cards.forEach(function (_, i) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', 'Отзыв ' + (i + 1));
      if (i === 0) dot.classList.add('is-active');
      dot.addEventListener('click', function () {
        cards[i].scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          inline: 'start',
          block: 'nearest'
        });
      });
      dotsBox.appendChild(dot);
    });

    var dots = Array.prototype.slice.call(dotsBox.children);

    function markActive() {
      var x = track.scrollLeft;
      var best = 0;
      var bestDist = Infinity;
      cards.forEach(function (card, i) {
        var d = Math.abs(card.offsetLeft - x - 20);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      dots.forEach(function (dot, i) {
        dot.classList.toggle('is-active', i === best);
      });
    }

    var raf = null;
    track.addEventListener('scroll', function () {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        markActive();
        raf = null;
      });
    }, { passive: true });
    markActive();
  }
})();
