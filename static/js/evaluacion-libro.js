(() => {
'use strict';
const $=id=>document.getElementById(id),root=$('libro'),base=root.dataset.assets;
const questions=[
 {kind:'objeto',title:'Un sonido conocido',prompt:'Escucha. ¿Qué está sonando?',sound:'campana',choices:['campana','tambor'],answer:'campana'},
 {kind:'silencio',title:'El sonido descansa',prompt:'Escucha. ¿Hay sonido o silencio?',sound:null,image:'silencio',answer:'silencio'},
 {kind:'objeto',title:'¡A escuchar!',prompt:'¿Cuál de estos objetos escuchaste?',sound:'maracas',choices:['trompeta','maracas'],answer:'maracas'},
 {kind:'silencio',title:'Un pequeño tintineo',prompt:'Escucha. ¿Hay sonido o silencio?',sound:'llaves',answer:'sonido'},
 {kind:'objeto',title:'Descubre el instrumento',prompt:'Escucha y encuentra el instrumento.',sound:'tambor',choices:['tambor','campana'],answer:'tambor'},
 {kind:'intensidad',title:'Una campana juguetona',prompt:'¿Este sonido es fuerte o suave?',sound:'campana',intensity:'suave',answer:'suave'},
 {kind:'intensidad',title:'El tambor nos saluda',prompt:'¿Este sonido es fuerte o suave?',sound:'tambor',intensity:'fuerte',answer:'fuerte'},
 {kind:'intensidad',drag:true,title:'Cada sonido a su lugar',prompt:'Lleva las maracas a fuerte o suave.',sound:'maracas',intensity:'suave',answer:'suave'},
 {kind:'intensidad',title:'La trompeta musical',prompt:'Escucha. ¿Suena fuerte o suave?',sound:'trompeta',intensity:'fuerte',answer:'fuerte'},
 {kind:'intensidad',drag:true,title:'La última aventura',prompt:'Lleva el tambor a fuerte o suave.',sound:'tambor',intensity:'suave',answer:'suave'}
];
const names={campana:'Campana',tambor:'Tambor',maracas:'Maracas',trompeta:'Trompeta',sonido:'Sonido',silencio:'Silencio',fuerte:'Fuerte',suave:'Suave'};
let index=0,attempts=Array(10).fill(0),completed=0,locked=false,playing=false,audio=null,timer=null,epoch=0,saving=false,saved=false,drag=null;
try{const v=JSON.parse(localStorage.getItem(root.dataset.key));if(v&&Number.isInteger(v.completed)&&v.completed>=0&&v.completed<=10&&Array.isArray(v.attempts)&&v.attempts.length===10&&v.attempts.every(n=>Number.isInteger(n)&&n>=0)){completed=v.completed;attempts=v.attempts;}}catch(_){}
if(completed>0)$('empezar').textContent=completed===10?'▶ Ver mi libro terminado':'▶ Continuar mi libro';
function persist(){try{localStorage.setItem(root.dataset.key,JSON.stringify({completed,attempts}));}catch(_){}}
function stop(){epoch++;clearTimeout(timer);if(audio){audio.pause();audio=null;}window.speechSynthesis?.cancel();playing=false;$('pagina').classList.remove('escuchando');$('escuchar').disabled=false;}
function playClip(q,version){if(epoch!==version)return;playing=true;$('pagina').classList.add('escuchando');$('escuchar').disabled=true;
 const end=()=>{if(epoch!==version)return;playing=false;$('pagina').classList.remove('escuchando');$('escuchar').disabled=false;};
 if(!q.sound){$('mensaje').textContent='Escucha…';timer=setTimeout(()=>{if(epoch!==version)return;$('mensaje').textContent='¿Qué escuchaste?';end();},1600);return;}
 const clip=new Audio(base+'audio/'+q.sound+'.mp3');audio=clip;clip.volume=q.intensity==='suave'?.18:.8;clip.onended=end;clip.onerror=()=>{end();$('mensaje').textContent='No cargó el sonido. Toca Escuchar otra vez.';};clip.play().then(()=>{if(epoch===version)timer=setTimeout(()=>{clip.pause();end();},2500);}).catch(()=>{end();$('mensaje').textContent='Toca Escuchar otra vez para activar el sonido.';});
}
function listen(narrate=false){stop();if(locked)return;const version=epoch,q=questions[index];playing=true;$('escuchar').disabled=true;$('mensaje').textContent='';
 if(narrate&&window.speechSynthesis&&window.SpeechSynthesisUtterance){const voice=new SpeechSynthesisUtterance(q.prompt);voice.lang='es-MX';voice.rate=.88;let started=false;const go=()=>{if(started)return;started=true;clearTimeout(timer);window.speechSynthesis.cancel();playClip(q,version);};voice.onend=go;voice.onerror=go;window.speechSynthesis.speak(voice);timer=setTimeout(go,9000);}else playClip(q,version);
}
function option(value,q){const b=document.createElement('button');b.className='opcion';b.type='button';b.dataset.value=value;
 if(q.kind==='objeto'){const img=document.createElement('img');img.src=base+'img/'+value+'.webp';img.alt='';b.append(img);}else{const icon=document.createElement('span');icon.className='simbolo';icon.textContent=({sonido:'♫',silencio:'🤫',suave:'🔉',fuerte:'🔊'})[value];icon.setAttribute('aria-hidden','true');b.append(icon);}
 const label=document.createElement('span');label.textContent=names[value];b.append(label);b.addEventListener('click',()=>answer(value,b));return b;
}
function answer(value,button){if(locked||playing)return;attempts[index]++;persist();
 if(value!==questions[index].answer){$('mensaje').textContent='Escuchemos otra vez. ¡Tú puedes!';button.classList.remove('sacudir');void button.offsetWidth;button.classList.add('sacudir');return;}
 locked=true;stop();completed=index+1;persist();button.classList.add('acierto');$('mensaje').textContent='¡Lo encontraste!';$('siguiente').hidden=false;$('siguiente').focus();document.querySelectorAll('.opcion').forEach(b=>b.disabled=true);steps();
}
function steps(){$('pasos').replaceChildren();for(let n=0;n<10;n++){const dot=document.createElement('span');dot.className='paso'+(n<completed?' hecho':n===index?' actual':'');dot.textContent=n<completed?'✓':String(n+1);dot.setAttribute('aria-label',`Actividad ${n+1}${n<completed?', completada':n===index?', actual':''}`);$('pasos').append(dot);}}
function show(){stop();locked=false;$('siguiente').hidden=true;$('mensaje').textContent='';const q=questions[index];$('tema').textContent=index<5?'Sonido y silencio':'Fuerte y suave';$('titulo').textContent=q.title;$('contador').textContent=`Aventura ${index+1} de 10`;$('pregunta').textContent=q.prompt;$('indicacion').textContent=q.drag?'Arrastra la imagen o toca tu respuesta.':'Escucha primero. Después toca tu respuesta.';
 // En las preguntas de identificación no revelamos la respuesta con la ilustración.
 $('imagen').parentElement.classList.toggle('misterio',q.kind==='objeto');$('imagen').src=base+'img/'+(q.kind==='objeto'?'silencio':q.image||q.sound)+'.webp';$('imagen').alt=q.drag?names[q.sound]+'. Arrastra hacia tu respuesta.':'';
 $('numero-izquierda').textContent=String(index*2+1);$('numero-derecha').textContent=String(index*2+2);$('opciones').replaceChildren(...(q.choices||(q.kind==='silencio'?['sonido','silencio']:['suave','fuerte'])).map(v=>option(v,q)));steps();$('pagina').classList.remove('pasando');void $('pagina').offsetWidth;$('pagina').classList.add('pasando');$('pregunta').focus();listen(true);
}
async function save(){if(saving||saved)return;saving=true;$('guardar').hidden=true;$('guardado').textContent='Guardando tu libro…';try{const form=$('formulario'),body=new FormData(form);body.set('resultado','100');const response=await fetch(form.action,{method:'POST',body,credentials:'same-origin'}),data=await response.json();if(!response.ok||!data.ok)throw Error();saved=true;$('guardado').textContent='✓ Tu evaluación está guardada';}catch(_){$('guardado').textContent='No pudimos guardar. Puedes intentarlo otra vez.';$('guardar').hidden=false;}finally{saving=false;}}
function finish(){stop();$('aventura').hidden=true;$('final').hidden=false;save();}
$('empezar').addEventListener('click',()=>{$('portada').hidden=true;if(completed===10){finish();return;}index=completed;$('aventura').hidden=false;show();});
$('siguiente').addEventListener('click',()=>{if(!locked)return;if(index===9){finish();return;}index++;show();});$('escuchar').addEventListener('click',()=>listen());$('guardar').addEventListener('click',save);
$('repetir').addEventListener('click',()=>{completed=0;attempts=Array(10).fill(0);index=0;persist();$('final').hidden=true;$('aventura').hidden=false;show();});
const image=$('imagen');image.draggable=false;image.addEventListener('pointerdown',e=>{if(!questions[index]?.drag||locked||playing||e.button!==0)return;drag={x:e.clientX,y:e.clientY,id:e.pointerId};image.setPointerCapture(e.pointerId);});image.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;e.preventDefault();image.style.transform=`translate(${e.clientX-drag.x}px,${e.clientY-drag.y}px)`;image.classList.add('arrastre');});
function release(e){if(!drag)return;drag=null;image.style.transform='';image.classList.remove('arrastre');if(e.type!=='pointerup')return;const choice=[...document.querySelectorAll('.opcion')].find(b=>{const r=b.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;});if(choice)answer(choice.dataset.value,choice);}
image.addEventListener('pointerup',release);image.addEventListener('pointercancel',release);window.addEventListener('pagehide',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
})();
