// Guarda la guía completa en el teléfono para usarla sin internet.
const V='salinitas-v3';
const TODO=['./','./index.html','./estilos.css','./app.js','./mapa.js','./rutas.js','./gps.js','./familia.js','./gps.json','./agenda.js','./buscar.js','./util.js','./iconos.js','./lugares.json','./senderos.json','./eventos.json','./mapa-dia.svg','./mapa-noche.svg','./figtree.woff2','./bricolage.woff2','./manifest.webmanifest','./icono.svg','./icono-192.png','./icono-512.png','./icono-maskable.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(TODO.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('salinitas-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const guardar=async(r,q)=>{if(r&&r.ok){const c=await caches.open(V);await c.put(q,r.clone())}return r};
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const q=e.request.mode==='navigate'?'./index.html':u.origin+u.pathname;
  const red=()=>fetch(e.request.mode==='navigate'?q:e.request,{cache:'no-cache'}).then(r=>guardar(r,q));
  if(u.pathname.endsWith('.json')){ // datos: primero internet, con espera corta; si falla, lo guardado
    e.respondWith((async()=>{const g=await caches.match(q),n=red();n.catch(()=>{});if(!g)return n;return Promise.race([n.then(r=>r.ok?r:g).catch(()=>g),new Promise(r=>setTimeout(()=>r(g),2500))])})());
  }else{ // resto: lo guardado al instante y se renueva por detrás
    e.respondWith((async()=>{const g=await caches.match(q),n=red();if(g){e.waitUntil(n.catch(()=>{}));return g}return n})());
  }
});
