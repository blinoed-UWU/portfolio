// Бритва — барбершоп: меню, статус «открыто», лайтбокс, скролл наверх

// ---------- плавный скролл наверх ----------
document.querySelector('.logo')?.addEventListener('click', (e) => {
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ---------- мобильное меню ----------
const burger = document.getElementById('burger');
const nav = document.getElementById('nav');

function closeMenu() {
  if (!nav || !burger) return;
  nav.classList.remove('open');
  burger.classList.remove('open');
  burger.setAttribute('aria-expanded', 'false');
}

burger?.addEventListener('click', (e) => {
  e.stopPropagation();
  const isOpen = nav.classList.toggle('open');
  burger.classList.toggle('open', isOpen);
  burger.setAttribute('aria-expanded', String(isOpen));
});

nav?.addEventListener('click', (e) => {
  if (e.target.tagName === 'A') closeMenu();
});

document.addEventListener('click', (e) => {
  if (nav?.classList.contains('open') && !nav.contains(e.target) && e.target !== burger) {
    closeMenu();
  }
});

// ---------- статус «сейчас открыто» ----------
const OPEN_HOUR = 10;
const CLOSE_HOUR = 21;

function updateOpenStatus() {
  const el = document.getElementById('open-status');
  if (!el) return;
  const now = new Date();
  const hour = now.getHours() + now.getMinutes() / 60;
  const isOpen = hour >= OPEN_HOUR && hour < CLOSE_HOUR;
  if (isOpen) {
    el.textContent = `Сейчас открыто — закрываемся в ${CLOSE_HOUR}:00`;
    el.classList.remove('closed');
  } else if (hour < OPEN_HOUR) {
    el.textContent = `Откроемся сегодня в ${OPEN_HOUR}:00`;
    el.classList.add('closed');
  } else {
    el.textContent = `Уже закрыли. Откроемся завтра в ${OPEN_HOUR}:00`;
    el.classList.add('closed');
  }
}

updateOpenStatus();
setInterval(updateOpenStatus, 60 * 1000);

// ---------- лайтбокс галереи ----------
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxClose = document.getElementById('lightbox-close');

function openLightbox(img) {
  if (!lightbox || !lightboxImg) return;
  lightboxImg.src = img.src;
  lightboxImg.alt = img.alt || '';
  lightbox.hidden = false;
  requestAnimationFrame(() => lightbox.classList.add('open'));
}

function closeLightbox() {
  if (!lightbox || lightbox.hidden) return;
  lightbox.classList.remove('open');
  setTimeout(() => { lightbox.hidden = true; }, 180);
}

document.querySelectorAll('.gallery img').forEach((img) => {
  img.addEventListener('click', () => openLightbox(img));
  img.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openLightbox(img);
    }
  });
});

lightboxClose?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (e) => {
  if (e.target === lightbox) closeLightbox();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeLightbox();
    closeMenu();
  }
});
