import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9384', defaultViewport: null });
const targets = (await (await fetch('http://127.0.0.1:9384/json/list')).json()).filter((x) => x.type === 'service_worker');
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
const added = await popup.evaluate(() => chrome.runtime.sendMessage({ type: 'vocab-add', payload: { term: 'sync-ui-check', translation: '同步界面检查', sourceLang: 'en', targetLang: 'zh' } }));
const sync = await popup.evaluate(() => chrome.runtime.sendMessage({ type: 'vocab-sync-now' }));
const state = await popup.evaluate(() => chrome.runtime.sendMessage({ type: 'vocab-get' }));
console.log('data', JSON.stringify({ added: added.ok, sync, uuid: state.data.uuid, items: state.data.items.length }));
await popup.close();

const options = await b.newPage();
await options.setViewport({ width: 454, height: 760 });
await options.goto(`chrome-extension://${id}/options.html`, { waitUntil: 'networkidle0' });
await sleep(500);
const clicked = await options.evaluate(() => {
  const btn = [...document.querySelectorAll('.quickbar .quick')].find((x) => x.textContent?.includes('同步'));
  btn?.click();
  return Boolean(btn);
});
await sleep(1800);
const toast = await options.evaluate(() => document.querySelector('.toast')?.textContent ?? null);
console.log('toast', clicked, toast);
await options.screenshot({ path: '/tmp/sync-toast.png' });
await b.disconnect();
