(() => {
  const byId = id => document.getElementById(id);
  const choices = [...document.querySelectorAll('[data-sonido]')];
  let context, round = 0, locked = false, timer, saved = false;
  let sequence = [];
  const names = {campana:'la campana', tambor:'el tambor', pajaro:'el pajarito'};
  async function sound(name) {
    try {
      context ||= new (window.AudioContext || window.webkitAudioContext)();
      await context.resume();
      const now = context.currentTime;
      const tone = (frequency, delay, duration, volume, endFrequency, type='sine') => {
        const osc = context.createOscillator(), gain = context.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(frequency, now + delay);
        if (endFrequency) osc.frequency.exponentialRampToValueAtTime(endFrequency,now+delay+duration);
        gain.gain.setValueAtTime(.0001,now+delay);
        gain.gain.exponentialRampToValueAtTime(volume,now+delay+.01);
        gain.gain.exponentialRampToValueAtTime(.0001,now+delay+duration);
        osc.connect(gain); gain.connect(context.destination);
        osc.start(now+delay); osc.stop(now+delay+duration+.02);
        osc.onended=()=>{osc.disconnect();gain.disconnect();};
      };
      if(name==='campana') [0,.5].forEach(d=>{tone(1046,d,.8,.10);tone(2092,d,.55,.035);});
      if(name==='tambor') [0,.23,.46].forEach(d=>tone(180,d,.2,.16,48));
      if(name==='pajaro') [0,.24,.52].forEach(d=>tone(1600,d,.16,.07,2900));
    } catch (_) { byId('mensaje').textContent='Activa el sonido de tu dispositivo y vuelve a escuchar.'; }
  }
  function showRound() {
    locked=false;
    choices.forEach(b=>{b.disabled=false;b.classList.remove('acierto');});
    byId('ronda').textContent=`Sonido ${round+1} de ${sequence.length}`;
    byId('mensaje').textContent='Escucha… ¿quién hace ese sonido?';
    byId('estrellas').textContent=Array.from({length:5},(_,i)=>i<round?'★':'☆').join(' ');
    sound(sequence[round]);
  }
  function start() {
    clearTimeout(timer);round=0;
    sequence=['campana','tambor','pajaro','campana','tambor'];
    for(let i=sequence.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[sequence[i],sequence[j]]=[sequence[j],sequence[i]];}
    byId('portada').hidden=true;byId('final').hidden=true;byId('partida').hidden=false;
    showRound();byId('escuchar').focus();
  }
  async function save() {
    if(saved) return;
    byId('reintentar').hidden=true;
    byId('guardado').textContent='Guardando tu avance…';
    const form=byId('form-completar');
    try {
      const response=await fetch(form.action,{method:'POST',body:new FormData(form),credentials:'same-origin'});
      const result=await response.json();
      if(!response.ok || !result.ok) throw new Error('save');
      saved=true;byId('guardado').textContent='✓ Tu avance está guardado';
    } catch (_) {
      byId('guardado').textContent='No pudimos guardar tu avance. Inténtalo de nuevo.';
      byId('reintentar').hidden=false;
    }
  }
  choices.forEach(button=>button.addEventListener('click',()=>{
    if(locked) return;
    if(button.dataset.sonido!==sequence[round]){
      byId('mensaje').textContent='Escuchemos otra vez. ¡Tú puedes!';
      sound(sequence[round]);return;
    }
    locked=true;choices.forEach(b=>b.disabled=true);button.classList.add('acierto');
    byId('mensaje').textContent=`¡Sí! Es ${names[sequence[round]]}.`;
    byId('estrellas').textContent=Array.from({length:5},(_,i)=>i<=round?'★':'☆').join(' ');
    timer=setTimeout(()=>{
      round++;
      if(round<sequence.length) showRound();
      else{byId('partida').hidden=true;byId('final').hidden=false;byId('repetir').focus();save();}
    },1400);
  }));
  byId('empezar').addEventListener('click',start);
  byId('repetir').addEventListener('click',start);
  byId('reintentar').addEventListener('click',save);
  byId('escuchar').addEventListener('click',()=>{if(!locked)sound(sequence[round]);});
  window.addEventListener('pagehide',()=>{clearTimeout(timer);context?.close();});
})();
