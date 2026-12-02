import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9392', defaultViewport: null });
const p = await b.newPage();
await p.setViewport({ width: 600, height: 400 });
await p.goto('http://127.0.0.1:8130/article.html', { waitUntil: 'networkidle0' });
const sbox = await p.evaluate(() => { const r=document.querySelector('article p').getBoundingClientRect(); return {x:r.left+4,y:r.top+10,x2:r.left+300}; });
await p.mouse.move(sbox.x,sbox.y); await p.mouse.down(); await p.mouse.move(sbox.x2,sbox.y,{steps:8}); await p.mouse.up(); await sleep(250); await p.keyboard.press('t'); await sleep(900);
const cdp = await p.createCDPSession(); await cdp.send('DOM.enable');
async function doc(){return cdp.send('DOM.getDocument',{depth:-1,pierce:true});}
function find(n,pred){if(!n)return null;if(pred(n))return n;for(const c of n.children||[]){const r=find(c,pred);if(r)return r;}for(const s of n.shadowRoots||[]){const r=find(s,pred);if(r)return r;}return null;}
let d=await doc(); let grip=find(d.root,n=>(n.attributes||[]).includes('card-grip'));
let gb=(await cdp.send('DOM.getBoxModel',{nodeId:grip.nodeId})).model.border; console.log('before',gb);
const gx=(gb[0]+gb[2])/2, gy=(gb[1]+gb[5])/2;
await p.mouse.move(gx,gy); await p.mouse.down(); await p.mouse.move(gx-150,gy+80,{steps:12}); await p.mouse.up(); await sleep(300);
d=await doc(); grip=find(d.root,n=>(n.attributes||[]).includes('card-grip')); gb=(await cdp.send('DOM.getBoxModel',{nodeId:grip.nodeId})).model.border; console.log('after',gb);
await p.screenshot({path:'/tmp/grip-verified.png'}); await b.disconnect();
