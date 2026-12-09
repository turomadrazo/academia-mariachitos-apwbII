(() => {
  'use strict';
  const $=id=>document.getElementById(id),root=$('canastas');
  const base=root.dataset.assets,pieces=root.dataset.piezas;
  const catalog=[{id:'campana',name:'Campana',image:'ficha_campana'},{id:'tambor',name:'Tambor',image:'ficha_tambor_rojo'},{id:'maracas',name:'Maracas',image:'ficha_maracas'},{id:'trompeta',name:'Trompeta',image:'ficha_trompeta'}];
  const bins=[...document.querySelectorAll('[data-destino]')];
  let voices={};try{voices=JSON.parse($('canastas-voces').textContent);}catch(_){}
  const reduceMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let phase='cover',tokens=[],selected=null,drag=null,muted=false,audio=null,audioTimer=null,animated=null,errorContext=null,saved=false,saving=false,ignoreClickUntil=0;
  let voiceVersion=0,resolveVoice=null;
  const timers=new Set();
  function later(fn,ms){const id=setTimeout(()=>{timers.delete(id);fn();},ms);timers.add(id);return id;}
  function stopAudio(){
    clearTimeout(audioTimer);
    if(audio){audio.onended=null;audio.onerror=null;audio.pause();audio=null;}
    if(animated){animated.classList.remove('sonando-fuerte','sonando-suave');animated=null;}
    if(resolveVoice){const done=resolveVoice;resolveVoice=null;done();}
  }
  function sound(id,intensity,el=null){
    stopAudio();$('audio-error').textContent='';if(muted)return;
    const clip=new Audio(base+'audio/'+id+'.mp3');audio=clip;clip.volume=intensity==='fuerte'?.8:.18;
    const done=()=>{if(audio!==clip)return;stopAudio();};
    clip.onended=done;clip.onerror=()=>{if(audio!==clip)return;done();$('audio-error').textContent='Toca la ficha para volver a escuchar.';};
    clip.play().then(()=>{
      if(audio!==clip)return;
      if(el){animated=el;el.classList.add('sonando-'+intensity);}
      audioTimer=setTimeout(done,3000);
    }).catch(()=>{if(audio!==clip)return;done();$('audio-error').textContent='Toca la ficha para activar su sonido.';});
  }
  // Las rutas de las voces se añadirán al catálogo cuando estén listas.
  function voice(key){
    stopAudio();if(muted||!voices[key])return Promise.resolve();
    return new Promise(resolve=>{
      const clip=new Audio(voices[key]);audio=clip;resolveVoice=resolve;clip.volume=.75;
      clip.onended=()=>{if(audio===clip)stopAudio();};clip.onerror=()=>{if(audio===clip)stopAudio();};
      clip.play().then(()=>{if(audio===clip)audioTimer=setTimeout(stopAudio,20000);}).catch(()=>{if(audio===clip)stopAudio();});
    });
  }
  function errorSound(){
    if(muted)return;
    try{
      const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return;
      errorContext ||= new Context();errorContext.resume().catch(()=>{});
      const oscillator=errorContext.createOscillator(),gain=errorContext.createGain(),now=errorContext.currentTime;
      oscillator.type='sine';oscillator.frequency.setValueAtTime(240,now);oscillator.frequency.exponentialRampToValueAtTime(150,now+.2);
      gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.09,now+.015);gain.gain.exponentialRampToValueAtTime(.0001,now+.22);
      oscillator.connect(gain);gain.connect(errorContext.destination);oscillator.start(now);oscillator.stop(now+.23);
      oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
    }catch(_){}
  }
  function shuffle(items){for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items;}
  function current(){return tokens.findIndex(t=>!t.done);}
  function progress(){
    const count=tokens.filter(t=>t.done).length;
    $('avance').textContent=`${count} de ${tokens.length} sonidos`;
    $('marcador').setAttribute('aria-valuenow',String(count));$('marcador').setAttribute('aria-valuetext',`${count} de ${tokens.length} sonidos`);
    const stars=count===tokens.length?3:count>=Math.ceil(tokens.length*2/3)?2:count>=Math.ceil(tokens.length/3)?1:0;
    $('estrellas-color').style.clipPath=`inset(0 ${100-stars*100/3}% 0 0)`;
  }
  function resetDrag(){
    if(drag){const d=drag;drag=null;const el=tokens[d.i].el;el.style.transform='';el.classList.remove('arrastrando');try{if(el.hasPointerCapture(d.pointer))el.releasePointerCapture(d.pointer);}catch(_){}}
    bins.forEach(b=>b.classList.remove('sobre'));
  }
  function select(i){
    if(phase!=='playing'||i!==current()||tokens[i].done)return;
    selected=i;sound(tokens[i].id,tokens[i].intensity,tokens[i].el);$('mensaje').textContent='¿Suave o fuerte? Lleva la ficha a su canasta.';
  }
  function place(i,destination){
    if(phase!=='playing'||i!==current()||!tokens[i]||tokens[i].done)return false;
    resetDrag();stopAudio();const t=tokens[i];t.el.classList.remove('rebota');
    if(t.intensity!==destination){
      phase='feedback';void t.el.offsetWidth;t.el.classList.add('rebota');errorSound();
      $('mensaje').textContent='Intenta otra vez. Puedes volver a escuchar.';
      later(()=>{t.el.classList.remove('rebota');phase='playing';},500);return false;
    }
    t.done=true;t.el.disabled=true;t.el.classList.add('salida-correcta');selected=null;phase='resolving';
    const bin=$('canasta-'+destination);bin.classList.add('recibe');
    const kept=document.createElement('span');kept.className='ficha-guardada';kept.setAttribute('aria-label',t.name);
    const img=document.createElement('img');img.src=pieces+t.image+'.webp';img.alt='';kept.append(img);$('guardadas-'+destination).append(kept);
    later(()=>bin.classList.remove('recibe'),550);progress();$('mensaje').textContent='¡Muy bien! Se queda en su canasta.';
    later(()=>{
      if(tokens.every(token=>token.done)){phase='celebrating';$('celebrar').showModal();$('continuar').focus();voice('final');}
      else showCurrent();
    },850);return true;
  }
  function createToken(t,i){
    const b=document.createElement('button');t.el=b;b.type='button';b.className='ficha';
    b.setAttribute('aria-label',`${t.name}. Toca para escuchar o arrastra a una canasta`);
    const body=document.createElement('span');body.className='ficha-cuerpo';
    const img=document.createElement('img');img.src=pieces+t.image+'.webp';img.alt='';img.draggable=false;body.append(img);
    const meter=document.createElement('span');meter.className='medidor-sonido';meter.setAttribute('aria-hidden','true');
    for(let n=0;n<6;n++){const bar=document.createElement('span');bar.className='medidor-barra';meter.append(bar);}
    body.append(meter);b.append(body);
    b.addEventListener('pointerdown',e=>{
      if(phase!=='playing'||t.done||drag||e.button!==0)return;
      selected=i;stopAudio();drag={i,x:e.clientX,y:e.clientY,pointer:e.pointerId,moved:false};b.setPointerCapture(e.pointerId);
    });
    b.addEventListener('pointermove',e=>{
      if(!drag||drag.i!==i||drag.pointer!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>8)drag.moved=true;
      if(!drag.moved)return;e.preventDefault();b.classList.add('arrastrando');b.style.transform=`translate(${dx}px,${dy}px) scale(1.04)`;
      bins.forEach(bin=>{const r=bin.getBoundingClientRect();bin.classList.toggle('sobre',e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom);});
    });
    b.addEventListener('pointerup',e=>{
      if(!drag||drag.i!==i||drag.pointer!==e.pointerId)return;
      const moved=drag.moved,destination=moved?bins.find(bin=>{const r=bin.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;}):null;
      resetDrag();ignoreClickUntil=Date.now()+350;if(destination)place(i,destination.dataset.destino);else if(!moved)select(i);
    });
    b.addEventListener('pointercancel',resetDrag);b.addEventListener('lostpointercapture',()=>{if(drag?.i===i)resetDrag();});
    b.addEventListener('click',()=>{if(Date.now()>ignoreClickUntil)select(i);});return b;
  }
  function showCurrent(){
    const i=current();if(i<0)return;stopAudio();phase='entering';selected=i;
    const el=tokens[i].el;el.classList.add('entrando');$('fichas').replaceChildren(el);$('mensaje').textContent='Escucha…';
    later(()=>{el.classList.remove('entrando');phase='playing';if(!document.hidden&&!$('info').open)sound(tokens[i].id,tokens[i].intensity,el);},reduceMotion?0:700);
  }
  function prepare(){
    resetDrag();stopAudio();timers.forEach(clearTimeout);timers.clear();selected=null;
    tokens=shuffle(catalog.flatMap(item=>['fuerte','suave'].map(intensity=>({...item,intensity,done:false}))));
    tokens.forEach(createToken);$('guardadas-fuerte').replaceChildren();$('guardadas-suave').replaceChildren();
    $('portada').hidden=true;$('final').hidden=true;$('juego').hidden=false;$('fichas').replaceChildren();progress();
  }
  async function start(){
    const version=++voiceVersion;prepare();phase='intro';$('mensaje').textContent='Escucha y lleva cada sonido a su canasta.';
    await voice('introduccion');if(version!==voiceVersion)return;showCurrent();
  }
  async function save(){
    if(saved||saving)return;saving=true;$('guardar-otra').hidden=true;$('guardado').textContent='Guardando tu avance…';
    const f=$('form-completar');try{const r=await fetch(f.action,{method:'POST',body:new FormData(f),credentials:'same-origin'});const data=await r.json();if(!r.ok||!data.ok)throw Error('save');saved=true;$('guardado').textContent='✓ Tu avance está guardado';}
    catch(_){$('guardado').textContent='No pudimos guardar tu avance. Puedes intentarlo otra vez.';$('guardar-otra').hidden=false;}finally{saving=false;}
  }
  $('entrar').addEventListener('click',start);$('repetir').addEventListener('click',start);$('guardar-otra').addEventListener('click',save);
  $('continuar').addEventListener('click',()=>{$('celebrar').close();stopAudio();phase='final';$('juego').hidden=true;$('final').hidden=false;$('repetir').focus();save();});
  bins.forEach(bin=>bin.addEventListener('click',()=>{if(phase==='playing'&&selected!==null)place(selected,bin.dataset.destino);}));
  document.querySelectorAll('[data-ejemplo]').forEach(b=>b.addEventListener('click',()=>sound(tokens[current()]?.id||'campana',b.dataset.ejemplo)));
  $('ayuda').addEventListener('click',()=>{resetDrag();stopAudio();$('info').showModal();});
  $('info').addEventListener('close',()=>{if(phase==='playing')select(current());});
  $('sonido').addEventListener('click',()=>{muted=!muted;stopAudio();$('sonido').textContent=muted?'🔇':'🔊';$('sonido').setAttribute('aria-pressed',String(muted));$('sonido').setAttribute('aria-label',muted?'Activar sonidos':'Silenciar sonidos');});
  $('celebrar').addEventListener('cancel',e=>e.preventDefault());
  document.addEventListener('visibilitychange',()=>{if(document.hidden){resetDrag();stopAudio();}else if(phase==='playing'&&!$('info').open)select(current());});
  window.addEventListener('pagehide',()=>{voiceVersion++;resetDrag();stopAudio();timers.forEach(clearTimeout);errorContext?.close();});
})();
