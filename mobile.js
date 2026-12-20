// L’invite d’installation n’est disponible que sur certains navigateurs.
(()=>{
  const byId=id=>document.getElementById(id);
  const dlg=byId('installDialog');
  if(!dlg)return;
  const standalone=matchMedia('(display-mode: standalone)');
  const native=byId('installPrompt'),info=byId('installNotice'),box=byId('installBrowser');
  const field=byId('installURL'),copy=byId('installCopy'),shortcut=byId('installPhoto');
  const ua=navigator.userAgent;
  const device=/Android/i.test(ua)?'android':/iPad|iPhone|iPod/.test(ua)||(/Mac/.test(ua)&&navigator.maxTouchPoints>1)?'apple':'desktop';
  const embedded=window.self!==window.top||/ChatGPT|; wv\)|GSA\/|FBAV|Instagram/i.test(ua)||
    (device==='apple'&&!/Safari|CriOS|FxiOS|EdgiOS/.test(ua));
  const link=new URL('./',location.href);
  link.search='?ouvrir=installer';link.hash='installer';
  field.value=link.href;
  let promptEvent=null,installed=standalone.matches||navigator.standalone===true;
  function select(key){
    for(const button of dlg.querySelectorAll('[data-system]'))button.setAttribute('aria-pressed',String(button.dataset.system===key));
    for(const guide of dlg.querySelectorAll('[data-guide]'))guide.hidden=guide.dataset.guide!==key;
  }
  for(const button of dlg.querySelectorAll('[data-system]'))button.onclick=()=>select(button.dataset.system);
  function paint(){
    document.documentElement.classList.toggle('is-installed',installed);
    for(const b of document.querySelectorAll('[data-install]'))b.hidden=installed;
    native.hidden=installed||!promptEvent;
    box.hidden=installed||(!embedded&&!native.hidden);
    byId('quickPhoto').hidden=!installed;
    if(installed&&dlg.open)dlg.close();
  }
  function showInstaller(){
    if(installed||dlg.open)return;
    select(device);
    box.open=embedded;dlg.scrollTop=0;
    field.hidden=true;info.textContent='';
    shortcut.hidden=!!document.querySelector('dialog[open]');
    paint();dlg.showModal();
  }
  byId('closeInstall').onclick=()=>dlg.close();
  for(const b of document.querySelectorAll('[data-install]'))b.onclick=showInstaller;
  copy.onclick=async()=>{
    field.hidden=false;
    info.textContent='Appui long sur le lien pour le copier.';
    try{
      await navigator.clipboard.writeText(field.value);
      field.hidden=true;info.textContent='Lien copié. Collez-le dans votre navigateur.';
    }catch{field.focus();field.select()}
  };
  field.onclick=()=>field.select();
  native.onclick=async()=>{
    const event=promptEvent;
    if(!event)return;
    promptEvent=null;
    native.disabled=true;
    try{
      await event.prompt();
      const result=await event.userChoice;
      if(result?.outcome==='accepted')dlg.close();
    }catch{info.textContent='Utilisez les instructions ci-dessous.'}
    finally{native.disabled=false;paint()}
  };
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();promptEvent=event;paint();
  });
  window.addEventListener('appinstalled',()=>{installed=true;promptEvent=null;paint()});
  standalone.addEventListener?.('change',()=>{installed=standalone.matches||navigator.standalone===true;paint()});
  const photo=()=>{
    if(dlg.open)dlg.close();
    if(!document.querySelector('dialog[open]'))importPhoto();
  };
  byId('quickPhoto').onclick=shortcut.onclick=photo;
  const route=()=>{
    if(location.hash==='#installer'||(!location.hash&&new URLSearchParams(location.search).get('ouvrir')==='installer'))showInstaller();
  };
  paint();route();
  window.addEventListener('hashchange',route);
  if('serviceWorker' in navigator&&window.isSecureContext&&window.top===window.self){
    navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{});
  }
})();
