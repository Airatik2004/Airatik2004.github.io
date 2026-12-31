'use strict';
function Studio({lang,t,TX,decode,esc,fmt}){
const L=(r,e)=>lang==='ru'?r:e, $=id=>document.getElementById(id), root=$('app'), S=localStorage,
q=new URLSearchParams(location.search),local=q.has('play'),own=q.has('own'),

read=(k,d)=>JSON.parse(S.getItem('sdk.'+k)||'null')??d,write=(k,v)=>S.setItem('sdk.'+k,JSON.stringify(v)),
historyList=read('games',[]),stars=read('stars',[]),pick=a=>a[Math.floor(Math.random()*a.length)],digits='123456789'.split('').map(Number),zero=()=>Array(81).fill(0),
data={},load=async k=>data[k]??=await fetch(k+'.json').then(r=>r.json()),join=a=>a.join(''),row=(...a)=>'<div class="line">'+join(a)+'</div>',items=a=>'<div class="items">'+join(a)+'</div>',
day=ms=>new Date(ms).toLocaleDateString('sv-SE'),medal=g=>g.h?(g.e?'':'🥉'):(g.e?'🥈':'🥇');
let levels,name,menu,play,fav,stats,help,custom,training,prefs,share,next;
function labels(){levels=t.levels.slice(0,7),name=L('Судоку','Sudoky'),menu=L('Меню','Menu'),play=L('Играть','Play'),fav=L('Избранное','Favorites'),stats=L('Статистика','Statistics'),help=L('Справка','Guide'),custom=L('Конструктор','Constructor'),training=L('Тренировка','Practice'),prefs=L('Профиль','Profile'),share=L('Поделиться','Share'),next=L('Дальше','Next');}
labels();
if(S.theme==='dark'||S.theme==='light'){
 let dark=S.theme==='dark';
 Object.entries(dark?{bg:'#111219',surface:'#1B1D27',text:'#E8EAF2',accent:'#8193FF',soft:'#2A2F52',line:'#2A2D3B',dim:'#7C8196',gold:'#F2C14E',ok:'#5BD394',error:'#FF6B6B'}:{bg:'#F3F4F9',surface:'#fff',text:'#1B1D29',accent:'#3D5AFE',soft:'#E3E8FF',line:'#E1E4EE',dim:'#8A8FA3',gold:'#D4A017',ok:'#2E9E62',error:'#E53935'}).forEach(([k,v])=>document.documentElement.style.setProperty('--'+k,v))
}
document.documentElement.dataset.mode=S.theme||(window.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light');
let callbacks=[],worker,book,pictures,lessons;
const btn=(text,fn,cls='')=>'<button class="'+cls+'" data-action="'+(callbacks.push(fn)-1)+'">'+text+'</button>';
root.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');
 if(b)callbacks[b.dataset.action]?.();
 else if(e.target.closest('[data-locale]'))changeLang()
});
function languageButton(){
 return '<button type="button" class="locale" data-locale aria-label="'+L('Switch to English','Переключить на русский')+'"><span lang="ru">RU</span><span lang="en">EN</span></button>'
}
let translateView,translateGame,busy=false,translating=false;
async function changeLang(){
 if(busy)return;
 busy=true;
 const nextLang=L('en','ru');
 try{
 const view=translateView,content=$('content'),dialog=root.querySelector('dialog[open]');
 const dictionary=book?await load(nextLang):null;
 if(content!==$('content')||dialog!==root.querySelector('dialog[open]')||view!==translateView)return;
 const generating=!!$('progress')?.textContent&&worker;
 const y=scrollY,end=document.documentElement.scrollHeight-innerHeight-y<3&&y>0;
 const details=[...root.querySelectorAll('details')],open=details.map(d=>d.open);
 const visible=details.filter(d=>{
   const rect=d.getBoundingClientRect();
   return d.id&&rect.bottom>68&&rect.top<innerHeight
 });
 const anchor=visible.find(d=>d.open)||visible[0];
 const top=anchor?.getBoundingClientRect().top,dialogY=dialog?.scrollTop;
 const fields=[...root.querySelectorAll('input,select')].map(el=>[el.id,el.value,el.checked]);
 lang=nextLang;t=TX[lang];labels();S.lang=lang;document.documentElement.lang=lang;
 if(dictionary)book=dictionary;
 const u=new URL(location.href);
 if(u.searchParams.has('lang')){u.searchParams.set('lang',lang);history.replaceState(history.state,'',u)}
 translating=true;
 if(view)await view();else translateGame(lang);
 root.querySelectorAll('details').forEach((d,i)=>{if(i<open.length)d.open=open[i]});
 const restoreFields=()=>root.querySelectorAll('input,select').forEach((el,i)=>{
   const field=fields[i];if(!field||el.id!==field[0])return;
   if(el.type==='checkbox')el.checked=field[2];else el.value=field[1]
 });
 restoreFields();
 // Filters rebuild row callbacks, so restore them before binding dialog actions.
 if($('filter'))$('filter').onchange();
 if(dialog?.reopen){dialog.remove();dialog.reopen();restoreFields()}
 if(generating&&$('progress'))$('progress').textContent=L('Подбираю судоку…','Generating…');
 if(dialog)root.querySelector('dialog[open]')?.scrollTo(0,dialogY);
 const restored=anchor&&$(anchor.id);
 let target=y;
 if(end)target=document.documentElement.scrollHeight;
 else if(restored){
   const rect=restored.getBoundingClientRect();
   const offset=top<68?Math.max(top,86-rect.height):top;
   target=rect.top+scrollY-offset
 }
 scrollTo(0,target);
 }catch(err){console.error(err);alert(L('Не удалось переключить язык.','Could not switch language.'))}
 finally{translating=false;busy=false}
}

let goBack;
function page(title,back=home,render=home){
 translateView=render;
 if(!translating){worker?.terminate();worker=null}
 callbacks=[];root.className='hub';document.title=title;document.documentElement.lang=lang;
 goBack=back;
 if(back&&!history.state?.screen){
 const anchor=location.href;
 if(location.hash==='#version')history.replaceState(null,'','/s/');
 history.pushState({screen:true},'',anchor)
 }
 if(!back&&(history.state?.screen||location.hash==='#version'||location.search.includes('page=version')))history.replaceState(null,'','/s/');
 const profile='<svg viewBox="0 0 24 24" aria-label="'+prefs+'" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2Z"/></svg>';
 root.innerHTML=(back?'<header>'+btn(L('‹ Назад','‹ Back'),back,'back')+'<h1>'+title+'</h1>'+(title===stats?btn(profile,settings,'person') :'')+languageButton()+'</header>':'')+'<main id="content"></main>';scrollTo(0,0)
}
addEventListener('popstate',()=>{if(root.querySelector('dialog[open]')){root.querySelector('dialog').close();if(goBack)history.pushState({screen:true},'')}else if(goBack)goBack()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&goBack&&!root.querySelector('dialog[open]'))goBack()});
function modal(title,content,cancel=true,reopen){
 const dialog=document.createElement('dialog');
 dialog.reopen=reopen;dialog.innerHTML=(reopen?languageButton():'')+'<h2>'+title+'</h2>'+content+(cancel?btn(t.cancel,()=>dialog.close(),'cancel'):'');
 dialog.onclose=()=>{if(dialog.isConnected)worker?.terminate();dialog.remove()};
 dialog.onclick=e=>{if(cancel&&e.target===dialog)dialog.close()};if(!cancel)dialog.oncancel=e=>e.preventDefault();
 root.append(dialog);dialog.showModal()
}
function encode(a,l=0){let n=1n;for(let d of a)n=d?(n*9n+BigInt(d-1))*2n+1n:n*2n;return (l+1)+'-'+n.toString(36).toUpperCase()}
function url(c,g){let u=new URL('/s/',location.origin);u.searchParams.set('c',c+(g?'~'+Math.floor(g.t/1000)+'.'+g.e+'.'+g.h:''));if(S.nick)u.searchParams.set('n',S.nick);return u.href}
function send(c,g){let u=url(c,g);if(navigator.share)navigator.share({url:u}).catch(()=>{});else prompt(share,u)}
function launch(c,user=false){location.href='/s/?play=1&lang='+lang+'&c='+c+(user?'&own=1':'')}
function toggle(c){let i=stars.indexOf(c);i<0?stars.unshift(c):stars.splice(i,1);write('stars',stars)}
function pending(){return Object.keys(S).filter(k=>/^sudoky:[1-8]-[A-Z0-9]+$/i.test(k)).map(k=>k.slice(7)).filter(c=>{try{return !JSON.parse(S['sudoky:'+c]).s&&decode(c)}catch{return false}}).sort((a,b)=>(read(b,{}).date||0)-(read(a,{}).date||0))}
function track(d,g,se,den){write(d.plain,{date:Date.now(),own:own||read(d.plain,{}).own||false,se,den})}
function finish(d,g,se,den){historyList.splice(0,historyList.length,...HistoryIO.merge(read('games',[]),[{c:d.plain,l:g.level,t:Math.floor(g.elapsed),e:g.errors,h:g.hints,date:Date.now(),se,den,own:read(d.plain,{}).own}]));write('games',historyList)}
function actions(card,d,g,restart){
 if(restart){
 const heart=card.querySelector('.heart'),box=card.querySelector('.btns');
 heart.title=fav;
 const updateHeart=()=>heart.textContent=stars.includes(d.plain)?'♥':'♡';
 heart.onclick=()=>{toggle(d.plain);updateHeart()};updateHeart();
 const add=(label,fn,style='')=>{let b=document.createElement('button');b.className='pill '+style;b.textContent=label;b.onclick=fn;box.append(b)};
 const shareGame=()=>send(d.plain,g.status?{t:g.elapsed,e:g.errors,h:g.hints}:null);
 if(g.status){
 box.replaceChildren();card.querySelector('.note').remove();
 let result=historyList[0];
 if(!result.own){let div=document.createElement('div');div.className='info';div.innerHTML=mark(g.level);box.before(div)}
 add(t.newGame,()=>newGame(restart),'filled');
 add('⤴  '+L('Поделиться судоку','Share puzzle'),shareGame)
 }else{
 card.parentNode.querySelectorAll('.plates').forEach(b=>b.remove());
 let again=box.lastElementChild;again.style.marginTop='0';
 add('⤴  '+L('Поделиться судоку','Share puzzle'),shareGame);box.append(again)
 }
 add(menu,()=>location.replace('/s/'),'acc');return
 }

 let box=document.createElement('div');box.className='extras';card.append(box);
 function add(label,fn){let b=document.createElement('button');b.textContent=label;b.onclick=fn;box.append(b)}
 add(menu,()=>location.replace('/s/'));add(stars.includes(d.plain)?'♥':'♡',e=>{toggle(d.plain);e.target.textContent=stars.includes(d.plain)?'♥':'♡'});
 add(share,()=>send(d.plain,g.status?{t:g.elapsed,e:g.errors,h:g.hints}:null));
 if(g.status&&!read(d.plain,{}).own)box.prepend(medal({e:g.errors,h:g.hints}));
}
function backdrop(){
 const sol='534678912672195348198342567859761423426853791713924856961537284287419635345286179',
 given='110010000100111000011000010100010001100101001100010001010000110000111001000010011';
 let svg='<svg aria-hidden="true" viewBox="0 0 900 900" class="board-bg">';
 for(let i=0;i<=900;i+=100)svg+='<path class="'+(i%300?'minor':'major')+'" vector-effect="non-scaling-stroke" stroke="currentColor" d="M0 '+i+'h900M'+i+' 0v900"/>';
 return svg+join([...given].map((v,i)=>+v?'<text text-anchor="middle" x="'+(50+i%9*100)+'" y="'+(69+Math.floor(i/9)*100)+'">'+sol[i]+'</text>':''))+'</svg>'
}
function streak(a){
 let days=new Set(a.map(x=>day(x.date))),d=new Date(),run=0;
 if(!days.has(day(d)))d.setDate(d.getDate()-1);
 while(days.has(day(d))){run++;d.setDate(d.getDate()-1)}
 return run
}
function mark(i,short=false){
 let all=historyList.filter(x=>x.l===i&&!x.own&&!x.lost),clean=all.filter(x=>!x.e&&!x.h),
 best=a=>a.length?fmt(a.reduce((n,x)=>Math.min(n,x.t),Infinity)):'—',
 top=clean.length?'🥇':all.some(x=>!x.h)?'🥈':all.some(x=>!x.e)?'🥉':'',
 run=streak(all);
 return '<span>'+(top?top+(short?'':' '+best(all)+' / '+best(clean)):'<b>'+'★'.repeat(i+1)+'</b><em>'+'★'.repeat(6-i)+'</em>')+
 (!short&&run?'<small>'+run+' / '+streak(clean)+' 🔥</small>':'')+'</span>'
}
function home(){
 page(name,null);let last=pending()[0],ownName=L('Своё судоку','Your own sudoku');
 root.className='hub start'+(last?' saved':'');
 const choose=i=>last?confirmLevel(i):generate({level:i});
 function confirmLevel(i){
 modal(L('Начать новую игру?','Start a new game?'),'<p>'+L('Текущая партия останется в избранном в разделе «В процессе».','Find the current game under In progress in Favorites.')+'</p>'+btn(t.newGame,()=>generate({level:i}),'primary'),true,()=>confirmLevel(i))
 };
 $('content').innerHTML='<div class="decor">'+backdrop()+'</div>'+btn('◷',statistics,'corner clock')+btn('i',guide,'corner help')+languageButton()+
 '<h1>'+name+'</h1><div class="sub">'+L('Классические правила<br>Ошибки считаются, но игра продолжается','Classic rules<br>Mistakes are counted, but the game goes on')+'</div><div class="spacer"></div>'+
 (last?btn(L('Продолжить','Continue')+'<span>'+(read(last,{}).own?L('Своё · ','Custom · '):'')+t.levels[decode(last).level]+' · '+fmt(JSON.parse(S['sudoky:'+last]).t)+'</span>',()=>launch(last,read(last,{}).own),'level primary')+'<div class="new">'+t.newGame+'</div>':'')+
 join(levels.map((l,i)=>btn(l+mark(i),()=>choose(i),'level')))+'<div id="progress" role="status"></div><div class="spacer"></div>'+
 btn('✎　'+ownName,ownMenu,'level')
}
function ownMenu(){modal(L('Своё судоку','Your own sudoku'),btn('♥　'+fav,library)+btn('⚒　'+custom,()=>editor()),true,ownMenu)}
function newGame(same){
 modal(L('Уровень сложности','Difficulty'),(same?btn(L('↻  Эту же судоку заново','↻  Restart this puzzle'),()=>{root.querySelector('dialog').close();same()},'cancel'):'')+
 join(levels.map((l,i)=>btn(l+mark(i,true),()=>generate({level:i}),'level')))+'<div id="progress"></div>',true,()=>newGame(same))
}
function generate(config){
 worker?.terminate();worker=new Worker('generate.js');$('progress').textContent=L('Подбираю судоку…','Generating…');
 worker.onmessage=({data:a})=>{
 worker.terminate();worker=null;
 if(!a){$('progress').textContent=L('Не найдено. Измените условия.','No match. Change criteria.');return}
 if(config.level!=null)launch(encode(a,config.level));else{update(a);$('progress').textContent=L('Ближайший найденный вариант','Closest match found')}
 };worker.onerror=()=>{$('progress').textContent=L('Ошибка генерации','Generation failed')};worker.postMessage(config)
}
function record(c,x,back){
 const a=decode(c).cells;page(levels[decode(c).level]||name,back,()=>record(c,x,back));
 $('content').innerHTML=grid(a)+ (x?summary(x):'')+row(btn(play,()=>launch(c),'primary'),btn(share,()=>send(c,x)),btn(stars.includes(c)?'♥':'♡',()=>{toggle(c);record(c,x,back)}))+row(btn(custom,()=>editor(a)),btn(L('По шагам','Steps'),()=>steps(a,()=>record(c,x,back))))+(x?row(btn(L('Удалить из истории','Delete from history'),()=>deleteEntries([x]))):'')
}
function library(){
 page(fav,home,library);let p=pending(),list=arr=>items(arr.map(c=>btn((levels[decode(c).level]||name)+' · '+c.slice(2,10)+(p.includes(c)?' · '+fmt(JSON.parse(S['sudoky:'+c]).t):''),()=>record(c,null,library))));
 $('content').innerHTML=list(stars)+'<h2>'+L('В процессе','In progress')+'</h2>'+list(p)+(!stars.length&&!p.length?L('Пока пусто','Nothing here yet'):'')
}
function densityOf(n){return n<0?-1:n%1000+Math.floor(n/1000)%1000+Math.floor(n/1e6)}
function summary(x){return (x.lost?'✕':x.own?'':medal(x))+' '+fmt(x.t)+' · '+levels[x.l]+'<small>'+day(x.date)+'　'+L('Ошибки','Errors')+' '+x.e+' · '+L('Подсказки','Hints')+' '+x.h+(x.se>0?' · SE '+(x.se%1000)/10+(x.den>=0?' ('+densityOf(x.den)+')':''):'')+'</small>'}
let undoHistory;
function deleteEntries(rows,all=false){
 const ids=new Set(rows.map(HistoryIO.id));
 const base=read('games',[]);
 function apply(keep){
 const retained=new Set();
 if(keep)for(let i=0;i<7;i++)for(let k=0;k<4;k++){
 let best=base.filter(x=>!x.own&&!x.lost&&x.l===i&&(!(k&1)||!x.e)&&(!(k&2)||!x.h)).sort((a,b)=>a.t-b.t)[0];
 if(best)retained.add(HistoryIO.id(best))
 }
 let next=base.filter(x=>!ids.has(HistoryIO.id(x))||retained.has(HistoryIO.id(x)));
 undoHistory=base;write('games',next);historyList.splice(0,historyList.length,...next);statistics()
 }
 if(all)modal(L('Очистить историю?','Clear history?'),btn(L('Оставить рекорды','Keep records'),()=>apply(true))+btn(L('Удалить вместе с рекордами','Delete including records'),()=>apply(false)),true,()=>deleteEntries(rows,all));
 else modal(L('Удалить партию из истории?','Delete game from history?'),btn(L('Удалить','Delete'),()=>apply(false)),true,()=>deleteEntries(rows,all))
}
function statistics(initialOwn=false){
 page(stats,home,()=>statistics(userGames));const opt=a=>join(a.map((v,i)=>'<option value="'+i+'">'+v+'</option>'));
 $('content').innerHTML='<div class="tabs">'+btn(stats,()=>tab(false),'primary')+btn(L('Свои','Custom'),()=>tab(true))+'</div>'+row('<select id="filter">'+opt([L('Все уровни','All levels'),...levels])+'</select>','<select id="quality">'+opt([L('Все партии','All games'),L('Без ошибок','No errors'),L('Без подсказок','No hints'),L('Чисто','Perfect')])+'</select>')+(undoHistory?btn(L('↶  Вернуть всё как было','↶  Undo changes'),()=>{
 let merged=HistoryIO.merge(read('games',[]),undoHistory);write('games',merged);historyList.splice(0,historyList.length,...merged);undoHistory=null;statistics()
 }):'')+'<details><summary>'+L('Фильтры','Filters')+'</summary>'+row('<input id="from" type="date">','<input id="to" type="date">')+row('<input id="low" type="number" placeholder="SE min" step=".1">','<input id="high" type="number" placeholder="SE max" step=".1">','<input id="density" type="number" placeholder="'+L('Плотность','Density')+'">')+'<label><input id="liked" type="checkbox"> ♥ '+fav+'</label></details><section id="results"></section>';
 let userGames=false;
 function tab(ownTab){
 userGames=ownTab;$('filter').hidden=ownTab;
 root.querySelectorAll('.tabs button').forEach((b,i)=>b.classList.toggle('primary',!!i===ownTab));render()
 }
 const boundary=callbacks.length;
 function render(){
 callbacks.length=boundary;
 let l=+$('filter').value,k=+$('quality').value,a=historyList.filter(x=>
 (!$('from').value||day(x.date)>=$('from').value)&&(!$('to').value||day(x.date)<=$('to').value)&&
 (!$('liked').checked||stars.includes(x.c))&&(!$('low').value||x.se/10>=+$('low').value)&&(!$('high').value||x.se/10<=+$('high').value)&&
 (!$('density').value||densityOf(x.den)===+$('density').value)&&(userGames?x.own:!x.own&&(!l||x.l===l-1))&&(!(k&1)||!x.e)&&(!(k&2)||!x.h));
 if(!a.length){$('results').textContent=L('Нет решённых судоку','No completed puzzles');return}
 let rows=a;a=a.filter(x=>!x.lost);if(!a.length){$('results').innerHTML=items(rows.map(summary));return}let avg=a.reduce((s,x)=>s+x.t,0)/a.length,max=Math.max(1,...a.map(x=>x.t)),days=new Set(a.map(x=>day(x.date))),d=new Date(),run=0;if(!days.has(day(d)))d.setDate(d.getDate()-1);while(days.has(day(d))){run++;d.setDate(d.getDate()-1)}
 let points=a.slice().reverse(),sum=f=>a.reduce((n,x)=>n+x[f],0),mean=f=>(sum(f)/a.length).toFixed(2),
 metrics=[[rows.length,L('партий','games')],[Math.round(a.length*100/rows.length)+'%',L('процент решённых','win rate')],[fmt(rows.reduce((n,x)=>n+x.t,0)),L('время в игре','time played')],[fmt(Math.min(...a.map(x=>x.t))),L('лучшее время','best time')],[mean('h'),L('подсказок за партию','hints per game')],[mean('e'),L('ошибок за партию','errors per game')],[a.filter(x=>!x.e&&!x.h).length,L('решено чисто','clean wins')],[streak(a.filter(x=>!x.e&&!x.h)),L('серия чистых дней','clean day streak')]];
 let pts=a.slice().reverse().map((x,i)=>[6+288*i/Math.max(1,a.length-1),107-100*x.t/max]);
 $('results').innerHTML='<div class="metrics">'+join(metrics.map(([v,k])=>'<div><b>'+v+'</b>'+k+'</div>'))+'</div><h3>'+L('Время решения','Solve time')+'</h3><article>'+L('Решено','Solved')+' '+a.length+' · 🔥 '+run+' · '+L('Среднее','Average')+' '+fmt(avg)+'<svg viewBox="0 0 300 115"><path stroke="var(--dim)" stroke-dasharray="4" d="M0 '+(107-100*avg/max)+'h300"/><polyline fill="none" stroke="var(--accent)" stroke-width="2" points="'+pts.join(' ')+'"/>'+join(pts.map(([x,y],i)=>{let g=points[i];return '<circle r="4" stroke="var(--accent)" fill="'+(g.h||g.e?'var(--surface)':'var(--accent)')+'" cx="'+x+'" cy="'+y+'" data-action="'+(callbacks.push(()=>{if(valid(g.c))record(g.c,g,statistics)})-1)+'"><title>'+day(g.date)+' · '+fmt(g.t)+'</title></circle>'}))+'</svg>'+join([0,1,2,3].map(i=>{let b=a.filter(x=>(!(i&1)||!x.e)&&(!(i&2)||!x.h));return b.length?['🏆','🥉','🥈','🥇'][i]+fmt(Math.min(...b.map(x=>x.t)))+' ':''}))+'</article><h3>'+L('История','History')+' · '+rows.length+'</h3>'+items(rows.map(x=>valid(x.c)?btn(summary(x),()=>record(x.c,x,statistics)):summary(x)))+row(btn(L('Очистить историю','Clear history'),()=>deleteEntries(historyList,true)))
 }
 for(let el of root.querySelectorAll('input,select'))el.onchange=render;tab(initialOwn)
}
let board=read('draft',zero()),pos=0,undo=[],redo=[],sym=0,mask=[];
function notes(v,marks=''){return '<i>'+join([...v].map((d,i)=>'<b class="'+(marks[i]||'')+'" style="grid-area:'+Math.ceil(d/3)+'/'+((d-1)%3+1)+'">'+d+'</b>'))+'</i>'}
const bits=n=>digits.filter(d=>n&(1<<d)).join('');
function grid(a,fn,cls=()=>'',empty=()=>''){
 return '<div class="grid">'+join(a.map((d,i)=>btn(d||empty(i),()=>fn?.(i),cls(i))))+'</div>'
}
function update(a){worker?.terminate();undo.push(board);redo=[];board=a.slice();paint()}
function paint(){
 callbacks.length=fixed;
 let n=board.filter(Boolean).length,count=SX.countSolutions(board,2,zero()),ok=count===1&&n<81;
 $('area').innerHTML=grid(board,i=>{pos=i;paint()},i=>board[i]&&SX.PEERS[i].some(j=>board[j]===board[i])?'bad':i===pos?'sel':group(sym,pos).includes(i)?'b1':'')+
 '<div class="pad2">'+join(digits.map(d=>btn(d,()=>enter(d))))+'</div>'+row(btn('↶',()=>{if(undo.length){redo.push(board);board=undo.pop();paint()}}),btn('↷',()=>{if(redo.length){undo.push(board);board=redo.pop();paint()}}),btn('⌫',()=>enter(0)),btn(L('Очистить','Clear'),()=>update(zero())))+
 n+' / 81 · '+[L('Нет решений','No solution'),L('Одно решение','Unique solution'),L('Несколько решений','Multiple solutions')][count]+' <span id="rating"></span>'+
 (ok?row(btn(play,()=>launch(encode(board),true),'primary'),btn(L('По шагам','Steps'),()=>steps(board,()=>editor())),btn(share,()=>send(encode(board))),btn(stars.includes(encode(board))?'♥':'♡',()=>{toggle(encode(board));paint()})):'');
 write('draft',board);
 if(ok){let se=SX.seRating(board,250),den=SX.steps();$('rating').textContent=' · SE '+(se%1000)/10+(se>=1000?'+':'')+' ('+(den%1000+Math.floor(den/1000)%1000+Math.floor(den/1e6))+') · '+(levels[SX.grade(board)-1]||'')}
}
function enter(d){let a=board.slice();a[pos]=a[pos]===d?0:d;if(a[pos])pos=group(sym,pos).find(i=>!a[i])??pos;update(a)}
let fixed;
function editor(a){
 if(a){board=a.slice();undo=[];redo=[]}
 page(custom,home,()=>editor());$('content').innerHTML=row(btn(L('Вставить строку','Paste puzzle'),()=>{
 let x=prompt(L('81 цифра, код или ссылка','81 digits, code or URL'));if(!x)return;
 let z=x.replace(/\s/g,''),m=x.match(/[1-7]-[0-9a-z]{12,60}/i),b=/^[0-9.]{81}$/.test(z)?[...z].map(c=>+c||0):m&&decode(m[0])?.cells;
 b?update(b):alert(L('Проверьте ввод','Invalid input'))
 }),'<select id="sym">'+join([L('Без симметрии','No symmetry'),'↘','↙','180°','↔','↕','90°'].map((v,i)=>'<option value="'+i+'">'+v+'</option>'))+'</select>')+
 '<div id="area"></div><h2>'+L('Генератор','Generator')+'</h2>'+row('<input type="number" min="1.2" max="11.9" step=".1" placeholder="SE" id="se">','<input type="number" min="0" id="den" placeholder="'+L('Плотность','Density')+'">','<select id="time">'+join([1,5,15,30,60,180,600].map(x=>'<option value="'+x+'">'+x+L(' с',' s')+'</option>'))+'</select>')+row(btn(L('Сгенерировать','Generate'),()=>generate({base:board,sym,se:Math.round(10*$('se').value),density:$('den').value===''?null:+$('den').value,seconds:+$('time').value}),'primary'),btn('■',()=>{worker?.terminate();$('progress').textContent=''}))+'<p id="progress"></p>';
 $('sym').value=sym;$('sym').onchange=e=>{sym=+e.target.value;paint()};fixed=callbacks.length;paint()
}
addEventListener('keydown',e=>{if($('area')&&e.target===document.body&&/^[0-9]$/.test(e.key))enter(+e.key)});
const coord=i=>'abcdefghi'[i%9]+(Math.floor(i/9)+1);
function explainMove(m){
 const ids='- fish skyscraper fish xywing xywing wwing erect urect xchain mwing swing xychain finned bug locked subsets triples hidden naked kite finswordfish ring aic - - - - - direct direct direct quads jellyfish quads uloop uloop uloop uloop bug bug bug ape ate nishio forcing forcing'.split(' ');
 const id=m.kind===4?'grandmaster':ids[m.code];
 const key=Object.keys(book||{}).find(k=>k.endsWith('.id')&&book[k]===id);
 const intro=key?book[key.slice(0,-3)+'.text'].split('[[pic:')[0].split('\n\n')[0]:'';
 return esc(intro).replace(/\{\{(.*?)\}\}/g,'<b>$1</b>').replace(/\{[^:}]+:([^}]+)\}/g,(_,x)=>x.split('|').pop())
}
function steps(a,back,index=0,solution){
 page(L('По шагам','Steps'),back,()=>steps(a,back,idx,{moves,done}));
 $('content').innerHTML='<details><summary>'+L('Приёмы решателя','Solver techniques')+'</summary>'+join(Object.entries(t.tech).filter(([k])=>+k).map(([k,v])=>'<label><input type="checkbox" value="'+k+'" '+(mask.includes(+k)?'':'checked')+'> '+v+'</label><br>'))+btn(L('Пересчитать','Recalculate'),()=>{mask=Array.from(root.querySelectorAll('input:not(:checked)'),b=>+b.value);steps(a,back)})+'</details><div id="moves"></div>';
 let mount=$('moves');load(lang).then(b=>{if($('moves')===mount){book=b;render()}});let {moves,done}=solution||SX.explain(a,mask),idx=index,start=callbacks.length;
 function render(){
 callbacks.length=start;let m=moves[idx];if(!m){$('moves').textContent=L('Нет шагов','No moves');return}
 let changes=m.placed.length?m.placed:m.removed,
 title=m.kind===4?L('Предположение','Assumption'):m.kind===2?t.tech.naked:m.kind<2?t.tech.hidden:t.tech[m.code];
 $('moves').innerHTML='<h2>'+(idx+1)+' / '+moves.length+' · '+title+(m.se?' · SE '+m.se/10:'')+'</h2>'+
 grid(m.pv,null,i=>changes.some(x=>Math.floor(x/10)===i)?(m.placed.length?'good':'bad'):'',i=>{
 let v=bits(m.pc[i]);return m.placed.find(x=>Math.floor(x/10)===i)%10||notes(v,join([...v].map(d=>m.removed.includes(i*10+Number(d))?'r':'n')))
 })+row(...[0,idx-1,idx+1,moves.length-1].map((v,i)=>btn(['⇤','◀','▶','⇥'][i],()=>{idx=Math.min(moves.length-1,Math.max(0,v));render()})))+
 '<article>'+(m.placed.length?L('Поставить','Place'):L('Исключить','Remove'))+' '+changes.map(x=>coord(Math.floor(x/10))+(m.placed.length?' = ':' ≠ ')+x%10).join(', ')+'<p>'+explainMove(m)+'</p></article>'+(!done?L('Показаны найденные шаги','Partial solution'):'')+row(btn(help,guide))
 }render()
}
function picture(k){
 const p=pictures[k];if(!p)return k==='medals'?'🥇　🥈　🥉':'';
 return '<div class="grid" style="grid-template-columns:repeat('+p[0]+',1fr)">'+join(p.slice(1).map(s=>{let [v,b,n,m]=s.split(',');return '<span class="b'+b+'">'+(+v?Math.abs(v):n==='null'?'':notes(n,m))+'</span>'}))+'</div>'
}
const version='2.2.0';
function versionText(){return L('Судоку · версия ','Sudoky · version ')+version}
function downloadLinks(){
 return '<div class="downloads"><a href="/sudoky.apk?v=220" download="Sudoky-2.2.0.apk">'+L('Скачать APK','Download APK')+'</a><a target="_blank" rel="noopener" href="https://www.rustore.ru/catalog/app/ru.sudoky">RuStore</a></div>'
}
function versionPanel(){
 const mail='mystafin.airat.2004.06.02@gmail.com',subject=L('Судоку '+version+': идеи и предложения','Sudoky '+version+': ideas and suggestions');
 return '<footer id="version"><p>'+L('Есть идеи, предложения или нашли ошибку? Пишите на почту:','Have ideas or suggestions, or found a bug? Write to:')+'<br>'+mail+'</p>'+
 '<a class="contact" href="mailto:'+mail+'?subject='+encodeURIComponent(subject)+'">✉  '+L('Написать на почту','Send an email')+'</a>'+
 '<p>'+L('Игра сделана для удовольствия: без рекламы и платных функций — так и останется. Поддержать проект можно кнопкой ниже.','The game is made for fun: no ads and no paid features — and it will stay that way. You can support the project with the button below.')+'</p>'+
 '<a class="support" href="https://boosty.to/jiyhtuk/donate" target="_blank" rel="noopener">♡  '+L('Поддержать разработчика','Support the developer')+'</a>'+
 downloadLinks()+'<div class="version-text">'+versionText()+'</div></footer>'
}
async function guide(openId){
 page(help,home,()=>guide());root.className='hub guide';let main=$('content');if(!translating)main.innerHTML=versionPanel();
 if(openId==='version'&&!translating)$('version').scrollIntoView({block:'start'});
 const loaded=await Promise.all([load(lang),load('pics'),load('train')]);
 if(main!==$('content'))return;
 [book,pictures,lessons]=loaded;
 let ids=Object.keys(book).filter(k=>k.endsWith('.id')).map(k=>k.slice(0,-3)),title=k=>book['train.title.'+k]||book[ids.find(x=>book[x+'.id']===k)+'.title']||k;
 main.innerHTML=join(ids.map(k=>{
 let id=book[k+'.id'],txt=(book[k+'.text']||'').replaceAll('{version}',version);
 let group=book[k+'.group']?'<h3>'+esc(book[k+'.group'])+'</h3>':'';
 if(id==='transfer')return group+'<details id="chapter-'+id+'"><summary>'+L('Перенос и объединение истории','Transfer and merge history')+'</summary><article>'+L('Сохраните копию браузера в JSON и выберите «Объединить историю» в справке Android 2.2.0. Для переноса с телефона загрузите сюда TXT из Android. Повторные записи пропускаются. Используйте только свои копии.','Save a JSON backup and choose Merge history in the Android 2.2.0 guide. Load an Android TXT backup here to merge games in your browser. Duplicates are skipped. Use only your own files.')+transfers()+'</article></details>';
 if(id==='create')txt=L('Введите исходные цифры или вставьте код, ссылку или 81 символ. Пустые клетки обозначаются нулём или точкой. При единственном решении можно играть или открыть пошаговый разбор. Генератор сохраняет заданные цифры и подбирает вариант по глубине SE и плотности.','Enter givens or paste a code, link or 81 characters. Use dots or zeros for blanks. A unique solution unlocks play and step-by-step analysis. The generator keeps your givens and targets SE and density.');
 let body=esc(txt).replace(/\{\{(.*?)\}\}/g,'<b>$1</b>').replace(/\{[^:}]+:([^}]+)\}/g,(_,x)=>x.split('|').pop()).replace(/\[\[pic:(\w+)\]\]/g,(_,x)=>picture(x)).replace(/\[\[btn:train:(\w+)\]\]/g,(_,x)=>lessons[x]?btn(esc(title(x)),()=>practice(x,title(x))):'').replace(/^## (.*)$/gm,'<b>$1</b>').replace(/\n/g,'<br>');
 return group+'<details id="chapter-'+id+'"'+(!translating&&!openId&&k==='help.1'?' open':'')+'><summary>'+esc(book[k+'.title'])+'</summary><article>'+body+(lessons[id]&&!txt.includes('btn:train:'+id)?row(btn(training,()=>practice(id,title(id)))):'')+'</article></details>'
 }))+versionPanel()
 let target=openId==='version'?$('version'):openId?$('chapter-'+openId):null;
 if(target){if(openId!=='version')target.open=true;target.scrollIntoView({block:'start'})}
}
function practice(k,title){
 const again=()=>practice(k,title),section=Object.keys(book).find(x=>x.endsWith('.text')&&book[x].includes('[[btn:train:'+k+']]')),
 back=()=>guide(section?book[section.slice(0,-5)+'.id']:k),tr=key=>esc((book['train.'+key]||key).replace('{1}',title));
 function drawExercise(){
 page(esc(title),back,()=>{
 const old=msg;title=book['train.title.'+k]||book[Object.keys(book).find(key=>key.endsWith('.id')&&book[key]===k)?.replace(/\.id$/,'.title')]||k;
 msg=old?tr(messageKey):'';drawExercise();start=callbacks.length;render()
 })
 }
 drawExercise();
 let [v,s,c,e,z]=pick(lessons[k]).split(' '),a=Array.from(v,Number),pos=-1,answer=['hidden','naked'].includes(k),cand=a.map((_,i)=>parseInt(c.slice(i*3,i*3+3),16));
 let messageKey=answer?'task':'task.notes',hint=0,done=false,start=callbacks.length,msg=tr(messageKey),past=[];
 function put(d){
 if(pos<0||a[pos])return;
 if(!answer){past.push([pos,cand[pos]]);cand[pos]^=1<<d;render();return}
 if(+s[pos]!==d){msg=tr(messageKey='wrong');render();return}
 a[pos]=d;for(let j of SX.PEERS[pos])cand[j]&=~(1<<d);
 let whole=a.every(Boolean),show=!done||whole;
 done=true;past=[];hint=0;msg='';render();
 if(show){
 let tag=whole?'solved':'ok';
 function resultDialog(){modal(tr(tag+'.title'),'<p>'+tr(tag+'.text')+'</p>'+btn(tr('next'),again,'primary')+
 (whole?'':btn(tr('continue'),()=>root.querySelector('dialog').close()))+btn(tr('tohelp'),back),false,resultDialog)}resultDialog()
 }
 }
 function suggest(){
 if(done){let i=a.findIndex(x=>!x);if(i>=0){pos=i;answer=true;put(+s[i])}return}
 if(!hint&&e.includes('1')){hint=1;msg=tr(messageKey='hint.elim')}
 else if(hint<2){hint=2;pos=z.indexOf('1');msg=tr(messageKey='hint.cell')}
 else{answer=true;put(+s[pos]);return}
 render()
 }
 function render(){
 callbacks.length=start;
 $('content').innerHTML=row(btn(tr('next'),again),btn(hint===2?t.hintPlace:hint===1?t.hintWhere:t.hint,suggest))+
 grid(a,i=>{if(!a[i]){pos=i;render()}},i=>hint===1&&e[i]==='1'?'bad':hint===2&&z[i]==='1'?'good':i===pos?'sel':v[i]==='0'&&a[i]?'a':'',i=>notes(bits(cand[i])))+
 '<p>'+msg+'</p>'+row(btn(t.undo,()=>{let prev=past.pop();if(prev){cand[prev[0]]=prev[1];render()}}),btn(L('Ластик','Erase'),()=>{if(pos>=0&&!a[pos]){past.push([pos,cand[pos]]);cand[pos]=0;render()}}))+
 '<div class="pad2">'+join(digits.map(d=>btn(d,()=>put(d))))+'</div>'+row(btn(L('Центр','Center'),()=>{answer=false;render()},answer?'':'primary'),btn(L('Ответ','Answer'),()=>{answer=true;render()},answer?'primary':''))
 }render()
}
function settings(){
 modal(prefs,'<article>'+L('Ник в ссылках','Nickname in links')+row('<input id="nick" maxlength="20">')+row('<select id="theme"><option value="">'+L('Как на устройстве','System theme')+'</option><option value="light">'+L('Светлая','Light')+'</option><option value="dark">'+L('Тёмная','Dark')+'</option></select>')+'<label><input type="checkbox" id="fast">'+L('Быстрый ввод','Quick input')+'</label><br><label><input type="checkbox" id="vib">'+L('Вибрация','Vibration')+'</label>'+row(btn(L('Сохранить','Save'),()=>{S.nick=$('nick').value.trim();S.slow=$('fast').checked?'0':'1';S.mute=$('vib').checked?'0':'1';S.theme=$('theme').value;location.reload()},'primary'))+'<div class="installed">'+versionText()+downloadLinks()+'</div></article><h2>'+L('Данные браузера','Browser data')+'</h2><p>'+L('Импорт объединяет историю и избранное из копий Android и веб-версии. Повторные прохождения сохраняются. Настройки и начатые партии на этом устройстве имеют приоритет.','Merge history and favorites from Android or web backups. Local games and preferences take priority.')+'</p>'+row(btn(L('Сохранить копию','Export'),backup),btn(L('Загрузить копию','Import'),()=>$('file').click())),true,settings);
 $('nick').value=S.nick||'';$('theme').value=S.theme||'';$('fast').checked=S.slow!=='1';$('vib').checked=S.mute!=='1';
}
function transfers(){
 return items([btn(L('💾  Сохранить копию','💾  Save backup'),backup),btn(L('📂  Загрузить копию','📂  Load backup'),()=>$('file').click())])
}
const fileInput=document.createElement('input');fileInput.id='file';fileInput.type='file';fileInput.hidden=true;fileInput.accept='.json,.txt,.bak,*/*';document.body.append(fileInput);
 fileInput.onchange=async e=>{
 try{
 const file=e.target.files[0];e.target.value='';if(!file||file.size>5000000)throw Error();
 const x=await HistoryIO.parse(await file.text()),base=read('games',[]);
 const games=HistoryIO.merge(base,x.games),favorites=[...new Set([...read('stars',[]),...x.stars.filter(valid)])];
 const updates={'sdk.games':JSON.stringify(games),'sdk.stars':JSON.stringify(favorites)};
 for(let [k,v] of Object.entries(x.data||{})){
   if(!allowed(k)||typeof v!=='string'||S.getItem(k)!==null||k in updates)continue;
   if(k.startsWith('sdk.')||k.startsWith('sudoky:')){
     let o=JSON.parse(v);
     if(k==='sdk.draft'){if(!Array.isArray(o)||o.length!==81||!o.every(d=>Number.isInteger(d)&&d>=0&&d<=9))throw Error()}
     else if(k.startsWith('sudoky:')){
       if(!valid(k.slice(7))||o.s)continue;
       if(![o.v,o.k,o.m,o.c,o.w].every(a=>Array.isArray(a)&&a.length===81)||!o.k.concat(o.c).every(u=>typeof u==='string'&&/^[0-9]*$/.test(u))||!o.v.concat(o.m,o.l||[],o.t,o.e,o.h).every(Number.isFinite)||!o.w.every(w=>typeof w==='boolean'))throw Error()
     }else continue
   }
   updates[k]=v
 }
 const added=games.length-base.length;
 if(!confirm(L('Добавить партий: ','New games: ')+added+L(' · Повторов: ',' · Duplicates: ')+(x.games.length-added)+L(' · Новых избранных: ',' · New favorites: ')+(favorites.length-stars.length)+(x.android?L('\nИмпорт локальных результатов без проверки подписи Android.','\nLocal results only. Android signature is not verified.'):'')+'\n'+L('Объединить данные?','Merge data?')))return;
 const prev=entries();
 try{for(let [k,v] of Object.entries(updates))S.setItem(k,v)}catch(err){for(let k of Object.keys(updates))if(!(k in prev))S.removeItem(k);for(let k of Object.keys(updates))if(k in prev)S.setItem(k,prev[k]);throw err}
 location.reload()
 }catch{alert(L('Ошибка загрузки копии','Could not import backup'))}
 }
function valid(c){return typeof c==='string'&&/^[1-8]-[a-zA-Z0-9]{12,60}$/.test(c)&&decode(c)}
function allowed(k){return /^(nick|theme|slow|lang|mute|sdk\.(games|draft|stars)|(?:sdk\.|sudoky:)[1-8]-[a-zA-Z0-9]{12,60})$/.test(k)}
function entries(){return Object.fromEntries(Object.keys(S).filter(allowed).map(k=>[k,S[k]]))}
function backup(){let a=document.createElement('a');a.download='Sudoky-'+day(Date.now())+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,data:{'sdk.games':'[]',...entries()}})],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
return {local,track,finish,actions,languageButton,onLanguage:fn=>translateGame=fn,home:()=>q.get('page')==='version'||location.hash==='#version'?guide('version'):home(),newGame}
}
