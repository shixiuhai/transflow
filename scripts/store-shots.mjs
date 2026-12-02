import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9393', defaultViewport: null });
const targets = (await (await fetch('http://127.0.0.1:9393/json/list')).json()).filter((x) => x.type === 'service_worker');
let id = '';
for (const t of targets) {
  const ws = new WebSocket(t.webSocketDebuggerUrl); const pending = new Map(); let seq = 0;
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const send = (method, params = {}) => { const i = ++seq; ws.send(JSON.stringify({ id: i, method, params })); return new Promise((r) => pending.set(i, r)); };
  await send('Runtime.enable');
  const r = await send('Runtime.evaluate', { expression: 'chrome.runtime.getManifest().name', returnByValue: true });
  if ((r.result?.result?.value ?? '').includes('TransFlow')) { id = new URL(t.url).host; ws.close(); break; }
  ws.close();
}
const popup = await b.newPage();
await popup.goto(`chrome-extension://${id}/popup.html`, { waitUntil: 'domcontentloaded' });
await popup.evaluate(async ({ ak, sk }) => {
  await chrome.storage.local.set({ 'tf:wizardDone': true });
  const current = await chrome.runtime.sendMessage({ type: 'get-settings' });
  await chrome.runtime.sendMessage({ type: 'save-settings', patch: { provider: { active: 'volc', fallback: [], configs: { volc: { accessKey: ak, secretKey: sk } } }, language: { source: 'auto', target: 'zh' } } });
  const v = await chrome.storage.local.get('tf:settings');
  return Boolean(current.ok && v);
}, { ak: process.env.VOLC_AK, sk: process.env.VOLC_SK });

const page = await b.newPage();
await page.setViewport({ width: 1280, height: 800 });
await page.goto('http://127.0.0.1:8130/article.html', { waitUntil: 'networkidle0' });
await page.evaluate(() => { document.body.style.zoom = '1'; });
await page.keyboard.down('Alt'); await page.keyboard.press('t'); await page.keyboard.up('Alt');
await sleep(2600);
await page.screenshot({ path: '/tmp/store-page.png' });
// restore, select a sentence for bubble
await page.keyboard.down('Alt'); await page.keyboard.press('t'); await page.keyboard.up('Alt');
await sleep(500);
const box = await page.evaluate(() => { const el = document.querySelectorAll('article p')[0]; const r=el.getBoundingClientRect(); return {x:r.left+4,y:r.top+12,x2:r.left+430}; });
await page.mouse.move(box.x, box.y); await page.mouse.down(); await page.mouse.move(box.x2, box.y, { steps: 10 }); await page.mouse.up();
await sleep(300); await page.keyboard.press('t'); await sleep(1200);
await page.screenshot({ path: '/tmp/store-bubble.png' });
// open words via CDP
const cdp = await page.createCDPSession(); await cdp.send('DOM.enable');
let doc = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
function find(n,pred){ if(!n)return null; if(pred(n))return n; for(const c of n.children||[]){const r=find(c,pred);if(r)return r;} for(const s of n.shadowRoots||[]){const r=find(s,pred);if(r)return r;} return null; }
let btn=find(doc.root,n=>n.nodeName==='BUTTON'&&(n.children||[]).map(c=>c.nodeValue).join('').startsWith('拆词'));
if(btn){const m=await cdp.send('DOM.getBoxModel',{nodeId:btn.nodeId});const q=m.model.content;await page.mouse.click((q[0]+q[2]+q[4]+q[6])/4,(q[1]+q[3]+q[5]+q[7])/4);await sleep(1600);await page.screenshot({path:'/tmp/store-words.png'});}

const options = await b.newPage();
await options.setViewport({ width: 1280, height: 800 });
await options.goto(`chrome-extension://${id}/options.html`, { waitUntil: 'networkidle0' });
await sleep(500);
await options.screenshot({ path: '/tmp/store-options.png' });

const review = await b.newPage();
await review.setViewport({ width: 1280, height: 800 });
await review.goto(`chrome-extension://${id}/review.html`, { waitUntil: 'networkidle0' });
await sleep(500);
await review.screenshot({ path: '/tmp/store-review.png' });
console.log('done', id);
await b.disconnect();
