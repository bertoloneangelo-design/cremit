/* Mimmo: aggiunge alla pagina le intestazioni COOP e COEP, che GitHub Pages non permette di impostare.
   Servono per usare più thread nel calcolo del modello reale. Non salva nulla e non modifica i contenuti. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.cache==='only-if-cached'&&r.mode!=='same-origin')return;
  if(new URL(r.url).origin!==self.location.origin)return;
  e.respondWith(fetch(r).then(res=>{
    if(!res||res.status===0||res.type==='opaqueredirect')return res;
    const h=new Headers(res.headers);
    h.set('Cross-Origin-Opener-Policy','same-origin');
    h.set('Cross-Origin-Embedder-Policy','require-corp');
    h.set('Cross-Origin-Resource-Policy','same-origin');
    return new Response(res.body,{status:res.status,statusText:res.statusText,headers:h});
  }));
});
