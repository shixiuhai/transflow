import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9380', defaultViewport: null });
const p = (await b.pages()).find(x => x.url().includes('article.html'));
const cdp = await p.createCDPSession();
await cdp.send('DOM.enable');
let doc = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
let target = null;
const rows = [];
function walk(node) {
  if (!node) return;
  if (node.nodeName === 'BUTTON') {
    const text = (node.children||[]).map(c=>c.nodeValue).join('');
    if (text.startsWith('拆词')) target = node;
    if ((node.attributes||[]).includes('data-word-act')) rows.push(text);
  }
  if ((node.attributes||[]).includes('word-row')) rows.push('ROW');
  for (const child of node.children || []) walk(child);
  for (const sr of node.shadowRoots || []) walk(sr);
}
walk(doc.root);
console.log('target', target?.nodeId, rows.length);
if (target) {
  const box = await cdp.send('DOM.getBoxModel', { nodeId: target.nodeId });
  const q = box.model.content;
  const x = (q[0]+q[2]+q[4]+q[6])/4, y = (q[1]+q[3]+q[5]+q[7])/4;
  await p.mouse.click(x, y);
  await sleep(1200);
  doc = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
  const rows2 = []; const texts=[];
  function walk2(n){ if(!n)return; if((n.attributes||[]).includes('word-row')) rows2.push(n); if(n.nodeName==='BUTTON'&&(n.attributes||[]).includes('data-word-act')) texts.push((n.children||[]).map(c=>c.nodeValue).join('')); for(const c of n.children||[])walk2(c); for(const s of n.shadowRoots||[])walk2(s);}
  walk2(doc.root);
  console.log('rows after', rows2.length, 'buttons', texts);
  await p.screenshot({ path: '/tmp/words-panel.png' });
}
await b.disconnect();
