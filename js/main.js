// Портфолио — навигация, переключатель экранов, фильтр кейсов, лайтбокс, копирование

// 1. Плавный скролл наверх по логотипу
document.querySelector('.logo')?.addEventListener('click', (e) => {
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// 2. Мобильное меню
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
  if (e.target.tagName === 'A') closeMenu();
});

document.addEventListener('click', (e) => {
  if (navMenu?.classList.contains('open') && !navMenu.contains(e.target) && e.target !== burger) {
    closeMenu();
  }
});

// 3. Фильтр кейсов (Все / Коммерческие / Демо)
const filterTabs = document.querySelectorAll('.filter-tab');
const caseCards = document.querySelectorAll('.case[data-kind]');

filterTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const filter = tab.dataset.filter;
    filterTabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', String(active));
    });
    caseCards.forEach((card) => {
      const match = filter === 'all' || card.dataset.kind === filter;
      card.hidden = !match;
    });
  });
});

// 4. Интерактивный браузерный просмотрщик и лайтбокс
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCaption = document.getElementById('lightbox-caption');
const lightboxClose = document.getElementById('lightbox-close');
const lightboxPrev = document.getElementById('lightbox-prev');
const lightboxNext = document.getElementById('lightbox-next');

let currentSlides = [];
let currentIndex = 0;

function renderLightboxSlide() {
  if (!currentSlides.length || !lightboxImg || !lightboxCaption) return;
  const slide = currentSlides[currentIndex];
  lightboxImg.src = slide.src;
  lightboxImg.alt = slide.alt;
  lightboxCaption.textContent = `${slide.alt} (${currentIndex + 1} / ${currentSlides.length})`;
}

function openLightbox(slides, startIndex) {
  if (!lightbox || !slides.length) return;
  currentSlides = slides;
  currentIndex = startIndex;
  renderLightboxSlide();
  lightbox.hidden = false;
  requestAnimationFrame(() => lightbox.classList.add('open'));
}

function closeLightbox() {
  if (!lightbox || lightbox.hidden) return;
  lightbox.classList.remove('open');
  setTimeout(() => { lightbox.hidden = true; }, 180);
}

function stepLightbox(delta) {
  if (!currentSlides.length) return;
  currentIndex = (currentIndex + delta + currentSlides.length) % currentSlides.length;
  renderLightboxSlide();
}

document.querySelectorAll('.browser-frame').forEach((frame) => {
  const stage = frame.querySelector('.browser-stage');
  const stageImg = stage?.querySelector('img');
  const thumbs = Array.from(frame.querySelectorAll('.thumb'));

  thumbs.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      thumbs.forEach((t) => t.classList.toggle('active', t === btn));
      if (stageImg) {
        stageImg.src = btn.dataset.src || '';
        stageImg.alt = btn.dataset.alt || '';
      }
      frame.dataset.activeIndex = String(idx);
    });
  });

  stage?.addEventListener('click', () => {
    const slides = thumbs.map((t) => ({
      src: t.dataset.src || '',
      alt: t.dataset.alt || ''
    }));
    const activeIdx = Number(frame.dataset.activeIndex || '0');
    openLightbox(slides, activeIdx);
  });
});

lightboxClose?.addEventListener('click', closeLightbox);
lightboxPrev?.addEventListener('click', () => stepLightbox(-1));
lightboxNext?.addEventListener('click', () => stepLightbox(1));
lightbox?.addEventListener('click', (e) => {
  if (e.target === lightbox) closeLightbox();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeLightbox();
    closeMenu();
  }
  if (lightbox && !lightbox.hidden) {
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
  }
});

// 5. Копирование Telegram-ника с показом тоста
const copyBtn = document.getElementById('copy-tg');
const toast = document.getElementById('toast');
let toastTimer = null;

function showToast(text) {
  if (!toast) return;
  toast.textContent = text;
  toast.hidden = false;
  requestAnimationFrame(() => toast.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => { toast.hidden = true; }, 180);
  }, 2400);
}

copyBtn?.addEventListener('click', async () => {
  const value = copyBtn.dataset.copy || '@phant0mnight';
  try {
    await navigator.clipboard.writeText(value);
    showToast(`Скопировано: ${value}`);
  } catch {
    showToast(`Ник в Telegram: ${value}`);
  }
});

// 6. Плавное появление секций при скролле
const revealEls = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
  revealEls.forEach((el) => observer.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-visible'));
}
