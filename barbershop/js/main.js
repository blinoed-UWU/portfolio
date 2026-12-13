// Бритва — интерактивный прайс, запись в Telegram, слоты под фото, статус работы

(() => {
  // 1. Плавный скролл наверх по логотипу
  document.querySelector('.logo')?.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // 2. Мобильное меню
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
    if (e.target.closest('a')) closeMenu();
  });

  document.addEventListener('click', (e) => {
    if (nav?.classList.contains('open') && !nav.contains(e.target) && !burger?.contains(e.target)) {
      closeMenu();
    }
  });

  // 3. Статус «сейчас открыто» (10:00–21:00)
  function updateOpenStatus() {
    const el = document.getElementById('open-status');
    if (!el) return;
    const now = new Date();
    const hour = now.getHours() + now.getMinutes() / 60;
    const isOpen = hour >= 10 && hour < 21;
    el.classList.toggle('closed', !isOpen);
    if (isOpen) {
      el.textContent = 'Сейчас открыто — работаем до 21:00';
    } else if (hour < 10) {
      el.textContent = 'Откроемся сегодня в 10:00';
    } else {
      el.textContent = 'Уже закрыто · откроемся завтра в 10:00';
    }
  }
  updateOpenStatus();
  setInterval(updateOpenStatus, 60 * 1000);

  // 4. Фильтр категорий прайса + выбор услуг
  const catBtns = Array.from(document.querySelectorAll('.cat-btn'));
  const priceItems = Array.from(document.querySelectorAll('#price-list li'));
  const serviceRows = Array.from(document.querySelectorAll('.service-row'));
  const masterBtns = Array.from(document.querySelectorAll('[data-master]'));
  const timeBtns = Array.from(document.querySelectorAll('[data-time]'));

  const summaryCountEl = document.getElementById('summary-count');
  const summaryTotalEl = document.getElementById('summary-total');
  const bookingPreviewEl = document.getElementById('booking-preview');
  const bookingTgEl = document.getElementById('booking-tg');
  const bookingCopyEl = document.getElementById('booking-copy');
  const toastEl = document.getElementById('toast');

  let selectedMaster = 'Любой мастер';
  let selectedTime = 'сегодня ближе к вечеру';

  function formatRub(num) {
    return `${num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₽`;
  }

  function buildBookingMessage() {
    const chosen = serviceRows.filter((r) => r.classList.contains('is-selected'));
    const names = chosen.length
      ? chosen.map((r) => r.dataset.service).join(', ')
      : 'консультация и стрижка';
    const total = chosen.reduce((sum, r) => sum + Number(r.dataset.price || 0), 0);
    const mins = chosen.reduce((sum, r) => sum + Number(r.dataset.min || 0), 0);
    return {
      count: chosen.length,
      total,
      mins,
      text: `Привет! Хочу записаться в «Бритву»: ${names} (${selectedMaster}, ${selectedTime}). Примерно ${formatRub(total)}.`
    };
  }

  function updateBookingSummary() {
    const info = buildBookingMessage();
    if (summaryCountEl) summaryCountEl.textContent = `${info.count} · ${info.mins} мин`;
    if (summaryTotalEl) summaryTotalEl.textContent = formatRub(info.total);
    if (bookingPreviewEl) bookingPreviewEl.textContent = `«${info.text}»`;
    if (bookingTgEl) bookingTgEl.href = `https://t.me/phant0mnight?text=${encodeURIComponent(info.text)}`;
  }

  catBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.cat || 'all';
      catBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      priceItems.forEach((li) => {
        li.hidden = cat !== 'all' && li.dataset.cat !== cat;
      });
    });
  });

  serviceRows.forEach((row) => {
    row.addEventListener('click', () => {
      const next = !row.classList.contains('is-selected');
      row.classList.toggle('is-selected', next);
      row.setAttribute('aria-pressed', String(next));
      updateBookingSummary();
    });
  });

  masterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedMaster = btn.dataset.master || 'Любой мастер';
      masterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      updateBookingSummary();
    });
  });

  timeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedTime = btn.dataset.time || 'сегодня ближе к вечеру';
      timeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      updateBookingSummary();
    });
  });

  let toastTimer = null;
  function showToast(text) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.textContent = text;
    toastEl.hidden = false;
    requestAnimationFrame(() => toastEl.classList.add('show'));
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
      setTimeout(() => { toastEl.hidden = true; }, 180);
    }, 2200);
  }

  bookingCopyEl?.addEventListener('click', async () => {
    const info = buildBookingMessage();
    try {
      await navigator.clipboard.writeText(info.text);
      showToast('Текст записи скопирован');
    } catch {
      showToast('Скопируйте текст записи выше');
    }
  });

  updateBookingSummary();

  // 5. Модальное окно информации о фото-слоте
  const slotModal = document.getElementById('slot-modal');
  const slotModalClose = document.getElementById('slot-modal-close');
  const slotModalDesc = document.getElementById('slot-modal-desc');
  let lastFocus = null;

  function openSlotModal(desc) {
    if (!slotModal) return;
    lastFocus = document.activeElement;
    if (slotModalDesc) slotModalDesc.textContent = desc;
    slotModal.hidden = false;
    requestAnimationFrame(() => {
      slotModal.classList.add('open');
      slotModalClose?.focus();
    });
  }

  function closeSlotModal() {
    if (!slotModal || slotModal.hidden) return;
    slotModal.classList.remove('open');
    setTimeout(() => {
      slotModal.hidden = true;
      lastFocus?.focus?.();
    }, 180);
  }

  document.querySelectorAll('[data-slot-info]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openSlotModal(btn.dataset.slotInfo || 'Здесь размещаются реальные фотографии вашего барбершопа.');
    });
  });

  slotModalClose?.addEventListener('click', closeSlotModal);
  slotModal?.addEventListener('click', (e) => {
    if (e.target === slotModal) closeSlotModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeSlotModal();
      closeMenu();
    }
  });

  const secParam = new URLSearchParams(window.location.search).get('section');
  if (secParam) {
    document.getElementById(secParam)?.scrollIntoView({ behavior: 'auto', block: 'start' });
  }
})();
