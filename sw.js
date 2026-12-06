const V='tschedule-v4',ST='ts-state',FILES=['./','./index.html','./manifest.webmanifest','./native-alarms.js','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
const ACT=[{action:'done',title:'Done'},{action:'r10',title:'10 min'},{action:'r30',title:'30 min'},{action:'r60',title:'1 hour'}];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==ST).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// network-first (3.5s timeout) so updates arrive fast online; cached copy offline
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
const net=fetch(e.request).then(r=>{if(r&&r.ok){const cp=r.clone();caches.open(V).then(c=>c.put(e.request,cp))}return r});
const tm=new Promise((_,j)=>setTimeout(j,3500));
e.respondWith(Promise.race([net,tm]).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(h=>h||net.catch(()=>caches.match('./index.html')))))});
// background check: shows alarms that are due even if the app was closed (works where the browser allows periodic sync)
async function check(){const c=await caches.open(ST),r=await c.match('state');if(!r)return;const d=await r.json(),now=Date.now(),f=d.fired||{};let ch=0;
for(const a of d.list||[]){const fk=a.key+':'+a.at;if(a.at<=now&&now<a.at+(d.grace||36e5)&&!f[fk]){f[fk]=now;ch=1;await self.registration.showNotification('\u23F0 '+a.title,{body:a.body,icon:'./icon-192.png',badge:'./icon-192.png',vibrate:[400,200,400],requireInteraction:true,tag:a.key,renotify:true,data:{id:a.id,u:a.u},actions:ACT})}}
if(ch){d.fired=f;await c.put('state',new Response(JSON.stringify(d)))}}
self.addEventListener('periodicsync',e=>{if(e.tag==='ts-check')e.waitUntil(check())});
self.addEventListener('sync',e=>{if(e.tag==='ts-check')e.waitUntil(check())});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting();if(e.data==='check')e.waitUntil(check())});
self.addEventListener('notificationclick',e=>{e.notification.close();const a=e.action||'open',dd=e.notification.data||{},id=dd.id||'',u=dd.u||'';
e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const w=l.find(x=>x.focused)||l.find(x=>x.visibilityState==='visible')||l[0];if(w){w.postMessage({act:a,id,u});return w.focus()}return clients.openWindow('./index.html?act='+a+'&id='+id+'&u='+u)}))});
