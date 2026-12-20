// En ligne, laisser le site privé vérifier la session à chaque navigation.
// Aucun cache de page protégée, d’image, de brouillon ou de réponse API.
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||request.mode!=='navigate')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin||!['/','/index.html','/precommande.html'].includes(url.pathname))return;
  event.respondWith(fetch(request).catch(()=>new Response(`<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>La Route du Temps</title><style>
body{background:#f4faf9;color:#103e46;margin:auto;max-width:26rem;padding:15vh 1.5rem;font:1rem/1.5 system-ui}
h1{font:2rem Georgia}a{display:inline-block;background:#006565;color:white;padding:.8rem 1.3rem;border-radius:12px}
</style></head><body><h1>La Route du Temps</h1>
<p>Connexion indisponible. Reconnectez-vous pour ouvrir votre atelier.</p>
<a href="">Réessayer</a></body></html>`,{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});
