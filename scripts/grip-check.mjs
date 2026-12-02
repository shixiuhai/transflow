import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9391', defaultViewport: null });
const p = await b.newPage();
await p.setViewport({ width: 600, height: 400 });
await p.goto('http://127.0.0.1:8130/article.html', { waitUntil: 'networkidle0' });
const box = await p.evaluate(() => { const el = document.querySelector('article p'); const r = el.getBoundingClientRect(); return { x:r.left+4,y:r.top+10,x2:r.left+300 }; });
await p.mouse.move(box.x,box.y); await p.mouse.down(); await p.mouse.move(box.x2,box.y,{steps:8}); await p.mouse.up();
await sleep(250); await p.keyboard.press('t'); await sleep(900);
const cdp = await p.createCDPSession(); await cdp.send('DOM.enable');
const doc = await cdp.send('DOM.getDocument',{depth:-1,pierce:true});
const found=[];
function walk(n,depth=0){ if(!n)return; const a=n.attributes||[]; if(a.some(x=>String(x).includes('card-grip')||String(x).includes('card'))) found.push({id:n.nodeId,name:n.nodeName,attrs:a}); for(const c of n.children||[])walk(c,depth+1); for(const s of n.shadowRoots||[])walk(s,depth+1); }
walk(doc.root);
console.log(found.slice(-10));
const grip=found.find(x=>x.attrs.includes('card-grip'));
if(grip){const m=await cdp.send('DOM.getBoxModel',{nodeId:grip.id});const q=m.model.border;console.log('gripbox',q);const gx=(q[0]+q[2])/2,gy=(q[1]+q[5])/2;await p.mouse.move(gx,gy);await p.mouse.down();await p.mouse.move(gx-120,gy-80,{steps:10});await p.mouse.up();await sleep(300);await p.screenshot({path:'/tmp/grip-drag.png'});}
await b.disconnect();
