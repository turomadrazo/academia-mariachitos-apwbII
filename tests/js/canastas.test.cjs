const fs=require('fs'),vm=require('vm'),assert=require('assert');
class Element{
 constructor(){this.children=[];this.dataset={assets:'/static/musirama/'};this.listeners={};this.style={setProperty(){}};this.classList={add(){},remove(){},toggle(){}};this.hidden=false;this.open=false;}
 addEventListener(n,fn){this.listeners[n]=fn;}setAttribute(){}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x;}focus(){}showModal(){this.open=true}close(){this.open=false}getBoundingClientRect(){return{left:0,right:200,top:300,bottom:500}}setPointerCapture(){}hasPointerCapture(){return true}releasePointerCapture(){}
}
const nodes={};const get=id=>nodes[id]||=(new Element());const bins=['fuerte','suave'].map(x=>{const b=get('canasta-'+x);b.dataset.destino=x;return b;});
let tasks=new Map(),id=0,posts=0,volumes=[];
const sandbox={document:{getElementById:get,querySelectorAll:s=>s==='[data-destino]'?bins:[],createElement:()=>new Element(),addEventListener(){}},window:{addEventListener(){}},Audio:function(){this.play=()=>{volumes.push(this.volume);return Promise.resolve()};this.pause=()=>{}},setTimeout:fn=>{tasks.set(++id,fn);return id},clearTimeout:i=>tasks.delete(i),Date,Math,FormData:function(){},fetch:async()=>{posts++;return{ok:true,json:async()=>({ok:true})}}};
const source=fs.readFileSync('static/js/canastas.js','utf8').replace(/\}\)\(\);\s*$/,`globalThis.test={prepare,place,select,get:()=>({round,phase,tokens,selected,audio}),setRound:i=>{round=i;prepare();},sound};})();`);
vm.runInNewContext(source,sandbox);const t=sandbox.test;const flush=()=>{const f=[...tasks.values()];tasks.clear();f.forEach(x=>x());};
for(let round=0;round<3;round++){
 t.setRound(round);assert.equal(t.get().tokens.length,[2,4,6][round]);const tokens=t.get().tokens;
 const currentAudio=t.get().audio;nodes.bienvenida.listeners.close();assert.equal(t.get().audio,currentAudio);const first=tokens[0];assert.equal(t.place(0,first.intensity==='fuerte'?'suave':'fuerte'),false);assert.equal(first.done,false);flush();
 t.select(0);assert.equal(t.get().selected,0);
 tokens.forEach((token,i)=>{assert.equal(nodes.fichas.children.length,1);assert.equal(t.get().selected,i);assert.equal(t.place(i,token.intensity),true);assert.equal(t.place(i,token.intensity),false);if(i<tokens.length-1)assert.equal(t.place(i+1,tokens[i+1].intensity),false);flush();});
 assert.equal(t.get().phase,'celebrating');flush();assert.equal(nodes.celebrar.open,true);
}
assert.equal(nodes['guardadas-fuerte'].children.length,6);assert.equal(nodes['guardadas-suave'].children.length,6);assert.ok(volumes.includes(.8)&&volumes.includes(.18));nodes.continuar.listeners.click();
setImmediate(()=>{assert.equal(t.get().phase,'final');assert.equal(posts,1);console.log('Tres tandas, intensidad, rechazos, selección, aciertos y guardado final: correctos');});
