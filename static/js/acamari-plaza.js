const cards = [...document.querySelectorAll('[data-modulo]')];
cards.forEach(card => card.addEventListener('click', () => {
  if (card.disabled) return;
  cards.forEach(other => {
    const selected = other === card;
    other.classList.toggle('activa', selected);
    other.setAttribute('aria-pressed', String(selected));
    document.getElementById(other.getAttribute('aria-controls')).hidden = !selected;
  });
}));
document.querySelectorAll('[data-dialog]').forEach(button => button.addEventListener('click', () => document.getElementById(button.dataset.dialog).showModal()));
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('click', event => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); } });
});
