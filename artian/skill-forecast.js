/* Skill RNG mirrors artian_rng.py; prediction is not yet verified in-game. */
'use strict';
window.SkillForecast=(()=>{
 const weapons=[['弓',11,[18,11]],['充能斧',9,[18,11]],['太刀',3,[11]],['銃槍',7,[5]]];
 const attrs=[['火',1],['水',2],['雷',4],['冰',3],['龍',5],['毒',6],['麻痺',7],['睡眠',8],['爆破',9],['無屬性',0]];
 const sets=['Doshaguma','Rathalos','暗器鱆之力','Gravios','Blangonga','兇爪龍之力','Fulgur Anjanath','Uth Duna','Rey Dau','獄焰鱆之叛逆','Jin Dahaad','黑蝕龍之力','Arkveld','Guardian Arkveld','泡狐龍之力','Zoh Shia','Lagiacrus','Seregios','巨戟龍的啟示錄','Soul of the Dark Knight','Omega Resonance'];
 const groups=['Neopteron Alert','Neopteron Camouflage','皮革製品的柔韌性','皮革製品的滑順質感','Scaling Prowess','堆疊鱗片的手藝','Fortifying Pelt','Alluring Pelt',"Lord’s Favor",'霸主的盛怒','護龍的脈動','護龍的守護','前輩的指引','霸主之魂'];
 const targets=[13], horizon=1000, limit=10000;
 function forecast(seed,counter,w,a,count=horizon){let r=ResetForecast.init(((seed+w*1000+a)^0xac9365)>>>0);for(let i=0;i<counter*10;i++)r=ResetForecast.step(r);const out=[];for(let n=1;n<=count;n++){r=ResetForecast.step(r);const ix=r[3]%294;out.push([Math.floor(ix/14),ix%14]);for(let i=0;i<9;i++)r=ResetForecast.step(r)}return out;}
 let key='',cache;
 function build(state){const seed=Number(state.baseSeed),counter=Number(state.skillCounter),k=`${seed}:${counter}`;if(k===key&&cache)return cache;const valid=state.baseSeed!=null&&state.skillCounter!=null&&Number.isInteger(seed)&&Number.isInteger(counter)&&counter>=0;
 const headers=['從現在第幾次','技能重製前','技能重製後','武器','屬性','系列技能','群組技能','目標','取得狀態'];
 const note='技能重製使用獨立共用技能計數器，不影響復原加成。每個計數位置只能取得一把武器，重複位置為替代選項。公式與實機尚待核對；英文為尚未確認的中文名稱。';
 const desc=`Seed ${seed}｜技能計數器 ${counter}｜公式待實測`;
 const all=[],nearest=[],individual=[];
 if(valid)for(const [name,w,ss] of weapons){const rows=[];for(const [attr,a] of attrs){if([0,6,8].includes(a)||(w===11&&a===7))continue;const seen=new Set();const result=forecast(seed,counter,w,a,limit);for(let i=0;i<result.length;i++){const [s,g]=result[i],target=ss.includes(s)&&targets.includes(g),id=`${s}:${g}`;const row=[i+1,counter+i,counter+i+1,name,attr,sets[s],groups[g],target?'指定目標':'其他技能','公式待實測'];if(i<horizon&&g!==9){
 const rare=g===13&&((w===11||w===9)?[11,18].includes(s):s===11);
 const single=(w===11?[11,18]:w===9?[11,18,14]:w===3?[11]:[5]).includes(s);
 if(rare||single){const label=rare?(s===18?'巨戟＋霸主之魂':'黑蝕＋霸主之魂'):(s===18?'單純巨戟':s===11?'單純黑蝕':s===14?'單純泡狐':'單純兇爪');rows.push([...row.slice(0,7),label,row[8]]);}
}if(target){if(!seen.has(id)){seen.add(id);nearest.push(row);if(i>=horizon)all.push(row);}if(i<horizon)all.push(row);}if(i>=horizon&&seen.size===ss.length*targets.length)break;} }individual.push({name,title:name,description:desc+'｜各屬性未來1000次',note:note+' 金色：巨戟＋霸主之魂；紫色：黑蝕＋霸主之魂。單純系列不限其他群組技能（排除霸主的盛怒）。',headers,rows});}
 function schedule(rows){const sorted=rows.slice().sort((a,b)=>a[0]-b[0]||a[3].localeCompare(b[3],'zh-TW')||a[4].localeCompare(b[4],'zh-TW'));const count=new Map();for(const r of sorted)count.set(r[0],(count.get(r[0])||0)+1);let last=0,interval=0;return sorted.map((r,i)=>{if(r[0]!==last){interval=r[0]-last;last=r[0];}return [i+1,r[0],interval,...r.slice(1),count.get(r[0])>1?`同位置 ${count.get(r[0])} 個候選`:'—'];});}
 const sh=['順序','從現在第幾次','與上個位置間隔',...headers.slice(1),'位置衝突'];
 const base={file:'本機預測（依技能計數器）',updated:null};
 cache={schedule:{...base,sheets:[{name:'各目標最近位置',description:desc+'｜每種武器／屬性／指定技能組合的首次命中（搜尋上限10000次）',note,headers:sh,rows:schedule(nearest)},{name:'全部候選',description:desc+'｜未來1000次所有命中，另補超過1000次的首次命中',note,headers:sh,rows:schedule(all)}]},individual:{...base,sheets:individual}};
 if(!valid)cache.individual.sheets=weapons.map(([name])=>({name,description:'缺少技能計數器或 Seed',note,headers,rows:[]}));key=k;return cache;}
 return {build,forecast};
})();
