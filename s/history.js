'use strict';
// Android Entry fields: finished at (ms), level, status, elapsed ms, hints, code, errors, SE, steps, source.
const HistoryIO=(()=>{
 const number=(x,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
 function normal(g){
   const {date,l,t,e,h,c}=g;
   if(!number(date,1,8640000000000000)||!number(l,0,7)||!number(t)||!number(e)||!number(h)||typeof c!=='string'||!/^([1-8]-[A-Z0-9]{12,60})?$/i.test(c))throw Error('Bad entry');
   return {date,l,t,e,h,c:c.toUpperCase(),se:number(g.se,-1)?g.se:-1,den:number(g.den,-1)?g.den:-1,own:!!g.own,mark:g.mark==='c'?'c':g.own?'k':'',lost:g.lost===true}
 }
 function android(line){
   let [date,l,status,t,h,c='',e='',se='',den='',mark='']=line.split(';');
   if(!['W','L'].includes(status))throw Error('Bad status');
   return normal({date:+date,l:+l,t:+t,h:+h,c:c.split('~')[0],e:+e,se:se?+se:-1,den:den?+den:-1,mark,own:['k','c'].includes(mark),lost:status==='L'})
 }
 const id=g=>[g.date,g.c.slice(2),g.l,g.t,g.e,g.h,+g.lost].join('/');
 function merge(base,incoming){
   let map=new Map();
   for(let item of [...base,...incoming]){
     let g=normal(item),k=id(g),old=map.get(k);
     if(!old)map.set(k,g);
     else if(old.se<0&&g.se>=0){old.se=g.se;old.den=g.den}
   }
   return [...map.values()].sort((a,b)=>b.date-a.date)
 }
 async function parse(text){
   if(text.startsWith('SUDOKU-COPY 2')){
     let lines=text.trim().split(/\r?\n/);
     if(lines.length!==3||!/^[0-9a-f]{64}$/.test(lines[2]))throw Error();
     let packed=Uint8Array.from(atob(lines[1]),v=>v.charCodeAt(0));
     let reader=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(),parts=[],size=0;
     for(;;){let {value,done}=await reader.read();if(done)break;if((size+=value.length)>16000000){await reader.cancel();throw Error()}parts.push(value)}
     let raw=await new Blob(parts).text();
     if(!raw.startsWith('SUDOKU-COPY 1\n'))throw Error();
     // Treat data as untrusted local scores. Never restore Android preferences into a website.
     let games=[],stars=[];
     for(let line of raw.split('\n')){
       let [type,key,v]=line.split('\t');if(type!=='S'||!v)continue;
       let rows=v.replace(/\\(.)/g,(_,c)=>c==='n'?'\n':c==='t'?'\t':c).split('\n').filter(Boolean);
       if(key==='history'||/^rec(ne|nh|cl)?_\d$/.test(key))games.push(...rows.map(android));
       if(key==='favs')for(let r of rows){let code=r.split(';')[5]?.split('~')[0];if(code)stars.push(code)}
     }
     return {games,stars,android:true}
   }
   let obj=JSON.parse(text);
   if(obj.version!==1||!obj.data)throw Error();
   return {games:JSON.parse(obj.data['sdk.games']||'[]').map(normal),stars:JSON.parse(obj.data['sdk.stars']||'[]'),data:obj.data}
 }
 return {merge,parse,normal,android,id}
})();
