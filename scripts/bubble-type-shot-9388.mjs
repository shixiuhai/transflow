import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9388', defaultViewport: null });
async function selectAndTranslate(p) {
  const box = await p.evaluate(() => {
    const el = [...document.querySelectorAll('article p')].find((x) => x.getBoundingClientRect().width > 100);
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    return { x: r.left + 4, y: r.top + 12, x2: r.left + Math.min(r.width - 4, 420) };
  });
  await p.mouse.move(box.x, box.y); await p.mouse.down(); await p.mouse.move(box.x2, box.y, { steps: 10 }); await p.mouse.up();
  await sleep(250); await p.keyboard.press('t'); await sleep(900);
}
const p1 = await b.newPage();
await p1.setViewport({ width: 466, height: 476 });
await p1.goto('http://127.0.0.1:8130/article.html', { waitUntil: 'networkidle0' });
await selectAndTranslate(p1);
await p1.screenshot({ path: '/tmp/type-466.png' });
const cdp = await p1.createCDPSession(); await cdp.send('DOM.enable');
let doc = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
let target = null;
function walk(n){ if(!n)return; if(n.nodeName==='BUTTON' && (n.children||[]).map(c=>c.nodeValue).join('').startsWith('拆词')) target=n; for(const c of n.children||[])walk(c); for(const s of n.shadowRoots||[])walk(s); }
walk(doc.root);
if (target) { const m=await cdp.send('DOM.getBoxModel',{nodeId:target.nodeId}); const q=m.model.content; await p1.mouse.click((q[0]+q[2]+q[4]+q[6])/4,(q[1]+q[3]+q[5]+q[7])/4); }
await sleep(1200);
await p1.screenshot({ path: '/tmp/type-466-words.png' });

const p2 = await b.newPage();
await p2.setViewport({ width: 360, height: 640 });
await p2.goto('http://127.0.0.1:8130/article.html', { waitUntil: 'networkidle0' });
await selectAndTranslate(p2);
await p2.screenshot({ path: '/tmp/type-360.png' });
console.log('done');
await b.disconnect();
