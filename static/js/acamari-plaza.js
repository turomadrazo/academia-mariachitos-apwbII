const cards = [...document.querySelectorAll('[data-modulo]')];
const lowerSection = document.querySelector('.zona-inferior');
let activeModule = null;
function closeActivities() {
  if (!lowerSection) return;
  lowerSection.hidden = true;
  document.body.classList.remove('actividades-abiertas');
  cards.forEach(card => {
    card.classList.remove('activa');
    card.setAttribute('aria-pressed', 'false');
    card.setAttribute('aria-expanded', 'false');
  });
  const previous = activeModule;
  activeModule = null;
  previous?.focus({ preventScroll: true });
}
if (lowerSection) lowerSection.hidden = true;
cards.forEach(card => {
  card.classList.remove('activa');
  card.setAttribute('aria-pressed', 'false');
  card.setAttribute('aria-expanded', 'false');
  card.addEventListener('click', () => {
    if (card.disabled || !lowerSection) return;
    if (activeModule === card) { closeActivities(); return; }
    activeModule = card;
    cards.forEach(other => {
      const selected = other === card;
      other.classList.toggle('activa', selected);
      other.setAttribute('aria-pressed', String(selected));
      other.setAttribute('aria-expanded', String(selected));
      document.getElementById(other.getAttribute('aria-controls')).hidden = !selected;
    });
    lowerSection.hidden = false;
    document.body.classList.add('actividades-abiertas');
  });
});
document.querySelectorAll('[data-close-activities]').forEach(button => button.addEventListener('click', closeActivities));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && activeModule && !document.querySelector('dialog[open]')) closeActivities();
});
document.querySelectorAll('[data-dialog]').forEach(button => button.addEventListener('click', () => document.getElementById(button.dataset.dialog).showModal()));
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('click', event => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); } });
});

// Respuesta al toque y al teclado sin cambiar la acción del control.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const bounces = new WeakMap();
document.addEventListener('click', event => {
  const control = event.target.closest('button:not(:disabled), a.recurso[href], a.boton-dialog');
  if (!control || control.matches('[data-modulo], [data-close-activities]') || reduceMotion.matches || !control.animate) return;
  bounces.get(control)?.cancel();
  const bounce = control.animate([
    { translate: '0 0', scale: '1' },
    { translate: '0 -8px', scale: '1.025', offset: .38 },
    { translate: '0 1px', scale: '.99', offset: .75 },
    { translate: '0 0', scale: '1' }
  ], { duration: 340, easing: 'ease-out' });
  bounces.set(control, bounce);
});
reduceMotion.addEventListener('change', event => {
  if (event.matches) document.getAnimations().forEach(animation => animation.cancel());
});
