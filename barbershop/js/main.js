// Бритва — барбершоп: меню, статус «открыто», запись

// ---------- мобильное меню ----------
const burger = document.getElementById('burger');
const nav = document.getElementById('nav');

burger.addEventListener('click', () => {
  const isOpen = nav.classList.toggle('open');
  burger.classList.toggle('open', isOpen);
  burger.setAttribute('aria-expanded', isOpen);
});

// клик по пункту меню закрывает его
nav.addEventListener('click', (e) => {
  if (e.target.tagName === 'A') {
    nav.classList.remove('open');
    burger.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
  }
});

// ---------- статус «сейчас открыто» ----------
// Часы работы: ежедневно 10:00–21:00
const OPEN_HOUR = 10;
const CLOSE_HOUR = 21;

function updateOpenStatus() {
  const el = document.getElementById('open-status');
  if (!el) return;
  const now = new Date();
  const hour = now.getHours() + now.getMinutes() / 60;
  const isOpen = hour >= OPEN_HOUR && hour < CLOSE_HOUR;
  if (isOpen) {
    const hoursLeft = Math.ceil(CLOSE_HOUR - hour);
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
