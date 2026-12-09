import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.connect({browserURL:'http://127.0.0.1:9434',defaultViewport:null,protocolTimeout:120000});
const ext='hpdlgjmoidbdidccpkhjpbgkepgonlja';
fs.mkdirSync('/tmp/audit',{recursive:true});
const pop=await b.newPage();await pop.goto(`chrome-extension://${ext}/popup.html`,{waitUntil:'domcontentloaded'});
await pop.evaluate(async()=>{await chrome.storage.local.set({'tf:uiLang':'en','tf:wizardDone':true});const r=await chrome.runtime.sendMessage({type:'get-settings'});await chrome.runtime.sendMessage({type:'save-settings',patch:{provider:{active:'mock',fallback:[],configs:{}},language:{...r.data.language,source:'auto',target:'zh'},selection:{...r.data.selection,target:'zh',bubbleStyle:'paper'}}});});
// options
const opt=await b.newPage();
async function shotOpt(lang,w,h,path){await opt.setViewport({width:w,height:h});await opt.evaluate(async lang=>{await chrome.storage.local.set({'tf:uiLang':lang});},lang);await opt.reload({waitUntil:'domcontentloaded'});await sleep(600);await opt.screenshot({path});}
await opt.goto(`chrome-extension://${ext}/options.html`,{waitUntil:'domcontentloaded'});await opt.evaluate(async()=>{await chrome.storage.local.set({'tf:uiLang':'en','tf:wizardDone':false});});await opt.reload({waitUntil:'domcontentloaded'});await sleep(700);
await opt.screenshot({path:'/tmp/audit/en-wizard-1-485.png'});
for(let step=2;step<=3;step++){await opt.evaluate(()=>{const b=[...document.querySelectorAll('.wizard-actions .btn.primary')].pop();b?.click();});await sleep(300);await opt.screenshot({path:`/tmp/audit/en-wizard-${step}-485.png`});}
await opt.evaluate(async()=>chrome.storage.local.set({'tf:wizardDone':true}));await opt.reload({waitUntil:'domcontentloaded'});await sleep(500);
for(const label of ['Providers','Reading & selection','Wordbook','Usage','About']){await opt.evaluate(label=>{const b=[...document.querySelectorAll('.sectionnav button')].find(x=>x.textContent.trim()===label);b?.click();},label);await sleep(180);await opt.screenshot({path:`/tmp/audit/en-${label.replace(/[^a-z]/gi,'').toLowerCase()}-485.png`});}
await opt.setViewport({width:1280,height:900});await opt.reload({waitUntil:'domcontentloaded'});await sleep(400);await opt.screenshot({path:'/tmp/audit/en-providers-1280.png'});
await shotOpt('zh',485,900,'/tmp/audit/zh-providers-485.png');
await opt.close();
// popup
const pp=await b.newPage();await pp.setViewport({width:380,height:620});await pp.goto(`chrome-extension://${ext}/popup.html`,{waitUntil:'domcontentloaded'});await sleep(300);await pp.screenshot({path:'/tmp/audit/popup-empty.png'});
await pp.evaluate(()=>{const t=document.querySelector('textarea');if(t){const set=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set;set.call(t,'A good translation preserves meaning.');t.dispatchEvent(new Event('input',{bubbles:true}));}});await sleep(100);await pp.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Translate'));b?.click();});await sleep(700);await pp.screenshot({path:'/tmp/audit/popup-result.png'});
await pp.close();
// add vocab
const add=await b.newPage();await add.goto(`chrome-extension://${ext}/popup.html`,{waitUntil:'domcontentloaded'});
for(const [term,translation,context] of [['serendipity','意外发现美好事物的能力','It was pure serendipity.'],['resilient','有韧性的','Children are resilient.']]) await add.evaluate(p=>chrome.runtime.sendMessage({type:'vocab-add',payload:p}),{term,translation,context,sourceLang:'en',targetLang:'zh'});await add.close();
for(const [url,path] of [['vocab.html','vocab-items'],['review.html','review-items']]){const p=await b.newPage();await p.setViewport({width:1280,height:800});await p.goto(`chrome-extension://${ext}/${url}`,{waitUntil:'domcontentloaded'});await p.evaluate(()=>chrome.storage.local.set({'tf:uiLang':'en'}));await p.reload({waitUntil:'domcontentloaded'});await sleep(500);await p.screenshot({path:`/tmp/audit/${path}.png`});if(url==='review.html'){await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Start review')||x.textContent.includes('Review all'));b?.click();});await sleep(500);await p.screenshot({path:'/tmp/audit/review-card.png'});}await p.close();}
await b.disconnect();console.log('done',ext);
