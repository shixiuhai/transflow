import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9382', defaultViewport: null });
const p = await b.newPage();
await p.setViewport({ width: 1000, height: 700 });
await p.goto('http://127.0.0.1:8130/long.html', { waitUntil: 'networkidle0' });
const box = await p.evaluate(() => {
  const ps = [...document.querySelectorAll('p')];
  const a = ps[1].getBoundingClientRect(), z = ps[4].getBoundingClientRect();
  return { x: a.left + 4, y: a.top + 8, x2: z.left + 500, y2: z.top + 8 };
});
await p.mouse.move(box.x, box.y); await p.mouse.down(); await p.mouse.move(box.x2, box.y2, { steps: 15 }); await p.mouse.up();
await sleep(300); await p.keyboard.press('t'); await sleep(900);
const cdp = await p.createCDPSession(); await cdp.send('DOM.enable');
async function clickText(prefix) {
  const doc = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
  let target = null;
  function walk(n){ if(!n)return; if(n.nodeName==='BUTTON'){ const t=(n.children||[]).map(c=>c.nodeValue).join(''); if(t.startsWith(prefix)) target=n; } for(const c of n.children||[])walk(c); for(const s of n.shadowRoots||[])walk(s); }
  walk(doc.root);
  if (!target) return false;
  const m = await cdp.send('DOM.getBoxModel', { nodeId: target.nodeId });
  const q=m.model.content; const x=(q[0]+q[2]+q[4]+q[6])/4, y=(q[1]+q[3]+q[5]+q[7])/4;
  await p.mouse.click(x,y); return true;
}
await clickText('拆词');
await sleep(1600);
const doc = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
let rows=0, addButtons=0, pager=[];
function walk2(n){ if(!n)return; const attrs=n.attributes||[]; if(attrs.includes('word-row')) rows++; if(attrs.includes('data-word-act')){ const t=(n.children||[]).map(c=>c.nodeValue).join(''); if(t==='＋') addButtons++; } if(n.nodeName==='BUTTON'){ const t=(n.children||[]).map(c=>c.nodeValue).join(''); if(t==='上一页'||t==='下一页') pager.push(t); } for(const c of n.children||[])walk2(c); for(const s of n.shadowRoots||[])walk2(s); }
walk2(doc.root);
console.log({ rows, addButtons, pager });
await p.screenshot({ path: '/tmp/words-e2e.png' });
await b.disconnect();
