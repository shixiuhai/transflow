import http from 'node:http';
const SOCK='/root/.integrated-browser-mcp/sockets/2074d3b67548.sock';
const call=(route,body)=>new Promise((resolve,reject)=>{const data=JSON.stringify({tabId:'tab-main',...body});const req=http.request({socketPath:SOCK,path:route,method:'POST',headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(data)}},res=>{let o='';res.on('data',c=>o+=c);res.on('end',()=>{try{const d=JSON.parse(o);d.ok?resolve(d.data):reject(new Error(d.error));}catch(e){reject(e);}});});req.on('error',reject);req.end(data);});
const ev=(expression)=>call('/eval',{expression});
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));

const values = [
  '译流 TransFlow 的单一用途是：在用户主动操作时，把当前网页或选中的外文文本翻译成用户指定的语言，并提供双语对照、划词解释与生词复习。扩展不改变网页业务逻辑，不做广告、不收集浏览历史。',
  'storage 用于保存用户主动配置的翻译渠道密钥、语言偏好、术语表、翻译缓存、单词本与复习进度。这些数据默认只保存在本机；只有用户主动开启词库同步时，才上传词库 JSON。',
  'activeTab 用于在用户点击扩展图标或使用右键菜单时，取得当前标签页的临时访问权，以便对当前页面执行翻译或还原。',
  'scripting 用于在用户主动触发翻译时，向当前页面注入/执行翻译所需的页面脚本，以渲染双语段落和处理选区；不会在未触发时后台注入。',
  'contextMenus 用于提供右键菜单“翻译选中文本 / 翻译整页 / 还原整页”，让用户不打开弹窗也能完成翻译。',
  'alarms 用于按用户设置的间隔触发单词本自动同步；用户可关闭自动同步，关闭后不会周期执行。',
  '未请求 management 权限。扩展不读取或管理其他扩展。',
  'host_permissions 使用 <all_urls> 是因为用户可能在任何网页上触发翻译；只有用户主动划词、按快捷键或点击翻译时，才读取当前页面可见文本并发送到用户选择的翻译渠道。不会记录、上传或出售浏览历史。iframe 内划词同样只在用户操作时读取选区。',
];
const setTextarea = (i, value) => ev(`(() => {
  const el = [...document.querySelectorAll('textarea')][${i}];
  if (!el) return { error: 'missing textarea ${i}' };
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, ${JSON.stringify(value)});
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  return { ok: true, len: el.value.length };
})()`);
for (let i=0;i<values.length;i++) console.log('ta',i,await setTextarea(i, values[i]));
// privacy URL
const urlExpr = `(() => {
  const inputs=[...document.querySelectorAll('input')].filter(x=>x.type==='text'||x.type==='url');
  const el=inputs.find(x=>(x.getAttribute('aria-label')||'').includes('隐私')||(x.placeholder||'').includes('隐私')||(x.closest('div')?.innerText||'').includes('隐私权政策网址'));
  if(!el) return {error:'privacy url input missing', inputs:inputs.map(x=>({aria:x.getAttribute('aria-label'),ph:x.placeholder,parent:(x.closest('div')?.innerText||'').slice(0,80)}))};
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'https://shixiuhai.github.io/transflow/privacy.html');
  el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true}));
  return {ok:true,value:el.value};
})()`;
console.log('url',await ev(urlExpr));
// data usage: website content + 3 affirmations
const checks = ['网站内容','我不会出于已获批准的用途之外的用途向第三方出售或传输用户数据','我不会为实现与我的产品的单一用途无关的目的而使用或转移用户数据','我不会为确定信用度或实现贷款而使用或转移用户数据'];
console.log('checks',await ev(`(() => {
  const out=[];
  for (const label of ${JSON.stringify(checks)}) {
    const el=document.querySelector('input[type=checkbox][aria-label="'+CSS.escape(label)+'"]');
    if(!el){out.push({label,error:'missing'});continue;}
    if(!el.checked) el.click();
    out.push({label,checked:el.checked});
  }
  return out;
})()`));
await sleep(300);
console.log('save',await ev(`(async()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='保存草稿'); if(!b)return 'no save'; b.click(); await new Promise(r=>setTimeout(r,1800)); return {submitDisabled:[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='提请审核')?.disabled, text:document.body.innerText.slice(-500)};})()`));
