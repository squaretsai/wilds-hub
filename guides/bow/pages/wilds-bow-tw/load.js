const source = 'https://mhwildsbow.com/';
const frame = document.querySelector('iframe');
const notice = document.querySelector('#status');
async function loadText(url) {
  const r = await fetch(url, {credentials:'omit', referrerPolicy:'no-referrer', signal:AbortSignal.timeout(18000)});
  if (!r.ok) throw Error(String(r.status));
  return r.text();
}
// Match text nodes to translations without storing a copy of the English guide.
function key(s) {
  let h=2166136261;
  for(let i=0;i<s.length;i++) h=Math.imul(h^s.charCodeAt(i),16777619);
  return (h>>>0).toString(36);
}
async function openReader(){
  const [page,phrases,css,translator] = await Promise.all([
    source,'wilds-bow-tw/phrases.json','wilds-bow-tw/reader.css','wilds-bow-tw/translate.js'
  ].map(loadText));
  if(!page.includes('const VIEWS') || !page.includes('ascendance')) throw Error('Guide changed');
  const dictionary = JSON.stringify(JSON.parse(phrases)).replaceAll('<','\\u003c');
  const init = `<style>${css}</style><script>
    ${key.toString()}
    const translations=${dictionary};
    const TW=new Proxy(Object.create(null),{get:(_,s)=>translations[key(String(s))]});
  </script>`;
  const doc = page.replace(/<script[^>]*src=[^>]*><\/script>/gi,'')
    .replace(/(["'\x60(])(img|vid)\//g,'$1https://mhwildsbow.com/$2/')
    .replace('<script>',()=>init+'<script>')
    .replace('!term || (v.title','!term || [v.title,v.desc,v.group].some(x=>(TW[x]||"").toLowerCase().includes(term)) || (v.title')
    .replace(/\$\{q\.value\}/g,()=>'${q.value.replaceAll("&","&amp;").replaceAll("<","&lt;")}')
    .replace(/<\/body>|<\/html>/gi,'');
  const html=doc+'<script>'+translator+'\nparent.postMessage("bow-ready","*")</script></body></html>';
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
  const timer=setTimeout(fail,15000);
  window.addEventListener('message', event=>{
    if(event.source!==frame.contentWindow||event.data!=='bow-ready')return;
    clearTimeout(timer);
    notice.hidden=true;
    frame.hidden=false;
  });
  frame.src=url+(/^#[a-z0-9-]+$/.test(location.hash)?location.hash:'#ascendance');
}
function fail(){
  notice.innerHTML='<h2>暫時無法載入繁中版</h2><p>此頁需連線讀取原站。請稍後重試，或直接開啟 <a href="https://mhwildsbow.com/#ascendance">Tidus69 英文原站 ↗</a>。</p><button>重試</button>';
  notice.querySelector('button').onclick=()=>location.reload();
}
openReader().catch(fail);
