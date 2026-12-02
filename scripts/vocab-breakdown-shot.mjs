import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9386', defaultViewport: null });
const targets = (await (await fetch('http://127.0.0.1:9386/json/list')).json()).filter((x) => x.type === 'service_worker');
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
for (const [term, translation] of [
  ['We are told that speed is a virtue. Read faster, skim more.', '我们被告知速度是一种美德。读得更快，略读更多。'],
  ['serendipity', '意外发现美好事物的能力'],
]) {
  await popup.evaluate((payload) => chrome.runtime.sendMessage({ type: 'vocab-add', payload }), { term, translation, sourceLang: 'en', targetLang: 'zh' });
}
const page = await b.newPage();
await page.setViewport({ width: 390, height: 780 });
await page.goto(`chrome-extension://${id}/vocab.html`, { waitUntil: 'networkidle0' });
await sleep(500);
const clicked = await page.evaluate(() => {
  const btn = [...document.querySelectorAll('.row-actions button')].find((b) => b.textContent === '拆词');
  btn?.click(); return Boolean(btn);
});
await sleep(900);
console.log('clicked', clicked, await page.evaluate(() => document.querySelector('.word-modal')?.innerText?.slice(0, 220)));
await page.screenshot({ path: '/tmp/vocab-breakdown.png' });
const add = await page.evaluate(() => { const b = document.querySelector('.wb-act[aria-label^="加入单词本"]'); b?.click(); return Boolean(b); });
await sleep(700);
console.log('add', add, await page.evaluate(() => document.querySelector('.toast')?.textContent ?? null));
await page.screenshot({ path: '/tmp/vocab-breakdown-add.png' });
await b.disconnect();
