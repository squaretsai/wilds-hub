/* Reset-only forecast from locally cross-checked GARP RNG. No save or workbook writes. */
'use strict';
window.ResetForecast=(()=>{
 const weapons=[['充能斧',9],['弓',11],['太刀',3]];
 const attrs=[['火',1],['水',2],['雷',4],['冰',3],['龍',5],['毒',6],['麻痺',7],['睡眠',8],['爆破',9],['無屬性',0]];
 const names={A2:'攻Ⅱ',A3:'攻Ⅲ',AX:'攻EX',C2:'會Ⅱ',C3:'會Ⅲ',CX:'會EX',E2:'屬Ⅱ',EX:'屬EX',S:'銳',SX:'銳EX'};
 function init(seed){let x=0x159a55e5,y=0x1f123bb5,z=0x05491333,w=0x05491333;for(let i=0;i<100;i++){let m=((0x65ac9365>>>(seed&3))^seed)>>>0;seed=((m<<4)^(m<<3)^(m>>>3)^(m>>>4)^m)>>>0;let t=(seed^(seed<<15))>>>0;w=(z^(z>>>21)^t^(t>>>4))>>>0;if(i<99)[x,y,z]=[y,z,w]}return [x,y,z,w]}
 function step(r){const [x,y,z,w]=r,t=(x^(x<<15))>>>0;return [y,z,w,(w^(w>>>21)^t^(t>>>4))>>>0]}
 function forecast(seed,counter,w,a,count=100){let r=init(((seed+w*1000+a)^0xac9365)>>>0);for(let i=0;i<counter*10;i++)r=step(r);const full=['A2','A3','AX','C2','C3','CX','E2','EX','S','SX'].filter(x=>!(a===0&&x[0]==='E')&&!(w===11&&x[0]==='S'));const results=[];for(let n=1;n<=count;n++){const values=[];for(let j=0;j<5;j++){const pool=full.filter(x=>!(x[0]==='S'&&values.filter(y=>y[0]==='S').length>=2));const weights=pool.map(x=>Math.max(0,100-values.filter(y=>y===x).length*(x.endsWith('X')?80:50)));r=step(r);let roll=r[3]%weights.reduce((x,y)=>x+y,0);for(let i=0;i<pool.length;i++){if(roll<weights[i]){values.push(pool[i]);break}roll-=weights[i]}}for(let i=0;i<5;i++)r=step(r);results.push(values)}return results}
 let cacheKey='',cache=null;
 function build(state){const seed=Number(state.baseSeed),counter=Number(state.gogmaCounter);if(!Number.isInteger(seed)||!Number.isInteger(counter)||counter<0)return null;const key=`${seed}:${counter}`;if(key===cacheKey&&cache)return cache;const headers=['從現在第幾次','重製前','重製後','武器','屬性','詞條1','詞條2','詞條3','詞條4','詞條5','攻擊數','會心數','屬性數','銳利度數','EX數','驗證狀態'];const sheets=weapons.map(([name,w])=>({name,title:name+'｜各屬性巨戟重製',description:`Seed ${seed}｜共用復原計數器 ${counter}｜每種屬性未來100次`,note:'僅重置復原加成；不是維持組合強化。五元素已與既有網站樣本部分交叉核對，太刀與異常／無屬性分支待實機驗證。所有武器共用同一計數器；每個位置只能用一把武器取得結果。',headers,rows:attrs.flatMap(([attr,a])=>forecast(seed,counter,w,a).map((v,i)=>[i+1,counter+i,counter+i+1,name,attr,...v.map(x=>names[x]),...['A','C','E','S'].map(f=>v.filter(x=>x[0]===f).length),v.filter(x=>x.endsWith('X')).length,w===3||a===0||a>=6?'公式待驗證':'部分交叉核對']))}));cacheKey=key;cache={file:'本機即時計算（依目前資料快照）',updated:null,sheets};return cache;}
 return {build,forecast,init,step};
})();
