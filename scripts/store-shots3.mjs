import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9395', defaultViewport: null });
const targets = (await (await fetch('http://127.0.0.1:9395/json/list')).json()).filter((x) => x.type === 'service_worker');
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
  await chrome.runtime.sendMessage({ type: 'save-settings', patch: { provider: { active: 'volc', fallback: [], configs: { volc: { accessKey: ak, secretKey: sk } } }, language: { source: 'auto', target: 'zh' } } });
  for (const [term, translation, context] of [
    ['serendipity', '意外发现美好事物的能力', 'It was pure serendipity that we met in Kyoto.'],
    ['resilient', '有韧性的；能恢复的', 'Children are often more resilient than adults.'],
    ['ephemeral', '短暂的；转瞬即逝的', 'The cherry blossoms are beautiful but ephemeral.'],
  ]) await chrome.runtime.sendMessage({ type: 'vocab-add', payload: { term, translation, context, sourceLang: 'en', targetLang: 'zh' } });
}, { ak: process.env.VOLC_AK, sk: process.env.VOLC_SK });

const page = await b.newPage();
await page.setViewport({ width: 1280, height: 800 });
await page.goto('http://127.0.0.1:8130/store-demo.html', { waitUntil: 'networkidle0' });
await page.keyboard.down('Alt'); await page.keyboard.press('t'); await page.keyboard.up('Alt');
await sleep(2800);
await page.screenshot({ path: '/tmp/store3-page.png' });
await page.keyboard.down('Alt'); await page.keyboard.press('t'); await page.keyboard.up('Alt');
await sleep(600);
const box = await page.evaluate(() => { const el = document.querySelectorAll('p')[3]; el.scrollIntoView({block:'center'}); const r=el.getBoundingClientRect(); return {x:r.left+4,y:r.top+10,x2:r.left+560}; });
await page.mouse.move(box.x, box.y); await page.mouse.down(); await page.mouse.move(box.x2, box.y, { steps: 10 }); await page.mouse.up();
await sleep(300); await page.keyboard.press('t'); await sleep(1200);
await page.screenshot({ path: '/tmp/store3-bubble.png' });
const cdp = await page.createCDPSession(); await cdp.send('DOM.enable');
let doc = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
function find(n,pred){ if(!n)return null; if(pred(n))return n; for(const c of n.children||[]){const r=find(c,pred);if(r)return r;} for(const s of n.shadowRoots||[]){const r=find(s,pred);if(r)return r;} return null; }
let btn=find(doc.root,n=>n.nodeName==='BUTTON'&&(n.children||[]).map(c=>c.nodeValue).join('').startsWith('拆词'));
if(btn){const m=await cdp.send('DOM.getBoxModel',{nodeId:btn.nodeId});const q=m.model.content;await page.mouse.click((q[0]+q[2]+q[4]+q[6])/4,(q[1]+q[3]+q[5]+q[7])/4);await sleep(1600);await page.screenshot({path:'/tmp/store3-words.png'});}

const options = await b.newPage();
await options.setViewport({ width: 1280, height: 800 });
await options.goto(`chrome-extension://${id}/options.html`, { waitUntil: 'networkidle0' });
// clear keys before screenshot
await options.evaluate(async () => { await chrome.runtime.sendMessage({ type: 'save-settings', patch: { provider: { active: 'volc', fallback: [], configs: { volc: {} } } } }); });
await options.reload({ waitUntil: 'networkidle0' }); await sleep(400);
await options.screenshot({ path: '/tmp/store3-options.png' });

const review = await b.newPage();
await review.setViewport({ width: 1280, height: 800 });
await review.goto(`chrome-extension://${id}/review.html`, { waitUntil: 'networkidle0' }); await sleep(500);
await review.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('开始复习'))?.click());
await sleep(500);
await review.screenshot({ path: '/tmp/store3-review.png' });

const vocab = await b.newPage();
await vocab.setViewport({ width: 1280, height: 800 });
await vocab.goto(`chrome-extension://${id}/vocab.html`, { waitUntil: 'networkidle0' }); await sleep(500);
await vocab.screenshot({ path: '/tmp/store3-vocab.png' });
console.log('done', id);
await b.disconnect();
