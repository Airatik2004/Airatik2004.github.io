const cache='sudoky-web-220-1';
const paths=['./','index.html','style.css','solver.js','history.js','studio.js','generate.js','sym.js','bank.json','pics.json','en.json','ru.json','train.json','manifest.webmanifest','/icon.png','/favicon.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cache).then(c=>c.addAll(paths.map(p=>new Request(new URL(p,self.location),{cache:'reload'}))).then(()=>self.skipWaiting()))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(list=>Promise.all(list.filter(x=>x.startsWith('sudoky-web-')&&x!==cache).map(x=>caches.delete(x))).then(()=>self.clients.claim()))));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||url.origin!==location.origin)return;
 const path=paths.find(x=>new URL(x,self.location).pathname===url.pathname);
 if(path&&url.searchParams.get('page')==='version'){
   e.respondWith(fetch(e.request,{cache:'no-store'}).catch(()=>caches.match(new URL(path,self.location).href)));return
 }
 if(path)e.respondWith(caches.open(cache).then(async c=>await c.match(path)||fetch(e.request)))
});
