const fs=require('fs'),vm=require('vm'),assert=require('assert');
class Element{
 constructor(){this.children=[];this.dataset={assets:'/static/musirama/',piezas:'/static/canastas/img/piezas/'};this.listeners={};this.style={setProperty(){}};this.classes=new Set();this.classList={add:(...a)=>a.forEach(x=>this.classes.add(x)),remove:(...a)=>a.forEach(x=>this.classes.delete(x)),toggle:(x,b)=>b?this.classes.add(x):this.classes.delete(x)};this.hidden=false;this.open=false;this.textContent='';this.attrs={};}
 addEventListener(n,fn){this.listeners[n]=fn;}setAttribute(k,v){this.attrs[k]=v}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x;}focus(){}showModal(){this.open=true}close(){this.open=false}getBoundingClientRect(){return{left:0,right:200,top:300,bottom:500}}setPointerCapture(){}hasPointerCapture(){return true}releasePointerCapture(){}
}
const nodes={};const get=id=>nodes[id]||=(new Element());const bins=['fuerte','suave'].map(x=>{const b=get('canasta-'+x);b.dataset.destino=x;return b;});
let tasks=new Map(),id=0,posts=0,volumes=[];
const sandbox={document:{hidden:false,getElementById:get,querySelectorAll:s=>s==='[data-destino]'?bins:[],createElement:()=>new Element(),addEventListener(){}},window:{matchMedia:()=>({matches:false}),addEventListener(){}},Audio:function(){this.play=()=>{volumes.push(this.volume);return Promise.resolve()};this.pause=()=>{}},setTimeout:(fn,ms)=>{tasks.set(++id,{fn,ms});return id},clearTimeout:i=>tasks.delete(i),Date,Math,FormData:function(){},fetch:async()=>{posts++;return{ok:true,json:async()=>({ok:true})}}};
const source=fs.readFileSync('static/js/canastas.js','utf8').replace(/\}\)\(\);\s*$/,`globalThis.test={start,place,select,get:()=>({phase,tokens,selected,audio}),sound};})();`);
vm.runInNewContext(source,sandbox);const t=sandbox.test;
const flush=()=>{const f=[...tasks.values()];tasks.clear();f.sort((a,b)=>a.ms-b.ms).forEach(x=>x.fn());};
(async()=>{
 await t.start();assert.equal(t.get().phase,'entering');assert.equal(volumes.length,0);assert.equal(t.get().tokens.length,8);assert.equal(nodes.fichas.children.length,1);
 flush();await Promise.resolve();assert.equal(t.get().phase,'playing');
 for(let i=0;i<8;i++){
  const token=t.get().tokens[i];assert.equal(t.get().selected,i);assert.equal(nodes.fichas.children.length,1);
  assert.ok(token.el.classes.has('sonando-'+token.intensity));
  assert.equal(t.place(i,token.intensity==='fuerte'?'suave':'fuerte'),false);assert.equal(t.get().phase,'feedback');assert.equal(token.done,false);
  assert.equal(t.place(i,token.intensity),false);flush();assert.equal(t.get().phase,'playing');
  t.select(i);await Promise.resolve();assert.equal(t.place(i,token.intensity),true);assert.equal(t.place(i,token.intensity),false);
  assert.equal(token.el.classes.has('sonando-fuerte'),false);assert.equal(token.el.classes.has('sonando-suave'),false);
  flush();if(i<7){assert.equal(t.get().phase,'entering');flush();await Promise.resolve();assert.equal(t.get().phase,'playing');}
 }
 assert.equal(t.get().phase,'celebrating');assert.equal(nodes.celebrar.open,true);
 assert.equal(nodes['guardadas-fuerte'].children.length,4);assert.equal(nodes['guardadas-suave'].children.length,4);
 assert.equal(nodes.marcador.attrs['aria-valuenow'],'8');assert.ok(volumes.includes(.8)&&volumes.includes(.18));
 nodes.continuar.listeners.click();await Promise.resolve();await Promise.resolve();assert.equal(t.get().phase,'final');assert.equal(posts,1);
 await t.start();assert.equal(nodes['guardadas-fuerte'].children.length,0);assert.equal(nodes['guardadas-suave'].children.length,0);
 console.log('8 sonidos: entrada antes del audio, vibración por intensidad, reintentos, bloqueo de doble acierto, colección, estrellas, reinicio y guardado: correctos');
})().catch(e=>{console.error(e);process.exitCode=1});
