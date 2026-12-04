(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const root = $('musirama'), base = root.dataset.assets;
  const labels = {campana:'Campana',tambor:'Tambor',maracas:'Maracas',triangulo:'Triángulo',pandereta:'Pandereta',trompeta:'Trompeta',silbato:'Silbato',llaves:'Llaves',papel:'Papel',puerta:'Puerta',beso:'Beso',patito:'Patito',estornudo:'Estornudo',aplauso:'Aplauso',silencio:'Silencio'};
  const rounds = [['campana'],['tambor'],['maracas'],['campana','tambor'],['maracas','silbato'],['llaves','puerta'],['campana','tambor','maracas','silbato'],['triangulo','pandereta','beso','patito'],['trompeta','papel','estornudo','aplauso']];
  let index=0, phase='cover', deck=[], selected=[], found=0, muted=false, saved=false, saving=false;
  let audio=null, finishAudio=null, audioTimer=null, clock=null, flipTimer=null, carouselTimer=null, token=0, slide=0;
  const image = id => base+'img/'+id+'.webp';
  function stopAudio(){clearTimeout(audioTimer);if(audio){audio.pause();audio.onended=null;audio.onerror=null;audio=null;}if(finishAudio){const done=finishAudio;finishAudio=null;done();}}
  function play(id){
    stopAudio();
    if(id==='silencio'||muted)return Promise.resolve();
    return new Promise(resolve=>{
      const clip=new Audio(base+'audio/'+id+'.mp3');audio=clip;clip.volume=.7;
      const done=()=>{if(audio===clip){clip.pause();audio=null;}clearTimeout(audioTimer);finishAudio=null;resolve();};
      finishAudio=done;clip.onended=done;
      clip.onerror=()=>{$('audio-aviso').textContent='No se pudo reproducir. Puedes volver a escucharlo.';done();};
      clip.play().then(()=>{if(audio===clip)audioTimer=setTimeout(done,3000);}).catch(()=>{$('audio-aviso').textContent='Toca Escuchar para activar el sonido.';done();});
    });
  }
  function clearTimers(){token++;clearTimeout(clock);clearTimeout(flipTimer);clearTimeout(carouselTimer);stopAudio();}
  function focusInstruction(){ $('instruccion').focus({preventScroll:true}); }
  function shuffle(list){const copy=[...list];for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;}
  function status(){ $('parejas').textContent=`${found} de ${rounds[index].length} ${rounds[index].length===1?'pareja':'parejas'}`; }
  function updateCards(){
    [...$('cartas').children].forEach((button,i)=>{
      const card=deck[i], visible=phase==='observe'||card.matched||selected.includes(i);
      button.classList.toggle('visible',visible);button.classList.toggle('encontrada',card.matched);
      button.disabled=phase!=='playing'||card.matched||selected.includes(i);
      button.setAttribute('aria-label',visible?labels[card.id]+(card.matched?', pareja encontrada':''):`Carta ${i+1}, oculta`);
      button.setAttribute('aria-pressed',String(visible));
      button.querySelector('.cara').setAttribute('aria-hidden',String(!visible));
    });status();
  }
  function prepare(){
    clearTimers();phase='ready';selected=[];found=0;
    deck=shuffle([...rounds[index],...rounds[index],'silencio']).map(id=>({id,matched:false}));
    $('portada').hidden=true;$('final').hidden=true;$('juego').hidden=false;
    $('nivel').textContent=`Nivel ${Math.floor(index/3)+1}`;
    $('cantidad').textContent=`${deck.length} cartas · ${rounds[index].length} ${rounds[index].length===1?'pareja':'parejas'} + Silencio`;
    $('rondas').replaceChildren(...[0,1,2].map(i=>{const dot=document.createElement('span');dot.textContent=i<index%3?'✓':String(i+1);dot.className=i===index%3?'actual':i<index%3?'hecha':'';dot.setAttribute('aria-label',`Ronda ${i+1}${i===index%3?', actual':''}`);return dot;}));
    $('cartas').className='cartas cartas-'+deck.length;
    $('cartas').replaceChildren(...deck.map((card,i)=>{
      const b=document.createElement('button');b.type='button';b.className='carta';
      const back=document.createElement('span');back.className='reverso';back.textContent='♫';back.setAttribute('aria-hidden','true');
      const face=document.createElement('span');face.className='cara';
      const img=document.createElement('img');img.src=image(card.id);img.alt='';img.draggable=false;face.append(img);
      if(card.id==='silencio'){const badge=document.createElement('span');badge.className='silencio-etiqueta';badge.textContent='🤫';face.append(badge);}
      b.append(back,face);b.addEventListener('click',()=>flip(i));return b;
    }));
    $('instruccion').textContent='¡Vamos a comenzar!';$('mensaje').textContent='';$('contador').textContent='';
    $('iniciar').hidden=false;updateCards();
  }
  function presentation(){
    phase='presentation';$('iniciar').hidden=true;slide=0;
    $('presentacion-ronda').textContent=`Nivel ${Math.floor(index/3)+1} · Ronda ${index%3+1}`;
    $('presentacion').showModal();showSlide();
  }
  async function showSlide(){
    const ticket=++token;clearTimeout(carouselTimer);stopAudio();
    const items=[...rounds[index],'silencio'],id=items[slide];
    $('presentacion-imagen').src=image(id);$('presentacion-imagen').alt=labels[id];$('presentacion-nombre').textContent=labels[id];
    $('presentacion-paso').textContent=`${slide+1} de ${items.length}`;
    $('audio-aviso').textContent=id==='silencio'?'Esta carta no suena y no tiene pareja.':'';
    $('jugar').hidden=true;$('siguiente-sonido').hidden=false;$('siguiente-sonido').disabled=true;
    $('siguiente-sonido').textContent=slide===items.length-1?'¡Listo!':'Siguiente →';
    await play(id);
    if(ticket!==token||phase!=='presentation')return;
    $('siguiente-sonido').disabled=false;
    if(slide===items.length-1){$('siguiente-sonido').hidden=true;$('jugar').hidden=false;return;}
    carouselTimer=setTimeout(()=>{if(ticket===token&&!document.hidden){slide++;showSlide();}},1200);
  }
  function observe(){
    clearTimers();$('presentacion').close();phase='observe';let remaining=5;
    $('instruccion').textContent='Mira y recuerda';$('mensaje').textContent='';
    const tick=()=>{
      if(phase!=='observe')return;
      if(document.hidden||$('info').open){clock=setTimeout(tick,250);return;}
      $('contador').textContent=remaining>0?String(remaining):'';
      if(remaining===0){phase='playing';$('instruccion').textContent=index===0?'Toca una carta y busca su pareja':'¡Encuentra las parejas!';updateCards();focusInstruction();return;}
      remaining--;clock=setTimeout(tick,1000);
    };updateCards();tick();
  }
  function flip(i){
    if(phase!=='playing'||deck[i].matched||selected.includes(i))return;
    selected.push(i);updateCards();const id=deck[i].id;play(id);
    if(id==='silencio'){
      phase='resolving';$('mensaje').textContent='🤫 ¡Silencio! Sigue buscando.';updateCards();
      flipTimer=setTimeout(()=>{selected=selected.filter(n=>n!==i);phase='playing';$('mensaje').textContent='';updateCards();},1200);return;
    }
    if(selected.length<2)return;
    phase='resolving';updateCards();
    const [a,b]=selected;
    if(deck[a].id===deck[b].id){
      deck[a].matched=deck[b].matched=true;found++;$('mensaje').textContent='¡Encontraste una pareja!';selected=[];updateCards();
      flipTimer=setTimeout(()=>{if(found===rounds[index].length){phase='celebrate';stopAudio();$('celebracion').showModal();$('continuar').focus();}else{phase='playing';updateCards();}},1000);
    }else{
      $('mensaje').textContent='Son diferentes. ¡Prueba otra vez!';
      flipTimer=setTimeout(()=>{selected=[];phase='playing';updateCards();},1500);
    }
  }
  async function save(){
    if(saved||saving)return;saving=true;$('guardar-otra').hidden=true;$('guardado').textContent='Guardando tu avance…';
    const form=$('form-completar');
    try{const response=await fetch(form.action,{method:'POST',body:new FormData(form),credentials:'same-origin'});const result=await response.json();if(!response.ok||!result.ok)throw Error('save');saved=true;$('guardado').textContent='✓ Tu avance está guardado';}
    catch(_){$('guardado').textContent='No pudimos guardar tu avance. Puedes intentarlo otra vez.';$('guardar-otra').hidden=false;}finally{saving=false;}
  }
  $('entrar').addEventListener('click',()=>{index=0;prepare();$('iniciar').focus();});
  $('iniciar').addEventListener('click',presentation);
  $('siguiente-sonido').addEventListener('click',()=>{slide++;showSlide();});
  $('reescuchar').addEventListener('click',()=>{clearTimeout(carouselTimer);showSlide();});
  $('jugar').addEventListener('click',observe);
  $('continuar').addEventListener('click',()=>{
    $('celebracion').close();index++;
    if(index<rounds.length){prepare();presentation();}
    else{clearTimers();phase='final';$('juego').hidden=true;$('final').hidden=false;$('repetir').focus();save();}
  });
  $('repetir').addEventListener('click',()=>{index=0;prepare();$('iniciar').focus();});
  $('guardar-otra').addEventListener('click',save);
  $('ayuda').addEventListener('click',()=>{stopAudio();$('info').showModal();});
  $('sonido').addEventListener('click',()=>{muted=!muted;stopAudio();$('sonido').textContent=muted?'🔇':'🔊';$('sonido').setAttribute('aria-pressed',String(muted));$('sonido').setAttribute('aria-label',muted?'Activar sonidos':'Silenciar sonidos');});
  ['presentacion','celebracion'].forEach(id=>$(id).addEventListener('cancel',e=>{e.preventDefault();if(id==='presentacion'){clearTimers();$(id).close();phase='ready';$('iniciar').hidden=false;$('iniciar').focus();}}));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAudio();else if(phase==='presentation'&&$('presentacion').open)showSlide();});
  window.addEventListener('pagehide',clearTimers);
})();
