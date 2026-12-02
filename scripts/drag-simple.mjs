import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9390', defaultViewport: null });
const p = (await b.pages()).find(x => x.url().includes('long.html'));
await p.mouse.move(335,145); await p.mouse.down(); await p.mouse.move(120,80,{steps:12}); await p.mouse.up();
await sleep(300); await p.screenshot({path:'/tmp/card-dragged.png'});
await p.mouse.click(110,287); await sleep(1200); await p.screenshot({path:'/tmp/card-words-bottom.png'});
console.log('done');
await b.disconnect();
