import puppeteer from 'puppeteer-core';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9392', defaultViewport: null });
const p = (await b.pages()).find(x => x.url().includes('article.html'));
if (!p) { console.log('page missing'); await b.disconnect(); process.exit(0); }
await p.mouse.move(405,22); await p.mouse.down(); await p.mouse.move(180,110,{steps:12}); await p.mouse.up();
await sleep(300); await p.screenshot({path:'/tmp/card-dragged2.png'});
console.log('done');
await b.disconnect();
