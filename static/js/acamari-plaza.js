const cards = [...document.querySelectorAll('[data-modulo]')];
const lowerSection = document.querySelector('.zona-inferior');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let activeModule = null;
let closingAnimation = null;
let contentFocusTimer = null;
function closeActivities() {
  if (!lowerSection) return;
  if (!activeModule) return;
  if (contentFocusTimer !== null) clearTimeout(contentFocusTimer);
  const height = lowerSection.getBoundingClientRect().height;
  lowerSection.inert = true;
  document.body.classList.remove('actividades-abiertas');
  cards.forEach(card => {
    card.classList.remove('activa');
    card.setAttribute('aria-pressed', 'false');
    card.setAttribute('aria-expanded', 'false');
  });
  const previous = activeModule;
  activeModule = null;
  previous?.focus({ preventScroll: true });
  if (reduceMotion.matches || !lowerSection.animate) {
    lowerSection.hidden = true;
    return;
  }
  const animation = lowerSection.animate([
    { height: `${height}px`, opacity: 1, transform: 'translateY(0)' },
    { height: '0px', opacity: 0, transform: 'translateY(-12px)' }
  ], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
  closingAnimation = animation;
  lowerSection.classList.add('panel-cerrando');
  const finish = () => {
    if (closingAnimation !== animation) return;
    lowerSection.hidden = true;
    lowerSection.classList.remove('panel-cerrando');
    closingAnimation = null;
  };
  animation.finished.then(finish, finish);
}
if (lowerSection) lowerSection.hidden = true;
cards.forEach(card => {
  card.classList.remove('activa');
  card.setAttribute('aria-pressed', 'false');
  card.setAttribute('aria-expanded', 'false');
  card.addEventListener('click', () => {
    if (card.disabled || !lowerSection) return;
    if (activeModule === card) { closeActivities(); return; }
    if (closingAnimation) {
      const previousAnimation = closingAnimation;
      closingAnimation = null;
      previousAnimation.cancel();
    }
    lowerSection.classList.remove('panel-cerrando');
    lowerSection.inert = false;
    activeModule = card;
    playModuleChime();
    cards.forEach(other => {
      const selected = other === card;
      other.classList.toggle('activa', selected);
      other.setAttribute('aria-pressed', String(selected));
      other.setAttribute('aria-expanded', String(selected));
      document.getElementById(other.getAttribute('aria-controls')).hidden = !selected;
    });
    lowerSection.hidden = false;
    document.body.classList.add('actividades-abiertas');
    if (contentFocusTimer !== null) clearTimeout(contentFocusTimer);
    contentFocusTimer = setTimeout(() => {
      contentFocusTimer = null;
      if (activeModule !== card) return;
      const panel = document.getElementById(card.getAttribute('aria-controls'));
      const heading = panel.querySelector('h2');
      heading?.focus({ preventScroll: true });
      panel.scrollIntoView({ behavior: reduceMotion.matches ? 'instant' : 'smooth', block: 'start' });
    }, reduceMotion.matches ? 0 : 440);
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

// Campanita breve, creada localmente: solo suena al abrir un módulo.
let soundEnabled = true;
try { soundEnabled = localStorage.getItem('acamari-module-sound') !== 'off'; } catch (_) {}
let chimeContext = null;
let lastChime = 0;
const soundToggle = document.querySelector('[data-sound-toggle]');
function updateSoundToggle() {
  if (!soundToggle) return;
  soundToggle.textContent = soundEnabled ? '♫ Sonido suave: activado' : '♫ Sonido suave: desactivado';
  soundToggle.setAttribute('aria-pressed', String(soundEnabled));
}
updateSoundToggle();
soundToggle?.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  try { localStorage.setItem('acamari-module-sound', soundEnabled ? 'on' : 'off'); } catch (_) {}
  updateSoundToggle();
});
async function playModuleChime() {
  if (!soundEnabled || performance.now() - lastChime < 400) return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  lastChime = performance.now();
  try {
    chimeContext ||= new AudioContextClass();
    if (chimeContext.state === 'suspended') await chimeContext.resume();
    if (!soundEnabled || !activeModule || chimeContext.state !== 'running') return;
    const now = chimeContext.currentTime;
    [523.25, 783.99].forEach((frequency, index) => {
      const oscillator = chimeContext.createOscillator();
      const envelope = chimeContext.createGain();
      const start = now + index * .075;
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(.018, start + .012);
      envelope.gain.exponentialRampToValueAtTime(.0001, start + .28);
      oscillator.connect(envelope);
      envelope.connect(chimeContext.destination);
      oscillator.start(start);
      oscillator.stop(start + .3);
      oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    });
  } catch (_) { /* El módulo sigue funcionando si el navegador bloquea audio. */ }
}

// Previsualiza el color; cerrar sin guardar restaura la elección de la cuenta.
const themedHeader = document.querySelector('.cabecera[data-tema]');
const savedHeaderTheme = themedHeader?.dataset.tema;
document.querySelectorAll('input[name="color_header"]').forEach(input => {
  input.addEventListener('change', () => {
    if (themedHeader && input.checked) themedHeader.dataset.tema = input.value;
  });
});
document.getElementById('ajustes')?.addEventListener('close', () => {
  if (themedHeader) themedHeader.dataset.tema = savedHeaderTheme;
  document.querySelectorAll('input[name="color_header"]').forEach(input => { input.checked = input.value === savedHeaderTheme; });
});

// Mantiene la trayectoria a la altura real del encabezado, también en móvil.
const notesHeader = document.querySelector('.cabecera');
if (notesHeader) {
  const sizeNotes = () => notesHeader.style.setProperty('--header-height', `${notesHeader.offsetHeight}px`);
  sizeNotes();
  if ('ResizeObserver' in window) new ResizeObserver(sizeNotes).observe(notesHeader);
  else window.addEventListener('resize', sizeNotes);
}
let notesEnabled = true;
try { notesEnabled = localStorage.getItem('acamari-moving-notes') !== 'off'; } catch (_) {}
const notesToggle = document.querySelector('[data-notes-toggle]');
function updateNotesToggle() {
  document.body.classList.toggle('notas-pausadas', !notesEnabled);
  if (!notesToggle) return;
  notesToggle.disabled = reduceMotion.matches;
  notesToggle.setAttribute('aria-pressed', String(notesEnabled && !reduceMotion.matches));
  notesToggle.textContent = reduceMotion.matches ? '♫ Movimiento reducido por tu dispositivo' : notesEnabled ? '♫ Notas en movimiento: activadas' : '♫ Notas en movimiento: pausadas';
}
updateNotesToggle();
notesToggle?.addEventListener('click', () => {
  notesEnabled = !notesEnabled;
  try { localStorage.setItem('acamari-moving-notes', notesEnabled ? 'on' : 'off'); } catch (_) {}
  updateNotesToggle();
});
reduceMotion.addEventListener('change', updateNotesToggle);
