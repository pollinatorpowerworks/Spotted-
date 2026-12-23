const cacheName='spotted-v27'
const assets=['/app.js','/spotted.svg','/ppw.svg','/favicon.ico','/favicon.svg','/favicon.png','/apple-touch-icon.png']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 const page=await fetch('/')
 if(!page.ok)throw Error('Could not load the game')
 if((await page.clone().text()).includes('data-api="/api/game"'))await cache.addAll(assets)
 await cache.put('/',page)
})()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=='GET'||url.origin!==self.location.origin)return
 const path=e.request.mode==='navigate'?'/':url.pathname
 if(path!=='/'&&!assets.includes(path))return
 e.respondWith(fetch(e.request).catch(async()=> (await caches.open(cacheName)).match(path)))
})
