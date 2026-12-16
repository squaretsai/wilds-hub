'use strict';
const $=s=>document.querySelector(s);
const chartNames={greatsword:'大劍',sword:'單手劍',dualblades:'雙劍',longsword:'太刀',hammer:'大錘',horn:'狩獵笛',lance:'長槍',gunlance:'銃槍',switchaxe:'斬擊斧',chargeblade:'充能斧',insectglaive:'操蟲棍',bow:'弓',heavybowgun:'重弩',lightbowgun:'輕弩'};
const forgeName = 'MHWilds_機械武器製作排程.xlsx';
const pages={forgePlan:['機械武器製作排程','用碎片打造，強化到 5/5 核對詞條。','普通生產'],buildPlan:['弓與太刀製作排程','查看普通生產、巨戟復原及技能重製。','製作排程'],inventory:['現有武器清冊','管理目前持有的機械武器與詞條。','持有清冊'],schedule:['巨戟復原強化共用排程','依共用計數器排序，重製與維持組合強化合併。','強化時間線'],resetForecast:['巨戟個別預測','依每把武器及屬性預測未來100次重置，任意搭配攻、會、屬、銳數量搜尋。','重製候選查詢'],skillSchedule:['巨戟技能共用排程','指定系列與霸主之魂依共用技能計數器排序；同位置候選只能選一把。','技能時間線'],skillForecast:['巨戟個別技能預測','依武器、屬性、系列技能及群組技能篩選未來1000次。','技能候選查詢'],ordinary:['普通機械預測','依武器種類分開預測，從各自計數器起算。','製作預測']};
let data=null,page='inventory',sheetIndex=1,sort=null,offset=0,filters={},pageSize=50,dirHandle=null;
// GitHub Pages version: read selected local files; no server or personal snapshot.
const offline=true;
const missingPlan={updated:null,sheets:[{name:'製作排程',description:'請選取排程 Excel。',headers:[],rows:[]}]};
function showWorkspace(visible){for(const selector of ['#metrics','.counter-panel','.panel','#sources','#refresh'])$(selector).hidden=!visible;$('#import-welcome').hidden=visible;document.querySelectorAll('#nav button').forEach(button=>button.disabled=!visible||(button.dataset.page!=='buildPlan'&&!data.books.schedule));}
function el(tag,text,cls){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;if(cls)x.className=cls;return x}
function time(s){return s?new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(new Date(s)):'未取得'}
function metric(label,value,detail){const x=el('div',undefined,'metric');x.append(el('small',label),el('strong',value??'—'),el('em',detail));return x}
function renderMetrics(){const s=data.state,c=s.createCounts||{},o=s.origins||{};$('#metrics').replaceChildren(metric('巨戟復原',s.gogmaCounter,'共用：重製／維持組合'),metric('巨戟技能',s.skillCounter,'獨立於復原'),metric('充能斧',o['充能斧']??c.chargeblade,'普通生產計數器'),metric('弓',o['弓']??c.bow,'普通生產計數器'),metric('太刀',o['太刀']??c.longsword,'普通生產計數器'));$('#allCounters').replaceChildren(...Object.entries(chartNames).map(([k,n])=>{const x=el('div',undefined,'counter-cell');x.append(el('span',n),el('b',o[n]??c[k]??'—'));return x}));$('#snapshot').textContent=`Seed ${s.baseSeed??'—'}　角色欄位 ${s.slot??'—'}　存檔快照 ${time(s.snapshotTime)}｜此為 Excel／快照中的計數，不是遊戲即時記憶體。`;$('#updated').textContent=time(data.latest);$('#sources').replaceChildren(el('div','來源檔案（台灣時間）'),...Object.values(data.books).map(b=>el('div',`${b.file}　${time(b.updated)}`)),el('div',`本次讀取：${time(data.readAt)}　｜　重新讀取會直接重新載入 Excel`));}
function book(){
  if (page === 'forgePlan') return data.books.forgePlan ?? {updated:null,sheets:[{name:'機械武器製作排程',description:'請把第 5 份 Excel 放入同一個資料夾，再重新匯入。',headers:[],rows:[]}]};
  if(page==='buildPlan')return data.books.buildPlan??missingPlan;const source=data.books.schedule;const skillSheets=source.sheets.filter(s=>s.name==='技能共用排程'||s.name==='技能全部候選');if(page==='skillSchedule')return skillSheets.length?{...source,sheets:skillSheets}:SkillForecast.build(data.state).schedule;if(page==='schedule')return {...source,sheets:source.sheets.filter(s=>!skillSheets.includes(s))};return page==='skillForecast'?SkillForecast.build(data.state).individual:page==='resetForecast'?ResetForecast.build(data.state):data.books[page]}
function sheet(){return book().sheets[sheetIndex]}
function index(s,names){return s.headers.findIndex(h=>names.includes(h))}
function selectField(id,label,opts){const f=el('div',undefined,'field'),l=el('label',label),s=el('select');l.htmlFor=id;s.id=id;s.append(new Option('全部',''),...opts.map(v=>new Option(v,v)));s.value=filters[id]||'';s.addEventListener('change',()=>{filters[id]=s.value;offset=0;renderRows()});f.append(l,s);return f}
function renderFilters(){const s=sheet();const f=$('#filters');f.replaceChildren();const search=el('div',undefined,'field search'),l=el('label','搜尋（武器、詞條、技能）'),q=el('input');q.type='search';q.id='query';l.htmlFor=q.id;q.placeholder='輸入關鍵字，例如 黑蝕龍';q.value=filters.query||'';q.addEventListener('input',()=>{filters.query=q.value;offset=0;renderRows()});search.append(l,q);f.append(search);
 for(const [id,label,names] of [['weapon','武器種類',['種類','武器種類','武器']],['attribute','屬性',['屬性']],['focus','激化',['激化']],['operation','操作方式',['操作方式']],['target','目標',['目標']],['status','取得狀態',['取得狀態']],['series','系列技能',['系列技能']],['group','群組技能',['群組技能']]]){const i=index(s,names);if(i>=0){const opts=[...new Set(s.rows.map(r=>r[i]).filter(v=>v!=null&&v!==''&&v!=='合計').map(String))];if(opts.length)f.append(selectField(id,label,opts))}}
 if(s.headers.some(h=>/^(復原|詞條|第)\d(格)?$/.test(h))){f.append(selectField('combo','詞條組合',['4攻1會','4攻1屬','4攻1銳','3攻1銳1會','4攻1裝','3攻2裝','4屬','3屬']));if(page!=='ordinary')f.append(selectField('minEX','最低EX數',['1','2','3','4','5']));}
 if(page==='resetForecast'){for(const [id,label,max] of [['attackCount','攻擊數',5],['affinityCount','會心數',5],['elementCount','屬性數',4],['sharpCount','銳利度數',2]])f.append(selectField(id,label,Array.from({length:max+1},(_,i)=>String(i))));}
}
function bonuses(s,r){return s.headers.map((h,i)=>/^(復原|詞條|第)\d(格)?$/.test(h)?String(r[i]??''):'').filter(Boolean)}
const fam=v=>v.startsWith('攻')?'攻':v.startsWith('屬')?'屬':v.startsWith('會')?'會':v.startsWith('裝')?'裝':v.startsWith('銳')||v.startsWith('斬')?'銳':'';
function matches(s,r){if(filters.query){const q=filters.query.toLowerCase().trim().split(/\s+/);const hay=r.map(v=>String(v??'')).join(' ').toLowerCase();if(!q.every(x=>hay.includes(x)))return false;}
 for(const [id,names] of [['weapon',['種類','武器種類','武器']],['attribute',['屬性']],['focus',['激化']],['operation',['操作方式']],['target',['目標']],['status',['取得狀態']],['series',['系列技能']],['group',['群組技能']]]){const i=index(s,names);if(filters[id]&&i>=0&&String(r[i])!==filters[id])return false;}
 const b=bonuses(s,r);if(filters.minEX&&b.filter(x=>x.endsWith('EX')).length<Number(filters.minEX))return false;
 for(const [id,key] of [['attackCount','攻'],['affinityCount','會'],['elementCount','屬'],['sharpCount','銳']])if(filters[id]!==undefined&&filters[id]!==''&&b.filter(v=>fam(v)===key).length!==Number(filters[id]))return false;
 if(filters.combo){const counts={};b.forEach(v=>{const f=fam(v);counts[f]=(counts[f]||0)+1});const goal=[...filters.combo.matchAll(/(\d)([攻會屬銳裝])/g)];if(!goal.every(m=>counts[m[2]]===Number(m[1]))){if(!b.some(v=>v==='待核對')||!String(r[index(s,['目標'])]??'').startsWith(filters.combo))return false;}}
 return true;}
function displayCell(s,h,v){const td=el('td');if(v===null||v===undefined||v===''){td.textContent='—';return td}if(typeof v==='number'){td.className='num';td.textContent=v;return td}
 const text=String(v);if(/^(復原|詞條|第)\d(格)?$/.test(h)&&text!=='待核對'){const kind={攻:'attack',屬:'element',會:'affinity',銳:'sharp',裝:'sharp'}[fam(text)]||'';td.append(el('span',text,'pill '+(text.endsWith('EX')?'ex':kind)))}else if(h==='操作方式'){td.append(el('span',text,'pill '+(text.includes('維持')?'keep':'reset-mode')))}else if(h==='目標'){td.append(el('span',text,'pill target'))}else td.textContent=text;return td;}
function renderRows(){const s=sheet(),thead=$('#table thead'),tbody=$('#table tbody');const headers=el('tr');s.headers.forEach((h,i)=>{const th=el('th'),button=el('button',h+(sort?.i===i?(sort.dir===1?' ▲':' ▼'):''));button.addEventListener('click',()=>{sort={i,dir:sort?.i===i?-sort.dir:1};offset=0;renderRows()});th.append(button);headers.append(th)});thead.replaceChildren(headers);let rows=s.rows.filter(r=>matches(s,r));if(page==='skillForecast'&&!sort){const i=index(s,['從現在第幾次']);if(i>=0)rows.sort((a,b)=>a[i]-b[i]);}if(sort){const {i,dir}=sort;rows=rows.slice().sort((a,b)=>{const x=a[i],y=b[i];return (typeof x==='number'&&typeof y==='number'?x-y:String(x??'').localeCompare(String(y??''),'zh-Hant',{numeric:true}))*dir})}offset=Math.min(offset,Math.max(0,Math.floor((rows.length-1)/pageSize)*pageSize));const show=rows.slice(offset,offset+pageSize);tbody.replaceChildren(...show.map(r=>{const tr=el('tr');if(page==='skillForecast'){const t=r[index(s,['目標'])];if(t==='黑蝕＋霸主之魂')tr.classList.add('row-rare-gore');else if(t==='巨戟＋霸主之魂')tr.classList.add('row-rare-gogma');}const op=index(s,['操作方式']);if(op>=0&&String(r[op]).includes('維持'))tr.classList.add('row-keep');s.headers.forEach((h,i)=>tr.append(displayCell(s,h,r[i])));return tr}));$('#resultCount').textContent=`符合 ${rows.length.toLocaleString()} 筆／共 ${s.rows.length.toLocaleString()} 筆`;$('#empty').hidden=rows.length!==0;
 const p=$('#pagination');const left=el('span',rows.length?`顯示 ${offset+1}–${offset+show.length} 筆`:'顯示 0 筆');const right=el('div');const size=el('select');size.setAttribute('aria-label','每頁筆數');size.style.width='auto';[25,50,100,500].forEach(n=>size.append(new Option(`${n} 筆/頁`,n)));size.value=pageSize;size.addEventListener('change',()=>{pageSize=Number(size.value);offset=0;renderRows()});const prev=el('button','上一頁'),next=el('button','下一頁');prev.disabled=offset===0;next.disabled=offset+pageSize>=rows.length;prev.addEventListener('click',()=>{offset-=pageSize;renderRows()});next.addEventListener('click',()=>{offset+=pageSize;renderRows()});right.append(size,prev,next);p.replaceChildren(left,right);
}
function renderPage(){$('#choosePlan').hidden=page!=='buildPlan';const info=pages[page],b=book();if(sheetIndex>=b.sheets.length)sheetIndex=0;const s=sheet();$('#title').textContent=info[0];$('#intro').textContent=info[1];$('#kicker').textContent=info[2];$('#sheetTitle').textContent=s.name;$('#description').textContent=s.description??'';$('#sourceUpdated').textContent=page.startsWith('skill')?`計算基準：技能 ${data.state.skillCounter}｜本機預測`:page==='resetForecast'?`計算基準：復原 ${data.state.gogmaCounter}｜本機預測`:`檔案更新：${time(b.updated)}`;$('#note').textContent=s.note??'';$('#tabs').replaceChildren(...b.sheets.map((sh,i)=>{const x=el('button',sh.name,i===sheetIndex?'active':'');x.setAttribute('aria-pressed',String(i===sheetIndex));x.addEventListener('click',()=>{sheetIndex=i;filters={};sort=null;offset=0;renderPage()});return x}));document.querySelectorAll('#nav button').forEach(x=>x.classList.toggle('active',x.dataset.page===page));renderFilters();renderRows();}
function applyData(body){data=body;showWorkspace(true);$('#error').hidden=true;renderMetrics();renderPage();if(offline)$('#sources').append(el('div',dirHandle?'已連接資料夾；按重新讀取即可重新載入檔案。':'資料僅在瀏覽器內處理。Excel 更新後請重新選取資料夾；重新整理頁面後需再次匯入。'))}
async function fromFiles(files) {
  const refresh = $('#refresh');
  refresh.disabled = true;
  refresh.textContent = '讀取中…';
  try {
    const next = await LocalXlsx.loadFiles(files, data);
    const forgeFile = Array.from(files).find(file => file.name === forgeName);
    if (forgeFile) {
      const plan = await LocalXlsx.readBook(forgeFile);
      for (const sheet of plan.sheets) sheet.rows = sheet.rows.filter(row => Number.isInteger(row[1]));
      next.books.forgePlan = plan;
      next.latest = [next.latest, plan.updated].filter(Boolean).sort().at(-1);
    } else if (data?.books.forgePlan) {
      next.books.forgePlan = data.books.forgePlan;
    }
    if (forgeFile || Array.from(files).some(file => file.name === LocalXlsx.planName)) {
      page = forgeFile ? 'forgePlan' : 'buildPlan';
      sheetIndex = 0;
      filters = {};
      sort = null;
      offset = 0;
    }
    applyData(next);
  } catch (error) {
    $('#error').hidden = false;
    $('#error').textContent = error.message;
  } finally {
    refresh.disabled = false;
    refresh.textContent = '↻ 重新讀取';
  }
}

async function chooseDir() {
  try {
    if (window.showDirectoryPicker) {
      dirHandle = await window.showDirectoryPicker({mode:'read'});
      await load();
      return;
    }
  } catch (error) {
    if (error.name === 'AbortError') return;
    dirHandle = null;
  }
  $('#files').value = '';
  $('#files').click();
}

async function load() {
  if (!dirHandle) {
    $('#select-workbooks').click();
    return;
  }
  try {
    let workbookDir = dirHandle;
    try {
      const outputs = await dirHandle.getDirectoryHandle('outputs');
      workbookDir = await outputs.getDirectoryHandle('rng-20261204');
    } catch (error) {
      if (error.name !== 'NotFoundError' && error.name !== 'TypeMismatchError') throw error;
    }
    const needed = Object.values(LocalXlsx.names);
    const files = [];
    for (const name of [...needed, forgeName, 'data.json', 'weapon_inventory.json']) {
      try {
        files.push(await (await workbookDir.getFileHandle(name)).getFile());
      } catch (error) {
        if (error.name !== 'NotFoundError') throw error;
        if (needed.includes(name)) throw Error('資料夾中缺少 '+name);
      }
    }
    for (const folder of new Set([dirHandle, workbookDir])) {
      try {
        files.push(await (await folder.getFileHandle(LocalXlsx.planName)).getFile());
        break;
      } catch (error) {
        if (error.name !== 'NotFoundError') throw error;
      }
    }
    await fromFiles(files);
  } catch (error) {
    $('#error').hidden = false;
    $('#error').textContent = error.message;
  }
}

const forgeButton = el('button', pages.forgePlan[0]);
forgeButton.dataset.page = 'forgePlan';
const forgeIcon = el('img', undefined, 'nav-icon');
forgeIcon.src = 'icons/mechanical.svg';
forgeIcon.alt = '';
forgeButton.prepend(forgeIcon);
$('#nav').prepend(forgeButton);
for (const key of ['forgePlan', 'schedule', 'skillSchedule']) {
  const button = $('#nav [data-page="' + key + '"]');
  button.style.borderInlineStart = '3px solid #eeb84c';
  button.querySelector('.nav-icon').style.filter = 'drop-shadow(0 0 4px #eeb84c)';
  const mark = el('span', '★');
  mark.style.color = '#ffd575';
  mark.setAttribute('aria-hidden', 'true');
  button.append(mark);
}
const importIntro = $('#import-welcome p:not(.eyebrow)');
importIntro.textContent = '一次選取下列五份 Excel，或選取放有五份檔案的資料夾。';
$('#import-welcome ul').append(el('li', forgeName));

$('#nav').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!data)return;page=b.dataset.page;sheetIndex=page==='inventory'?1:0;filters={};sort=null;offset=0;renderPage()});$('#clear').addEventListener('click',()=>{filters={};offset=0;renderFilters();renderRows()});$('#refresh').addEventListener('click',load);$('#choose').addEventListener('click',chooseDir);$('#files').addEventListener('change',()=>fromFiles($('#files').files));$('#choose').hidden=false;showWorkspace(false);$('#choosePlan').hidden=false;$('#start-import').addEventListener('click',chooseDir);
$('#select-workbooks').addEventListener('click',()=>{$('#workbooks').value='';$('#workbooks').click()});
$('#workbooks').addEventListener('change',()=>{if($('#workbooks').files.length){dirHandle=null;fromFiles($('#workbooks').files)}});

async function loadPlan(file) {
  try {
    if (file.name !== LocalXlsx.planName) throw Error('請選取 '+LocalXlsx.planName);
    const buildPlan = await LocalXlsx.readBook(file);
    if (!buildPlan.sheets.some(sheet => sheet.name === '普通生產' && sheet.headers.includes('生產前'))) {
      throw Error('找不到普通生產排程');
    }
    page = 'buildPlan';
    sheetIndex = 0;
    filters = {};
    sort = null;
    offset = 0;
    applyData({
      state: data?.state ?? {},
      books: {...data?.books, buildPlan},
      latest: [data?.latest, buildPlan.updated].filter(Boolean).sort().at(-1),
      readAt: new Date().toISOString(),
    });
  } catch (error) {
    $('#error').hidden = false;
    $('#error').textContent = error.message;
  }
}

$('#choosePlan').addEventListener('click', () => {
  $('#planFile').value = '';
  $('#planFile').click();
});
$('#planFile').addEventListener('change', () => {
  const [file] = $('#planFile').files;
  if (file) loadPlan(file);
});
