import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9387', defaultViewport: null });
const targets = (await (await fetch('http://127.0.0.1:9387/json/list')).json()).filter((x) => x.type === 'service_worker');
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
await popup.evaluate(() => chrome.storage.local.set({ 'tf:wizardDone': true }));
await popup.evaluate((payload) => chrome.runtime.sendMessage({ type: 'vocab-add', payload }), { term: 'We are told that speed is a virtue. Read faster, skim more.', translation: '我们被告知速度是一种美德。读得更快，略读更多。', sourceLang: 'en', targetLang: 'zh' });
const options = await b.newPage();
await options.setViewport({ width: 454, height: 800 });
await options.goto(`chrome-extension://${id}/options.html`, { waitUntil: 'networkidle0' });
await options.evaluate(() => [...document.querySelectorAll('.sectionnav button')].find((b) => b.textContent === '单词本')?.click());
await sleep(300);
await options.evaluate(() => [...document.querySelectorAll('.vocab-uuid .btn')].find((b) => b.textContent?.includes('复制 UUID'))?.click());
await sleep(300);
console.log('copy toast', await options.evaluate(() => document.querySelector('.toast')?.textContent ?? null));
await options.screenshot({ path: '/tmp/copy-uuid.png' });

const page = await b.newPage();
await page.setViewport({ width: 390, height: 780 });
await page.goto(`chrome-extension://${id}/vocab.html`, { waitUntil: 'networkidle0' });
await sleep(400);
await page.evaluate(() => [...document.querySelectorAll('.row-actions button')].find((b) => b.textContent === '拆词')?.click());
await sleep(1000);
console.log('modal', await page.evaluate(() => document.querySelector('.word-modal')?.innerText?.slice(0, 160)));
await page.screenshot({ path: '/tmp/vocab-breakdown2.png' });
await b.disconnect();
