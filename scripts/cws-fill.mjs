import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const SOCK = '/root/.integrated-browser-mcp/sockets/2074d3b67548.sock';
const TAB = 'tab-main';
const call = (route, body) => new Promise((resolve, reject) => {
  const data = JSON.stringify({ tabId: TAB, ...body });
  const req = http.request({ socketPath: SOCK, path: route, method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } }, (res) => {
    let out = ''; res.on('data', (c) => out += c); res.on('end', () => { try { const d = JSON.parse(out); d.ok ? resolve(d.data) : reject(new Error(d.error)); } catch (e) { reject(e); } });
  });
  req.on('error', reject); req.end(data);
});
const ev = (expression) => call('/eval', { expression });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const description = `译流 TransFlow 是一款快速、开源的双语网页翻译扩展，帮你把外语网页变成可对照阅读的双语页面。

主要功能：
• 整页双语：保留原文，在每段下方显示译文。支持轻卡片、遮罩、仅译文等样式，翻译失败的段落不影响其他内容。
• 划词翻译：选中文本按 t 出现气泡；气泡可拖动、可朗读、可复制，长原文可展开。
• 拆词与单词本：气泡里的「拆词」按 20 个/页列出句子中的单词，可逐个朗读、加入单词本；单词本支持复习、搜索、标签和 JSON/CSV 导入导出。
• 输入框翻译：双击空格或 Alt+D 原地翻译，Ctrl/Cmd+Z 撤销。
• 术语表：保护产品名、技术术语，避免被错误改写。
• 多渠道：火山引擎（每月前 200 万字符免费）、百度翻译、OpenAI 兼容接口；失败自动降级，支持本地缓存与用量统计。
• 跨 iframe 划词：邮件正文、预览页等 iframe 内也能划词；整页快捷键在 iframe 内会转发到主页面。
• 首次配置向导、深浅色页面自适应、可拖动气泡。

隐私：
• 无需注册账号，不含遥测和广告。
• 翻译文本只发送到你选择的翻译渠道；API 密钥与翻译缓存只保存在本机。
• 可选的词库同步仅存储词库 JSON 到作者自建服务 transflow.yizhiweb.top，使用随机 UUID 作为凭证；不收集浏览记录，可随时删除云端数据。

开源：MIT 许可，源码、问题反馈与更新见 GitHub。`;

const setValueExpr = (selector, value) => `(() => {
  const el = document.querySelector(${JSON.stringify(selector)});
  if (!el) return { error: 'missing ${selector}' };
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${JSON.stringify(value)});
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  return { ok: true, value: el.value.length };
})()`;

const b64 = (file) => fs.readFileSync(file).toString('base64');
const uploadExpr = (index, files) => `(async () => {
  const input = [...document.querySelectorAll('input[type=file]')][${index}];
  if (!input) return { error: 'missing input ${index}' };
  const dt = new DataTransfer();
  ${files.map((f) => `{
    const bin = atob(${JSON.stringify(b64(f))});
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    dt.items.add(new File([arr], ${JSON.stringify(path.basename(f))}, { type: 'image/png' }));
  }`).join('\n')}
  input.files = dt.files;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  return { count: input.files.length, names: [...input.files].map((f) => f.name) };
})()`;

const clickText = (text, role = 'option') => ev(`(async () => {
  const nodes = [...document.querySelectorAll('[role="${role}"]')];
  const el = nodes.find((x) => x.innerText.trim() === ${JSON.stringify(text)} || x.textContent.trim() === ${JSON.stringify(text)});
  if (!el) return { error: 'missing ${text}', options: nodes.map((x) => x.innerText.trim()).slice(0, 30) };
  el.click();
  await new Promise((r) => setTimeout(r, 250));
  return { ok: true };
})()`);

console.log('description', await ev(setValueExpr('textarea', description)));
// choose category
console.log('category open', await ev(`(async()=>{const c=document.querySelectorAll('[role=combobox]')[0];c.click();await new Promise(r=>setTimeout(r,250));return {options:[...document.querySelectorAll('[role=option]')].map(x=>x.innerText.trim()).filter(Boolean).slice(0,12)};})()`));
console.log('category', await clickText('工具'));
// language combobox is now the second combobox with 语言; find by label text
console.log('language open', await ev(`(async()=>{const all=[...document.querySelectorAll('[role=combobox]')];const c=all.find(x=>x.innerText.includes('语言')||x.getAttribute('aria-label')?.includes('语言')); if(!c) return {error:'no language combo',count:all.length}; c.click(); await new Promise(r=>setTimeout(r,250)); return {options:[...document.querySelectorAll('[role=option]')].map(x=>x.innerText.trim()).filter(Boolean).slice(-8)};})()`));
console.log('language', await clickText('中文（中国）'));
await ev(setValueExpr('input[placeholder="首页网址"]', 'https://github.com/shixiuhai/transflow'));
await ev(setValueExpr('input[placeholder="支持信息页面网址"]', 'https://github.com/shixiuhai/transflow/issues'));
await sleep(300);
console.log('save', await ev(`(async()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='保存草稿'); if(!b)return {error:'no save'}; b.click(); await new Promise(r=>setTimeout(r,1200)); return {ok:true};})()`));
console.log('icon', await ev(uploadExpr(0, ['public/icon/128.png'])));
console.log('screens', await ev(uploadExpr(1, [
  'docs/store/01-bilingual.png','docs/store/02-words.png','docs/store/03-settings.png','docs/store/04-review.png','docs/store/05-vocab.png',
])));
await sleep(2000);
console.log('save2', await ev(`(async()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='保存草稿'); if(!b)return {error:'no save'}; b.click(); await new Promise(r=>setTimeout(r,1500)); return {ok:true, text:document.body.innerText.slice(0,300)};})()`));
console.log('state', await ev(`JSON.stringify({url:location.href,text:document.body.innerText.slice(0,600)})`));
