const fs=require('fs'),vm=require('vm'),assert=require('assert');
class El{constructor(){this.children=[];this.dataset={assets:'/static/musirama/'};this.listeners={};this.classList={toggle(){}};this.hidden=false;this.open=false;}addEventListener(n,f){this.listeners[n]=f;}setAttribute(){}append(...nodes){this.children.push(...nodes)}replaceChildren(...nodes){this.children=nodes}querySelector(){return new El()}focus(){}showModal(){this.open=true}close(){this.open=false}}
let nodes={},queue=new Map(),n=0,posts=0;
const sandbox={document:{hidden:false,getElementById:id=>nodes[id]||=(new El()),createElement:()=>new El(),addEventListener(){}},window:{addEventListener(){}},Audio:function(){this.play=()=>Promise.resolve();this.pause=()=>{};},setTimeout:(fn)=>{queue.set(++n,fn);return n},clearTimeout:id=>queue.delete(id),FormData:function(){},fetch:async()=>{posts++;return{ok:true,json:async()=>({ok:true})}},Math,Promise};
let source=fs.readFileSync('static/js/musirama.js','utf8').replace(/\}\)\(\);\s*$/,`globalThis.test={prepare,flip,observe,get:()=>({index,phase,deck,selected,found}),setup:i=>{index=i;prepare();phase='playing';updateCards();},rounds};})();`);
vm.runInNewContext(source,sandbox);const t=sandbox.test;
const flush=()=>{const pending=[...queue.values()];queue.clear();pending.forEach(f=>f())};
for(let r=0;r<9;r++){
 t.setup(r);let state=t.get();assert.equal(state.deck.length,r<3?3:r<6?5:9);
 const silence=state.deck.findIndex(c=>c.id==='silencio');t.flip(silence);assert.equal(t.get().found,0);flush();assert.equal(t.get().phase,'playing');assert.equal(t.get().selected.length,0);
 const groups={};state.deck.forEach((c,i)=>{if(c.id!=='silencio')(groups[c.id]||=[]).push(i)});
 if(Object.keys(groups).length>1){const ids=Object.values(groups);t.flip(ids[0][0]);t.flip(ids[1][0]);const before=t.get().selected.length;t.flip(silence);assert.equal(t.get().selected.length,before);flush();assert.equal(t.get().selected.length,0)}
 for(const [a,b] of Object.values(groups)){t.flip(a);t.flip(a);assert.equal(t.get().selected.length,1);t.flip(b);flush()}
 assert.equal(t.get().phase,'celebrate');assert.equal(t.get().found,t.rounds[r].length);
}
// All five observation seconds must pass before cards become playable.
t.setup(0);t.observe();assert.equal(t.get().phase,'observe');for(let i=0;i<4;i++)flush();assert.equal(t.get().phase,'observe');flush();assert.equal(t.get().phase,'playing');
// Finish ninth round and verify exactly one completion request.
t.setup(8);let groups={};t.get().deck.forEach((c,i)=>{if(c.id!=='silencio')(groups[c.id]||=[]).push(i)});for(const [a,b] of Object.values(groups)){t.flip(a);t.flip(b);flush()};nodes.continuar.listeners.click();
setImmediate(()=>{assert.equal(t.get().phase,'final');assert.equal(posts,1);console.log('9 rondas, 3/5/9 cartas, Silencio, errores, toques repetidos, cuenta de 5 segundos y guardado final: correctos')});
