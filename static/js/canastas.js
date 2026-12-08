(() => {
  'use strict';
  const $=id=>document.getElementById(id),root=$('canastas'),base=root.dataset.assets;
  const names={campana:'Campana',tambor:'Tambor',maracas:'Maracas',trompeta:'Trompeta'};
  const rounds=[['campana'],['tambor','maracas'],['campana','maracas','trompeta']];
  const bins=[...document.querySelectorAll('[data-destino]')];
  let round=0,phase='cover',tokens=[],selected=null,drag=null,muted=false,audio=null,audioTimer=null,saved=false,saving=false,ignoreClickUntil=0;
  const timers=new Set();
  function later(fn,ms){const id=setTimeout(()=>{timers.delete(id);fn();},ms);timers.add(id);return id;}
  function stopAudio(){clearTimeout(audioTimer);if(audio){audio.pause();audio=null;}}
  function sound(id,intensity){
    stopAudio();$('audio-error').textContent='';if(muted)return;
    const clip=new Audio(base+'audio/'+id+'.mp3');audio=clip;clip.volume=intensity==='fuerte'?.8:.18;
    clip.onerror=()=>{if(audio!==clip)return;$('audio-error').textContent='No pudimos reproducir el sonido. Toca la ficha para reintentar.';};
    clip.play().then(()=>{if(audio===clip)audioTimer=setTimeout(()=>{clip.pause();if(audio===clip)audio=null;},3000);}).catch(()=>{if(audio!==clip)return;$('audio-error').textContent='Toca la ficha otra vez para activar su sonido.';});
  }
  function shuffle(items){for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items;}
  function progress(){const count=tokens.filter(t=>t.done).length;$('avance').textContent=`${count} de ${tokens.length} sonidos`;}
  function select(i){if(phase!=='playing'||!tokens[i]||tokens[i].done||i!==tokens.findIndex(t=>!t.done))return;selected=i;tokens.forEach((t,n)=>t.el.classList.toggle('seleccionada',n===i));sound(tokens[i].id,tokens[i].intensity);$('mensaje').textContent='¿Fuerte o suave? Lleva la ficha a su canasta.';}
  function resetDrag(){
    if(drag){const current=drag;drag=null;const el=tokens[current.i].el;el.style.transform='';el.classList.remove('arrastrando');try{if(el.hasPointerCapture(current.pointer))el.releasePointerCapture(current.pointer);}catch(_){}}
    bins.forEach(b=>b.classList.remove('sobre'));
  }
  function place(i,destination){
    if(phase!=='playing'||!tokens[i]||tokens[i].done||i!==tokens.findIndex(t=>!t.done))return false;
    const t=tokens[i];t.el.classList.remove('nueva','rebota');
    if(t.intensity!==destination){
      void t.el.offsetWidth;t.el.classList.add('rebota');later(()=>t.el.classList.remove('rebota'),500);
      $('mensaje').textContent='¡Rebotó! Escucha otra vez y prueba la otra canasta.';sound(t.id,t.intensity);return false;
    }
    stopAudio();t.done=true;t.el.disabled=true;t.el.classList.remove('seleccionada');t.el.classList.add('salida-correcta');selected=null;
    const bin=$('canasta-'+destination);bin.classList.add('recibe');
    const kept=document.createElement('span');kept.className='ficha-guardada';kept.setAttribute('aria-label',names[t.id]);
    const keptImg=document.createElement('img');keptImg.src=base+'img/'+t.id+'.webp';keptImg.alt='';kept.append(keptImg);$('guardadas-'+destination).append(kept);later(()=>bin.classList.remove('recibe'),550);
    later(()=>{t.el.classList.add('clasificada');t.el.classList.remove('salida-correcta');},260);
    $('mensaje').textContent=destination==='fuerte'?'¡Sí! Ese sonido es fuerte.':'¡Sí! Ese sonido es suave.';progress();
    phase='resolving';
    later(()=>{if(tokens.every(t=>t.done)){phase='celebrating';$('celebrar').showModal();$('continuar').focus();}else{phase='playing';showCurrent();}},700);
    return true;
  }
  function prepare(){
    stopAudio();resetDrag();timers.forEach(clearTimeout);timers.clear();selected=null;phase='playing';
    tokens=shuffle(rounds[round].flatMap(id=>['fuerte','suave'].map(intensity=>({id,intensity,done:false}))));
    $('portada').hidden=true;$('final').hidden=true;$('juego').hidden=false;$('ronda').textContent=`Tanda ${round+1} de ${rounds.length}`;
    $('mensaje').textContent='Toca una ficha para escuchar. ¡Juega a tu ritmo!';
    tokens.forEach((t,i)=>{
      const b=document.createElement('button');t.el=b;b.type='button';b.className='ficha nueva';b.style.setProperty('--demora',`${i*.12}s`);
      b.setAttribute('aria-label',`${names[t.id]}, ficha ${i+1}. Toca para escuchar y seleccionar`);
      const img=document.createElement('img');img.src=base+'img/'+t.id+'.webp';img.alt='';img.draggable=false;
      const speaker=document.createElement('span');speaker.className='oir';speaker.textContent='🔊';speaker.setAttribute('aria-hidden','true');b.append(img,speaker);
      b.addEventListener('animationend',()=>b.classList.remove('nueva'));
      b.addEventListener('pointerdown',e=>{
        if(phase!=='playing'||t.done||drag||e.button!==0)return;
        select(i);b.classList.remove('nueva','rebota');drag={i,x:e.clientX,y:e.clientY,pointer:e.pointerId,moved:false};b.setPointerCapture(e.pointerId);
      });
      b.addEventListener('pointermove',e=>{
        if(!drag||drag.i!==i||drag.pointer!==e.pointerId)return;
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(Math.hypot(dx,dy)>8)drag.moved=true;
        if(!drag.moved)return;e.preventDefault();b.classList.add('arrastrando');b.style.transform=`translate(${dx}px,${dy}px) scale(1.07)`;
        bins.forEach(bin=>{const r=bin.getBoundingClientRect();bin.classList.toggle('sobre',e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom);});
      });
      b.addEventListener('pointerup',e=>{
        if(!drag||drag.i!==i||drag.pointer!==e.pointerId)return;
        const moved=drag.moved;const destination=moved?bins.find(bin=>{const r=bin.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;}):null;
        resetDrag();ignoreClickUntil=Date.now()+350;if(destination)place(i,destination.dataset.destino);
      });
      b.addEventListener('pointercancel',resetDrag);
      b.addEventListener('lostpointercapture',()=>{if(drag?.i===i)resetDrag();});
      b.addEventListener('click',()=>{if(Date.now()>ignoreClickUntil)select(i);});
    });progress();showCurrent();
  }
  function showCurrent(){
    const i=tokens.findIndex(t=>!t.done);if(i<0)return;
    $('fichas').replaceChildren(tokens[i].el);selected=i;
    $('mensaje').textContent='Escucha… ¿en qué canasta va?';
    sound(tokens[i].id,tokens[i].intensity);
  }
  function start(){
    $('guardadas-fuerte').replaceChildren();$('guardadas-suave').replaceChildren();round=0;prepare();
  }
  async function save(){
    if(saved||saving)return;saving=true;$('guardar-otra').hidden=true;$('guardado').textContent='Guardando tu avance…';
    const f=$('form-completar');
    try{const r=await fetch(f.action,{method:'POST',body:new FormData(f),credentials:'same-origin'});const data=await r.json();if(!r.ok||!data.ok)throw Error('save');saved=true;$('guardado').textContent='✓ Tu avance está guardado';}
    catch(_){$('guardado').textContent='No pudimos guardar tu avance. Puedes intentarlo otra vez.';$('guardar-otra').hidden=false;}finally{saving=false;}
  }
  $('entrar').addEventListener('click',()=>{$('bienvenida').showModal();});
  $('comenzar').addEventListener('click',()=>{$('bienvenida').close();start();$('instruccion').focus();});
  document.querySelectorAll('[data-ejemplo]').forEach(b=>b.addEventListener('click',()=>sound(tokens.find(t=>!t.done)?.id||'campana',b.dataset.ejemplo)));
  bins.forEach(bin=>bin.addEventListener('click',()=>{if(phase!=='playing')return;if(selected===null){$('mensaje').textContent='Primero toca una ficha para escucharla.';return;}place(selected,bin.dataset.destino);}));
  $('continuar').addEventListener('click',()=>{$('celebrar').close();round++;if(round<rounds.length){prepare();$('instruccion').focus();}else{stopAudio();phase='final';$('juego').hidden=true;$('final').hidden=false;$('repetir').focus();save();}});
  $('repetir').addEventListener('click',start);$('guardar-otra').addEventListener('click',save);
  $('ayuda').addEventListener('click',()=>{resetDrag();stopAudio();$('info').showModal();});
  $('sonido').addEventListener('click',()=>{muted=!muted;stopAudio();$('sonido').textContent=muted?'🔇':'🔊';$('sonido').setAttribute('aria-pressed',String(muted));$('sonido').setAttribute('aria-label',muted?'Activar sonidos':'Silenciar sonidos');});
  $('bienvenida').addEventListener('close',()=>{if(phase==='cover')stopAudio();});$('celebrar').addEventListener('cancel',e=>e.preventDefault());
  document.addEventListener('visibilitychange',()=>{if(document.hidden){resetDrag();stopAudio();}});
  window.addEventListener('pagehide',()=>{resetDrag();stopAudio();timers.forEach(clearTimeout);});
})();
