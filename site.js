'use strict';

const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const hero = one('.hero');
const topbar = one('.topbar');
const menu = one('.menu-toggle');
const quote = one('#quote');
const trip = one('#trip');
const fields = trip.elements;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mobileNav = matchMedia('(max-width: 940px)');
one('#year').textContent = new Date().getFullYear();

function setMenu(open) {
  topbar.classList.toggle('expanded', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  menu.querySelector('use').setAttribute('href', 'assets/icons.svg#' + (open ? 'x' : 'menu-2'));
  if (open) one('nav a').focus({preventScroll: true});
}
menu.addEventListener('click', () => setMenu(!topbar.classList.contains('expanded')));
document.addEventListener('click', e => {
  if (!menu.contains(e.target) && topbar.classList.contains('expanded')) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && topbar.classList.contains('expanded')) {
    setMenu(false);
    menu.focus();
  }
});
topbar.addEventListener('focusout', e => {
  if (e.relatedTarget && !topbar.contains(e.relatedTarget)) setMenu(false);
});
mobileNav.addEventListener('change', () => setMenu(false));

// Automatic rotation stops on manual navigation, off screen and during a quote.
const scenes = all('.scene');
const descriptions = [
  'White Toyota Land Cruiser ZX on a mountain road at sunset.',
  'Black Haval H6 decorated with roses outside a wedding hall.',
  'White stretch limousine with a bridal bouquet.'
];
const autoplay = one('.autoplay');
const slideDescription = one('#slide-description');
let slide = 0;
let playing = !reducedMotion.matches;
let heroVisible = true;
let timer;
function schedule() {
  clearTimeout(timer);
  if (playing && heroVisible && !document.hidden && !quote.open) {
    timer = setTimeout(() => changeSlide(1), 9000);
  }
}
function setPlaying(value) {
  playing = value;
  autoplay.setAttribute('aria-label', value ? 'Pause slideshow' : 'Play slideshow');
  autoplay.querySelector('use').setAttribute('href', 'assets/icons.svg#player-' + (value ? 'pause' : 'play'));
  slideDescription.setAttribute('aria-live', value ? 'off' : 'polite');
  schedule();
}
function changeSlide(direction, manual = false) {
  if (manual) setPlaying(false);
  slide = (slide + direction + scenes.length) % scenes.length;
  scenes.forEach((scene, index) => scene.classList.toggle('current', slide === index));
  one('#number').textContent = String(slide + 1).padStart(2, '0');
  one('.track').style.setProperty('--offset', slide * 100 + '%');
  slideDescription.textContent = (slide + 1) + ' of ' + scenes.length + '. ' + descriptions[slide];
  schedule();
}
one('.next').addEventListener('click', () => changeSlide(1, true));
one('.prev').addEventListener('click', () => changeSlide(-1, true));
autoplay.addEventListener('click', () => setPlaying(!playing));
one('.slider').addEventListener('keydown', e => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  changeSlide(e.key === 'ArrowLeft' ? -1 : 1, true);
});
let swipe;
hero.addEventListener('touchstart', e => {
  swipe = e.touches.length === 1 && !e.target.closest('button, a') ? e.touches[0] : null;
}, {passive: true});
hero.addEventListener('touchend', e => {
  if (!swipe) return;
  const dx = e.changedTouches[0].clientX - swipe.clientX;
  const dy = e.changedTouches[0].clientY - swipe.clientY;
  swipe = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) changeSlide(dx < 0 ? 1 : -1, true);
}, {passive: true});
hero.addEventListener('touchcancel', () => { swipe = null; });
new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
  schedule();
}).observe(hero);
document.addEventListener('visibilitychange', schedule);
reducedMotion.addEventListener('change', () => setPlaying(!reducedMotion.matches));
setPlaying(playing);

const fleet = [
  { name: 'Toyota Land Cruiser ZX', photo: 'land-cruiser', category: 'SUV', seats: 7, wedding: true },
  { name: 'Haval H6', photo: 'haval', category: 'SUV', seats: 5, wedding: true },
  { name: 'Stretch Limousine', photo: 'limousine', category: 'Wedding car', wedding: true },
  { name: 'Mercedes-Benz', photo: 'mercedes', category: 'Sedan', seats: 5, wedding: true },
  { name: 'Toyota Fortuner', photo: 'fortuner', category: 'SUV', seats: 7 },
  { name: 'Toyota Corolla GLi', photo: 'corolla', category: 'Sedan', seats: 5 }
];
const icon = id => `<svg class="icon" aria-hidden="true"><use href="assets/icons.svg#${id}"/></svg>`;
const cards = fleet.map(car => {
  fields.car.add(new Option(car.name, car.name));
  const card = document.createElement('button');
  card.className = 'car';
  card.type = 'button';
  card.setAttribute('aria-haspopup', 'dialog');
  card.setAttribute('aria-label', 'Request a quote for ' + car.name);
  card.innerHTML = `
    <span class="car-photo"><img src="assets/cars/${car.photo}.webp" alt="" loading="lazy" width="623" height="414"></span>
    <span class="car-text">
      <span class="car-category">${car.category}</span>
      <span class="car-name">${car.name}</span>
      <span class="specs">
        <span class="feature">${icon(car.seats ? 'users' : 'flower')}${car.seats ? car.seats + ' seats' : 'Bridal car'}</span>
        <span class="feature">${icon('steering-wheel')}With driver</span>
        <span class="car-arrow">${icon('arrow-up-right')}</span>
      </span>
    </span>`;
  card.addEventListener('click', () => openQuote(car));
  one('#cars').append(card);
  return card;
});
const filters = all('.filters button');
filters.forEach(button => button.addEventListener('click', () => {
  const category = button.dataset.filter;
  filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  fleet.forEach((car, index) => {
    cards[index].hidden = !(category === 'all' || category === car.category.toLowerCase() ||
      (category === 'wedding' && car.wedding));
  });
  one('#fleet-count').textContent = cards.filter(card => !card.hidden).length + ' cars shown';
}));

// All pickup times are local to the rental office, including for customers abroad.
const officeClock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});
function checkPickup() {
  const [today, now] = officeClock.format(new Date()).split(' ');
  fields.date.min = today;
  const past = fields.date.value === today && fields.time.value && fields.time.value < now;
  fields.time.setCustomValidity(past ? 'Please choose a future pickup time in Pakistan.' : '');
}
function openQuote(car) {
  fields.car.value = car ? car.name : 'Suggest a car';
  if (car?.category === 'Wedding car' || one('[data-filter="wedding"]').ariaPressed === 'true' || (!car && slide > 0)) {
    fields.service.selectedIndex = 0;
  }
  checkPickup();
  quote.showModal();
  quote.scrollTop = 0;
  schedule();
}
one('#book').addEventListener('click', event => {
  if (!quote.showModal || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  openQuote();
});
one('.close').addEventListener('click', () => quote.close());
quote.addEventListener('click', event => {
  if (event.target !== quote) return;
  const bounds = quote.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) quote.close();
});
quote.addEventListener('close', schedule);
trip.addEventListener('input', checkPickup);
trip.addEventListener('submit', event => {
  event.preventDefault();
  checkPickup();
  if (!trip.reportValidity()) return;
  const {car, service, date, time, pickup, destination} = fields;
  const text = [
    'Assalam-o-Alaikum Al-Haroon, please confirm availability and a quote for a car with a driver.',
    'Car: ' + car.value,
    'Service: ' + service.value,
    'Pickup: ' + pickup.value.trim(),
    'Destination: ' + destination.value.trim(),
    'Date: ' + date.value,
    'Time: ' + time.value + ' (Pakistan time)'
  ].join('\n');
  window.open('https://wa.me/923000081500?text=' + encodeURIComponent(text), '_blank', 'noopener,noreferrer');
});
