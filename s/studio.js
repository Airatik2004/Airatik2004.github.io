'use strict';
function Studio({lang,t,decode,esc,fmt}){
const L=(r,e)=>lang==='ru'?r:e, $=id=>document.getElementById(id), root=$('app'), S=localStorage,
q=new URLSearchParams(location.search),local=q.has('play'),own=q.has('own'),
levels=t.levels.slice(0,7),name=L('Судоку','Sudoky'),menu=L('Меню','Menu'),play=L('Играть','Play'),fav=L('Избранное','Favorites'),stats=L('Статистика','Statistics'),help=L('Справка','Guide'),custom=L('Конструктор','Constructor'),training=L('Тренировка','Practice'),prefs=L('Профиль и настройки','Profile & settings'),share=L('Поделиться','Share'),next=L('Дальше','Next'),
read=(k,d)=>JSON.parse(S.getItem('sdk.'+k)||'null')??d,write=(k,v)=>S.setItem('sdk.'+k,JSON.stringify(v)),
historyList=read('games',[]),stars=read('stars',[]),pick=a=>a[Math.floor(Math.random()*a.length)],digits='123456789'.split('').map(Number),zero=()=>Array(81).fill(0),
data={},load=async k=>data[k]??=await fetch(k+'.json').then(r=>r.json()),join=a=>a.join(''),row=(...a)=>'<div class="line">'+join(a)+'</div>',items=a=>'<div class="items">'+join(a)+'</div>',
day=ms=>new Date(ms).toLocaleDateString('sv-SE'),medal=g=>g.h?(g.e?'':'🥉'):(g.e?'🥈':'🥇');
if(S.theme==='dark'||S.theme==='light'){
 let dark=S.theme==='dark';
 Object.entries(dark?{bg:'#111219',surface:'#1B1D27',text:'#E8EAF2',accent:'#8193FF',soft:'#2A2F52',line:'#34384A'}:{bg:'#F3F4F9',surface:'#fff',text:'#1B1D29',accent:'#3D5AFE',soft:'#E3E8FF',line:'#E1E4EE'}).forEach(([k,v])=>document.documentElement.style.setProperty('--'+k,v))
}
let callbacks=[],worker,book,pictures,lessons;
const btn=(text,fn,cls='')=>'<button class="'+cls+'" data-action="'+(callbacks.push(fn)-1)+'">'+text+'</button>';
root.addEventListener('click',e=>{let b=e.target.closest('[data-action]');if(b)callbacks[b.dataset.action]?.()});
function page(title,back=home){
 worker?.terminate();callbacks=[];root.className='hub';document.title=title;document.documentElement.lang=lang;
 root.innerHTML='<header>'+(back?btn('←',back):'<img width="44" src="/icon.png" style="border-radius:12px" alt="">')+'<h1>'+title+'</h1>'+btn(t.other,()=>{S.lang=lang==='ru'?'en':'ru';location.href='./?lang='+S.lang})+'</header><main id="content"></main>';scrollTo(0,0)
}
function encode(a,l=0){let n=1n;for(let d of a)n=d?(n*9n+BigInt(d-1))*2n+1n:n*2n;return (l+1)+'-'+n.toString(36).toUpperCase()}
function url(c,g){let u=new URL('./',location.href);u.searchParams.set('c',c+(g?'~'+Math.floor(g.t/1000)+'.'+g.e+'.'+g.h:''));if(S.nick)u.searchParams.set('n',S.nick);return u.href}
function send(c,g){let u=url(c,g);if(navigator.share)navigator.share({url:u}).catch(()=>{});else prompt(share,u)}
function launch(c,user=false){location.href='./?play=1&lang='+lang+'&c='+c+(user?'&own=1':'')}
function toggle(c){let i=stars.indexOf(c);i<0?stars.unshift(c):stars.splice(i,1);write('stars',stars)}
function pending(){return Object.keys(S).filter(k=>/^sudoky:[1-8]-[A-Z0-9]+$/i.test(k)).map(k=>k.slice(7)).filter(c=>{try{return !JSON.parse(S['sudoky:'+c]).s&&decode(c)}catch{return false}}).sort((a,b)=>(read(b,{}).date||0)-(read(a,{}).date||0))}
function track(d,g,se,den){write(d.plain,{date:Date.now(),own:own||read(d.plain,{}).own||false,se,den})}
function finish(d,g,se,den){historyList.splice(0,historyList.length,...HistoryIO.merge(read('games',[]),[{c:d.plain,l:g.level,t:Math.floor(g.elapsed),e:g.errors,h:g.hints,date:Date.now(),se,den,own:read(d.plain,{}).own}]));write('games',historyList)}
function actions(card,d,g){
 let box=document.createElement('div');box.className='extras';card.append(box);
 function add(label,fn){let b=document.createElement('button');b.textContent=label;b.onclick=fn;box.append(b)}
 add(menu,()=>location.href='./');add(stars.includes(d.plain)?'♥':'♡',e=>{toggle(d.plain);e.target.textContent=stars.includes(d.plain)?'♥':'♡'});
 add(share,()=>send(d.plain,g.status?{t:g.elapsed,e:g.errors,h:g.hints}:null));
 if(g.status&&!read(d.plain,{}).own)box.prepend(medal({e:g.errors,h:g.hints}));
}
function home(){
 page(name,null);let p=pending(),last=p[0],n=historyList.filter(h=>!h.own&&!h.lost).length;
 $('content').innerHTML='<div class="hero">'+esc(S.nick||L('Классическое судоку','Classic sudoku'))+' · '+n+' '+L('решено','solved')+'<strong>'+(last?levels[decode(last).level]+' · '+fmt(JSON.parse(S['sudoky:'+last]).t):L('Новая игра','New game'))+'</strong>'+btn(last?L('Продолжить','Continue'):L('Выбрать уровень','Choose level'),()=>last?launch(last):newGame())+'</div>'+
 items([last?btn('＋ '+L('Новая игра','New game'),newGame):'',btn(custom+'<small>'+L('Ввод, генератор и решение по шагам','Enter, generate and solve step by step')+'</small>',editor),btn(help+' · '+training,guide),btn(stats+'<small>'+L('Медали, рекорды и история','Medals, records and history')+'</small>',statistics),btn('♥ '+fav+' · '+stars.length,library),btn(prefs,settings)])+
 '<h2>Android</h2>'+row('<a href="/sudoky.apk">APK · 2.1.0</a>','<a href="https://www.rustore.ru/catalog/app/ru.sudoky">RuStore</a>')+'<a href="https://boosty.to/jiyhtuk/donate">'+L('Поддержать разработчика','Support the developer')+'</a>'
}
function newGame(){
 page(L('Новая игра','New game'));$('content').innerHTML=items(levels.map((l,i)=>btn((i+1)+'　'+l+'　'+join([...new Set(historyList.filter(x=>x.l===i&&!x.own&&!x.lost).map(medal))]),()=>generate({level:i}))))+'<div id="progress"></div>'+row(btn(custom,editor))
}
function generate(config){
 worker?.terminate();worker=new Worker('generate.js');$('progress').textContent=L('Подбираю судоку…','Generating…');
 worker.onmessage=({data:a})=>{
 if(!a){$('progress').textContent=L('Не найдено. Измените условия.','No match. Change criteria.');return}
 if(config.level!=null)launch(encode(a,config.level));else{update(a);$('progress').textContent=L('Ближайший найденный вариант','Closest match found')}
 };worker.onerror=()=>{$('progress').textContent=L('Ошибка генерации','Generation failed')};worker.postMessage(config)
}
function record(c,x,back){
 const a=decode(c).cells;page(levels[decode(c).level]||name,back);
 $('content').innerHTML=grid(a)+ (x?summary(x):'')+row(btn(play,()=>launch(c),'primary'),btn(share,()=>send(c,x)),btn(stars.includes(c)?'♥':'♡',()=>{toggle(c);record(c,x,back)}))+row(btn(custom,()=>editor(a)),btn(L('По шагам','Steps'),()=>steps(a,()=>record(c,x,back))))
}
function library(){
 page(fav);let p=pending(),list=arr=>items(arr.map(c=>btn((levels[decode(c).level]||name)+' · '+c.slice(2,10)+(p.includes(c)?' · '+fmt(JSON.parse(S['sudoky:'+c]).t):''),()=>record(c,null,library))));
 $('content').innerHTML=list(stars)+'<h2>'+L('В процессе','In progress')+'</h2>'+list(p)+(!stars.length&&!p.length?L('Пока пусто','Nothing here yet'):'')
}
function densityOf(n){return n<0?-1:n%1000+Math.floor(n/1000)%1000+Math.floor(n/1e6)}
function summary(x){return (x.lost?'✕':x.own?'':medal(x))+' '+fmt(x.t)+' · '+levels[x.l]+'<small>'+day(x.date)+'　'+L('Ошибки','Errors')+' '+x.e+' · '+L('Подсказки','Hints')+' '+x.h+(x.se>0?' · SE '+(x.se%1000)/10+(x.den>=0?' ('+densityOf(x.den)+')':''):'')+'</small>'}
function statistics(){
 page(stats);const opt=a=>join(a.map((v,i)=>'<option value="'+i+'">'+v+'</option>'));
 $('content').innerHTML=row('<select id="filter">'+opt([L('Все уровни','All levels'),...levels,L('Свои','Custom')])+'</select>','<select id="quality">'+opt([L('Все партии','All games'),L('Без ошибок','No errors'),L('Без подсказок','No hints'),L('Чисто','Perfect')])+'</select>')+'<details><summary>'+L('Фильтры','Filters')+'</summary>'+row('<input id="from" type="date">','<input id="to" type="date">')+row('<input id="low" type="number" placeholder="SE min" step=".1">','<input id="high" type="number" placeholder="SE max" step=".1">','<input id="density" type="number" placeholder="'+L('Плотность','Density')+'">')+'<label><input id="liked" type="checkbox"> ♥ '+fav+'</label></details><section id="results"></section>';
 const boundary=callbacks.length;
 function render(){
 callbacks.length=boundary;
 let l=+$('filter').value,k=+$('quality').value,a=historyList.filter(x=>
 (!$('from').value||day(x.date)>=$('from').value)&&(!$('to').value||day(x.date)<=$('to').value)&&
 (!$('liked').checked||stars.includes(x.c))&&(!$('low').value||x.se/10>=+$('low').value)&&(!$('high').value||x.se/10<=+$('high').value)&&
 (!$('density').value||densityOf(x.den)===+$('density').value)&&(l===8?x.own:!x.own&&(!l||x.l===l-1))&&(!(k&1)||!x.e)&&(!(k&2)||!x.h));
 if(!a.length){$('results').textContent=L('Нет решённых судоку','No completed puzzles');return}
 let rows=a;a=a.filter(x=>!x.lost);if(!a.length){$('results').innerHTML=items(rows.map(summary));return}let avg=a.reduce((s,x)=>s+x.t,0)/a.length,max=Math.max(1,...a.map(x=>x.t)),days=new Set(a.map(x=>day(x.date))),d=new Date(),run=0;if(!days.has(day(d)))d.setDate(d.getDate()-1);while(days.has(day(d))){run++;d.setDate(d.getDate()-1)}
 let pts=a.slice().reverse().map((x,i)=>[6+288*i/Math.max(1,a.length-1),107-100*x.t/max]);
 $('results').innerHTML='<article>'+L('Решено','Solved')+' '+a.length+' · 🔥 '+run+' · '+L('Среднее','Average')+' '+fmt(avg)+'<svg viewBox="0 0 300 115"><path stroke="var(--dim)" stroke-dasharray="4" d="M0 '+(107-100*avg/max)+'h300"/><polyline fill="none" stroke="var(--accent)" stroke-width="2" points="'+pts.join(' ')+'"/>'+join(pts.map(([x,y])=>'<circle r="3" fill="var(--accent)" cx="'+x+'" cy="'+y+'"/>'))+'</svg>'+join([0,1,2,3].map(i=>{let b=a.filter(x=>(!(i&1)||!x.e)&&(!(i&2)||!x.h));return b.length?['🏆','🥉','🥈','🥇'][i]+fmt(Math.min(...b.map(x=>x.t)))+' ':''}))+'</article>'+items(rows.map(x=>x.c?btn(summary(x),()=>record(x.c,x,statistics)):summary(x)))
 }
 for(let el of root.querySelectorAll('input,select'))el.onchange=render;render()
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
 page(custom);$('content').innerHTML=row(btn(L('Вставить строку','Paste puzzle'),()=>{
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
function steps(a,back){
 page(L('По шагам','Steps'),back);
 $('content').innerHTML='<details><summary>'+L('Приёмы решателя','Solver techniques')+'</summary>'+join(Object.entries(t.tech).filter(([k])=>+k).map(([k,v])=>'<label><input type="checkbox" value="'+k+'" '+(mask.includes(+k)?'':'checked')+'> '+v+'</label><br>'))+btn(L('Пересчитать','Recalculate'),()=>{mask=Array.from(root.querySelectorAll('input:not(:checked)'),b=>+b.value);steps(a,back)})+'</details><div id="moves"></div>';
 let mount=$('moves');load(lang).then(b=>{book=b;if($('moves')===mount)render()});let {moves,done}=SX.explain(a,mask),idx=0,start=callbacks.length;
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
async function guide(){
 page(help);let main=$('content');main.textContent='…';
 [book,pictures,lessons]=await Promise.all([load(lang),load('pics'),load('train')]);
 let ids=Object.keys(book).filter(k=>k.endsWith('.id')).map(k=>k.slice(0,-3)),title=k=>book['train.title.'+k]||book[ids.find(x=>book[x+'.id']===k)+'.title']||k;
 main.innerHTML='<details><summary>'+training+' · '+Object.keys(lessons).length+'</summary>'+items(Object.keys(lessons).map(k=>btn(esc(title(k)),()=>practice(k,title(k)))))+'</details>'+join(ids.map(k=>{
 let id=book[k+'.id'],txt=book[k+'.text']||'';
 if(id==='transfer')return '<details><summary>'+esc(book[k+'.title'])+'</summary><article>'+L('Сохраните копию в профиле. При загрузке повторные записи пропускаются. Веб-версия читает JSON и копии Android 2.1.0. Обратный перенос требует отдельного инструмента.','Export in your profile. Import skips duplicates and reads web JSON and Android 2.1.0 backups. Export to Android needs a separate tool.')+row(btn(prefs,settings))+'</article></details>';
 if(id==='create')txt=L('Введите исходные цифры или вставьте код, ссылку или 81 символ. Пустые клетки обозначаются нулём или точкой. При единственном решении можно играть или открыть пошаговый разбор. Генератор сохраняет заданные цифры и подбирает вариант по глубине SE и плотности.','Enter givens or paste a code, link or 81 characters. Use dots or zeros for blanks. A unique solution unlocks play and step-by-step analysis. The generator keeps your givens and targets SE and density.');
 let body=esc(txt).replace(/\{\{(.*?)\}\}/g,'<b>$1</b>').replace(/\{[^:}]+:([^}]+)\}/g,(_,x)=>x.split('|').pop()).replace(/\[\[pic:(\w+)\]\]/g,(_,x)=>picture(x)).replace(/\[\[btn:train:(\w+)\]\]/g,(_,x)=>lessons[x]?btn(esc(title(x)),()=>practice(x,title(x))):'').replace(/^## (.*)$/gm,'<b>$1</b>').replace(/\n/g,'<br>');
 return '<details><summary>'+esc(book[k+'.title'])+'</summary><article>'+body+(lessons[id]&&!txt.includes('btn:train:'+id)?row(btn(training,()=>practice(id,title(id)))):'')+'</article></details>'
 }))
}
function practice(k,title){
 page(esc(title),guide);
 let [v,s,c,e,z]=pick(lessons[k]).split(' '),a=Array.from(v,Number),pos=-1,answer=['hidden','naked'].includes(k),targets=[...z].map((d,i)=>+d?i:-1).filter(i=>i>=0),cand=a.map((_,i)=>parseInt(c.slice(i*3,i*3+3),16));
 let hint=false,done=false,start=callbacks.length;
 function render(msg=''){
 callbacks.length=start;
 $('content').innerHTML=grid(a,i=>{if(!a[i]){pos=i;render()}},i=>i===pos?'sel':hint&&targets.includes(i)?'good':'',i=>notes(bits(cand[i])))+
 (done?row(btn('✓ '+next,()=>practice(k,title),'primary')):row(btn(L('Заметки','Notes'),()=>{answer=false;render()},answer?'':'primary'),btn(L('Ответ','Answer'),()=>{answer=true;render()},answer?'primary':''),btn('?',()=>{hint=true;render()}))+'<div class="pad2">'+join(digits.map(d=>btn(d,()=>{
 if(pos<0)return;
 if(!answer){cand[pos]^=1<<d;render();return}
 if(targets.includes(pos)&&+s[pos]===d){done=true;a[pos]=d;render()}else render(L('Попробуйте ещё','Try again'))
 })))+'</div><p>'+msg+' '+esc(book[answer?'train.task':'train.task.notes']||'')+'</p>')
 }render()
}
function settings(){
 page(prefs);
 $('content').innerHTML='<article>'+L('Ник в ссылках','Nickname in links')+row('<input id="nick" maxlength="20">')+row('<select id="theme"><option value="">'+L('Как на устройстве','System theme')+'</option><option value="light">'+L('Светлая','Light')+'</option><option value="dark">'+L('Тёмная','Dark')+'</option></select>')+'<label><input type="checkbox" id="fast">'+L('Быстрый ввод','Quick input')+'</label><br><label><input type="checkbox" id="vib">'+L('Вибрация','Vibration')+'</label>'+row(btn(L('Сохранить','Save'),()=>{S.nick=$('nick').value.trim();S.slow=$('fast').checked?'0':'1';S.mute=$('vib').checked?'0':'1';S.theme=$('theme').value;location.href='./'},'primary'))+'</article><h2>'+L('Данные браузера','Browser data')+'</h2><p>'+L('Импорт объединяет историю и избранное из копий Android и веб-версии. Повторные прохождения сохраняются. Настройки и начатые партии на этом устройстве имеют приоритет.','Merge history and favorites from Android or web backups. Local games and preferences take priority.')+'</p>'+row(btn(L('Сохранить копию','Export'),backup),btn(L('Загрузить копию','Import'),()=>$('file').click()))+'<input hidden type="file" id="file" accept=".json,.txt,.bak,*/*">';
 $('nick').value=S.nick||'';$('theme').value=S.theme||'';$('fast').checked=S.slow!=='1';$('vib').checked=S.mute!=='1';
 $('file').onchange=async e=>{
 try{
 const file=e.target.files[0];if(!file||file.size>5000000)throw Error();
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
}
function valid(c){return typeof c==='string'&&/^[1-8]-[a-zA-Z0-9]{12,60}$/.test(c)&&decode(c)}
function allowed(k){return /^(nick|theme|slow|lang|mute|sdk\.(games|draft|stars)|(?:sdk\.|sudoky:)[1-8]-[a-zA-Z0-9]{12,60})$/.test(k)}
function entries(){return Object.fromEntries(Object.keys(S).filter(allowed).map(k=>[k,S[k]]))}
function backup(){let a=document.createElement('a');a.download='Sudoky-'+day(Date.now())+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,data:entries()})],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
return {local,track,finish,actions,home:()=>q.get('page')==='new'?newGame():home()}
}
