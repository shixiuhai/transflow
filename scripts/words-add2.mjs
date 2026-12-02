import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9381', defaultViewport: null });
const p = await b.newPage();
await p.goto('http://127.0.0.1:8130/article.html', { waitUntil: 'networkidle0' });
const box = await p.evaluate(() => {
  const el = [...document.querySelectorAll('article p')].find((x) => x.getBoundingClientRect().width > 100);
  const r = el.getBoundingClientRect();
  return { x: r.left + 5, y: r.top + 20, x2: r.left + 300 };
});
await p.mouse.move(box.x, box.y); await p.mouse.down(); await p.mouse.move(box.x2, box.y, { steps: 8 }); await p.mouse.up();
await sleep(300); await p.keyboard.press('t'); await sleep(900);
const cdp = await p.createCDPSession(); await cdp.send('DOM.enable');
async function findDoc(){ return cdp.send('DOM.getDocument',{depth:-1,pierce:true}); }
let doc=await findDoc(); let target=null;
function find(n, pred){ if(!n)return null; if(pred(n))return n; for(const c of n.children||[]){const r=find(c,pred);if(r)return r;} for(const s of n.shadowRoots||[]){const r=find(s,pred);if(r)return r;} return null; }
function btnText(n){return (n.children||[]).map(c=>c.nodeValue).join('');}
target=find(doc.root,n=>n.nodeName==='BUTTON'&&btnText(n).startsWith('拆词'));
if(target){let m=await cdp.send('DOM.getBoxModel',{nodeId:target.nodeId});let q=m.model.content;await p.mouse.click((q[0]+q[2]+q[4]+q[6])/4,(q[1]+q[3]+q[5]+q[7])/4);}
await sleep(1200);
doc=await findDoc();
target=find(doc.root,n=>n.nodeName==='BUTTON'&&(n.attributes||[]).includes('data-word-act')&&(n.attributes||[]).includes('add'));
if(target){await cdp.send('DOM.scrollIntoViewIfNeeded',{nodeId:target.nodeId});let m=await cdp.send('DOM.getBoxModel',{nodeId:target.nodeId});let q=m.model.content;console.log('coords',q);await p.mouse.click((q[0]+q[2]+q[4]+q[6])/4,(q[1]+q[3]+q[5]+q[7])/4);}
await sleep(800);
doc=await findDoc(); let checked=0, rows=0;
function walk(n){ if(!n)return; const a=n.attributes||[]; if(a.includes('word-row'))rows++; if(n.nodeName==='BUTTON'&&btnText(n)==='✓')checked++; for(const c of n.children||[])walk(c); for(const s of n.shadowRoots||[])walk(s); }
walk(doc.root);
console.log({rows, checked});
await p.screenshot({path:'/tmp/words-add2.png'});
await b.disconnect();
