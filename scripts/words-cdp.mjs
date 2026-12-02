import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9380', defaultViewport: null });
const p = await b.newPage();
await p.setViewport({ width: 1000, height: 700 });
await p.goto('http://127.0.0.1:8130/article.html', { waitUntil: 'networkidle0' });
const box = await p.evaluate(() => {
  const el = [...document.querySelectorAll('article p')].find((x) => x.getBoundingClientRect().width > 100);
  el.scrollIntoView({ block: 'center' });
  const r = el.getBoundingClientRect();
  return { x: r.left + 5, y: r.top + 20, x2: r.left + 260 };
});
await p.mouse.move(box.x, box.y); await p.mouse.down(); await p.mouse.move(box.x2, box.y, { steps: 8 }); await p.mouse.up();
await sleep(300); await p.keyboard.press('t'); await sleep(1000);
const cdp = await p.createCDPSession();
await cdp.send('DOM.enable');
const doc = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
const found = [];
function walk(node, depth=0) {
  if (!node) return;
  if (node.nodeName === 'BUTTON') {
    const text = (node.children||[]).map(c=>c.nodeValue).join('');
    found.push({ id: node.nodeId, text, attrs: node.attributes });
  }
  for (const child of node.children || []) walk(child, depth+1);
  for (const sr of node.shadowRoots || []) walk(sr, depth+1);
}
walk(doc.root);
console.log(found.slice(0,20));
await b.disconnect();
