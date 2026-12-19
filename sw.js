// Cache only the public application shell under this worker's scope.
const PREFIX='truck-profit-', CACHE=PREFIX+'v15';
const base=self.registration.scope;
const files=['index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
const keyFor=url=>new URL(url,base).href;
const allowed=new Set(files.map(keyFor));
const usable=r=>r.ok&&r.type==='basic'&&!r.redirected&&!/private|no-store/i.test(r.headers.get('cache-control')||'');
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  async function save(file){
    const url=keyFor(file),res=await fetch(url,{cache:'reload',credentials:'omit'});
    if(!usable(res)||file==='index.html'&&!/text\/html/i.test(res.headers.get('content-type')))throw Error('Shell unavailable');
    await cache.put(url,res);
  }
  await save(files[0]);
  await Promise.allSettled(files.slice(1).map(save));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(/^truck-profit-v([0-9]|1[0-4])$/.test(key))await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const r=event.request;
  if(r.method!=='GET'||r.headers.has('authorization'))return;
  const url=new URL(r.url);
  url.search='';url.hash='';
  const key=url.href===base?keyFor('index.html'):url.href;
  if(!allowed.has(key))return;
  event.respondWith((async()=>{
    try{return await fetch(r)}
    catch(e){return (await (await caches.open(CACHE)).match(key))||Response.error()}
  })());
});
