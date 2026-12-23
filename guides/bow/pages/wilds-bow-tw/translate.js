(()=>{
const bar=document.createElement('div');bar.id='twbar';bar.innerHTML='<button id="twlang">English</button> · <a target="_blank" rel="noopener">Tidus69 原站 ↗</a>';document.body.append(bar)
const btn=bar.firstChild,orig=new WeakMap();let on=true;
function tr(s){const x=s.trim();let y=TW[x]||x.replace(/^(\d) of 5 picked. .*/,'已選 $1／5，請選滿五項。').replace(/^No pages match.*/,'沒有符合的章節，請試試其他關鍵字。').replace(/^of ([.0-9]+)s used$/,'／$1 秒已使用').replace(/^([.0-9]+)s left over:.*/,'剩餘 $1 秒，不夠再打一套。').replace(/^(Attack|Affinity|Element) (EX|I+)$/,(_,a,b)=>TW[a]+' '+b).replace(/^Reinforcement (\d+)/,'復原強化 $1').replace(/^Max 2 of the same.*/,'同一項最多選兩次').replace(/^You can only have 2.*/,'同一項最多選兩次');return x?s.replace(x,()=>y):s}
function translate(n){
if(n.nodeType===3){
if(!n.parentElement||n.parentElement.closest('script,style,svg,#twbar,#twnote'))return;
let m=orig.get(n);if(!m||m.last!==n.data)m={src:n.data};m.last=on?tr(m.src):m.src;orig.set(n,m);if(n.data!==m.last)n.data=m.last;return}
if(n.nodeType!==1||n===bar||n.matches('script,style,#twnote,.twcap'))return;
for(let a of ['title','placeholder','aria-label','alt'])if(n.hasAttribute(a)){let k='data-tw-'+a;if(!n.hasAttribute(k))n.setAttribute(k,n.getAttribute(a));let s=n.getAttribute(k);n.setAttribute(a,on?tr(s):s)}
if(n.matches('button.shot img')&&TW[n.getAttribute('data-tw-alt')]){let b=n.closest('button'),c=b.nextElementSibling;if(!c?.classList.contains('twcap')){c=document.createElement('p');c.className='twcap';c.style.cssText='font-size:14px;line-height:1.85;padding:0 16px 14px;margin:0;color:inherit';b.after(c)}c.hidden=!on;c.textContent='配裝圖說　'+TW[n.getAttribute('data-tw-alt')]}
for(let c of n.childNodes)translate(c)}
function update(){const id=location.hash.slice(1).split('/')[0]||'home';bar.lastChild.href='https://mhwildsbow.com/'+location.hash;let v=VIEWS[id]||VIEWS.home;document.title=(on?TW[v.title]||v.title:v.title)+' · Tidus69 弓攻略';document.documentElement.lang=on?'zh-Hant':'en';
let title=document.querySelector('main h1');if(title&&!document.getElementById('twnote')&&on){let note=document.createElement('div');note.id='twnote';note.textContent=({ascendance:'測試版名稱暫譯　Fuse Arrow＝殘留觸發箭　／　Phoenix Shot＝剛鳳射　／　Thousand Dragons Flash＝龍之千矢・轉瞬。Boost Driver 保留英文。',combos:'CS＝蓄力射擊　PS＝剛射　PV＝剛連射　TD＝龍之千矢。數字代表蓄力階段，Dash 指蓄力步伐。',home:'Tidus69 弓攻略・非官方繁中讀本。以遊戲繁中名稱為主，未確認項目採暫譯。圖像及影片保留原文，需連線。右下角可切換英文。'})[id]||'Tidus69 弓攻略・非官方繁中讀本　｜　圖像及影片保留原文，右下角可切換英文。';title.after(note)}
}
btn.onclick=()=>{on=!on;btn.textContent=on?'English':'繁體中文';document.getElementById('twnote')?.remove();translate(document.body);update()}
translate(document.body);update();addEventListener('hashchange',update)
new MutationObserver(ms=>{for(let m of ms){if(m.type==='characterData')translate(m.target);else for(let n of m.addedNodes)translate(n)}}).observe(document.body,{childList:true,subtree:true,characterData:true})
})()
