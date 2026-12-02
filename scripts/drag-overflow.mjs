import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9390', defaultViewport: null });
const p = await b.newPage();
await p.setViewport({ width: 600, height: 400 });
await p.goto('http://127.0.0.1:8130/long.html', { waitUntil: 'networkidle0' });
const box = await p.evaluate(() => {
  window.scrollTo(0, document.body.scrollHeight);
  const ps = [...document.querySelectorAll('p')];
  const el = ps[ps.length - 1];
  el.scrollIntoView({ block: 'end' });
  const r = el.getBoundingClientRect();
  return { x: r.left + 4, y: r.top + 4, x2: r.left + 500 };
});
await p.mouse.move(box.x, box.y); await p.mouse.down(); await p.mouse.move(box.x2, box.y, { steps: 8 }); await p.mouse.up();
await sleep(250); await p.keyboard.press('t'); await sleep(900);
const cdp = await p.createCDPSession(); await cdp.send('DOM.enable');
async function doc(){return cdp.send('DOM.getDocument',{depth:-1,pierce:true});}
function find(n,pred){ if(!n)return null; if(pred(n))return n; for(const c of n.children||[]){const r=find(c,pred);if(r)return r;} for(const s of n.shadowRoots||[]){const r=find(s,pred);if(r)return r;} return null; }
let d=await doc(); let card=find(d.root,n=>(n.attributes||[]).includes('card'));
let boxm=await cdp.send('DOM.getBoxModel',{nodeId:card.nodeId}); let q=boxm.model.border; let rect1={x:q[0],y:q[1],w:q[2]-q[0],h:q[5]-q[1],bottom:q[5]};
console.log('initial',rect1);
await p.screenshot({path:'/tmp/card-bottom-before.png'});
// drag grip
let grip=find(d.root,n=>(n.attributes||[]).includes('card-grip'));
if(grip){const gm=await cdp.send('DOM.getBoxModel',{nodeId:grip.nodeId});const g=gm.model.border;const gx=(g[0]+g[2])/2,gy=(g[1]+g[5])/2;await p.mouse.move(gx,gy);await p.mouse.down();await p.mouse.move(gx-120,gy-100,{steps:10});await p.mouse.up();await sleep(300);}
d=await doc(); card=find(d.root,n=>(n.attributes||[]).includes('card')); boxm=await cdp.send('DOM.getBoxModel',{nodeId:card.nodeId}); q=boxm.model.border; console.log('afterDrag',{x:q[0],y:q[1],w:q[2]-q[0],h:q[5]-q[1],bottom:q[5]});
// open words
let words=find(d.root,n=>(n.attributes||[]).includes('words'));
// click 拆词 button (find by text)
let btn=find(d.root,n=>n.nodeName==='BUTTON'&&(n.children||[]).map(c=>c.nodeValue).join('').startsWith('拆词'));
if(btn){const bm=await cdp.send('DOM.getBoxModel',{nodeId:btn.nodeId});const bb=bm.model.content;await p.mouse.click((bb[0]+bb[2])/2,(bb[1]+bb[5])/2);await sleep(1200);}
d=await doc();card=find(d.root,n=>(n.attributes||[]).includes('card'));boxm=await cdp.send('DOM.getBoxModel',{nodeId:card.nodeId});q=boxm.model.border;console.log('afterWords',{x:q[0],y:q[1],w:q[2]-q[0],h:q[5]-q[1],bottom:q[5]});
await p.screenshot({path:'/tmp/card-bottom-after.png'});
await b.disconnect();
