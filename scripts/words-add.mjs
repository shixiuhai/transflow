import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9381', defaultViewport: null });
const p = (await b.pages()).find(x => x.url().includes('long.html'));
const cdp = await p.createCDPSession(); await cdp.send('DOM.enable');
async function clickAct(act, text) {
  const doc = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
  let target = null;
  function walk(n){ if(!n)return; const a=n.attributes||[]; if(n.nodeName==='BUTTON' && a.includes('data-word-act') && a.includes(act) && (!text || (n.children||[]).map(c=>c.nodeValue).join('')===text)) target=n; for(const c of n.children||[])walk(c); for(const s of n.shadowRoots||[])walk(s); }
  walk(doc.root);
  if (!target) return false;
  const m=await cdp.send('DOM.getBoxModel',{nodeId:target.nodeId}); const q=m.model.content;
  await p.mouse.click((q[0]+q[2]+q[4]+q[6])/4,(q[1]+q[3]+q[5]+q[7])/4); return true;
}
console.log('add click', await clickAct('add', '＋'));
await sleep(700);
const doc = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
let checked=0, rows=0, pager=false;
function walk(n){ if(!n)return; const a=n.attributes||[]; if(a.includes('word-row')) rows++; if(n.nodeName==='BUTTON'){ const t=(n.children||[]).map(c=>c.nodeValue).join(''); if(t==='✓') checked++; if(t==='下一页') pager=true; } for(const c of n.children||[])walk(c); for(const s of n.shadowRoots||[])walk(s); }
walk(doc.root);
console.log({ rows, checked, pager });
await p.screenshot({ path: '/tmp/words-add.png' });
await b.disconnect();
