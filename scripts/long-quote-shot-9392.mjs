import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9392', defaultViewport: null });
async function selectLong(p) {
  const box = await p.evaluate(() => {
    const ps = [...document.querySelectorAll('article p')];
    const a = ps[0].getBoundingClientRect(), z = ps[2].getBoundingClientRect();
    ps[0].scrollIntoView({ block: 'center' });
    const a2 = ps[0].getBoundingClientRect(), z2 = ps[2].getBoundingClientRect();
    return { x: a2.left + 4, y: a2.top + 10, x2: z2.left + 500, y2: z2.top + 10 };
  });
  await p.mouse.move(box.x, box.y); await p.mouse.down(); await p.mouse.move(box.x2, box.y2, { steps: 15 }); await p.mouse.up();
  await sleep(250); await p.keyboard.press('t'); await sleep(900);
}
const p = await b.newPage();
await p.setViewport({ width: 466, height: 476 });
await p.goto('http://127.0.0.1:8130/article.html', { waitUntil: 'networkidle0' });
await selectLong(p);
await p.screenshot({ path: '/tmp/long-quote-collapsed.png' });
const cdp = await p.createCDPSession(); await cdp.send('DOM.enable');
let doc = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
let target=null;
function walk(n){ if(!n)return; if(n.nodeName==='BUTTON' && (n.children||[]).map(c=>c.nodeValue).join('').includes('展开原文')) target=n; for(const c of n.children||[])walk(c); for(const s of n.shadowRoots||[])walk(s); }
walk(doc.root);
console.log('toggle', Boolean(target));
if(target){ const m=await cdp.send('DOM.getBoxModel',{nodeId:target.nodeId}); const q=m.model.content; await p.mouse.click((q[0]+q[2]+q[4]+q[6])/4,(q[1]+q[3]+q[5]+q[7])/4); await sleep(400); await p.screenshot({path:'/tmp/long-quote-expanded.png'}); }
await b.disconnect();
