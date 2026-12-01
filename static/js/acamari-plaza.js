const cards = [...document.querySelectorAll('[data-modulo]')];
const lowerSection = document.querySelector('.zona-inferior');
const firstModule = cards.find(card => card.classList.contains('color-1'));
if (firstModule && lowerSection) {
  lowerSection.id = 'zona-actividades';
  firstModule.setAttribute('aria-controls', firstModule.getAttribute('aria-controls') + ' zona-actividades');
  firstModule.setAttribute('aria-expanded', 'true');
}
cards.forEach(card => card.addEventListener('click', () => {
  if (card.disabled) return;
  if (lowerSection) {
    lowerSection.hidden = card === firstModule ? !lowerSection.hidden : false;
    firstModule?.setAttribute('aria-expanded', String(!lowerSection.hidden));
  }
  cards.forEach(other => {
    const selected = other === card;
    other.classList.toggle('activa', selected);
    other.setAttribute('aria-pressed', String(selected));
    document.getElementById(other.getAttribute('aria-controls').split(' ')[0]).hidden = !selected;
  });
}));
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
  if (!control || reduceMotion.matches || !control.animate) return;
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
