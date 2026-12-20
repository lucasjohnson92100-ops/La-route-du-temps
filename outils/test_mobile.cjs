// node outils/test_mobile.cjs [répertoire du site]
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=process.argv[2]||path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const manifest=JSON.parse(read('manifest.webmanifest'));
assert.equal(manifest.display,'standalone');
assert.equal(manifest.scope,'./');
assert.equal(manifest.start_url,'./');
for(const [file,size] of [['assets/apple-touch-icon.png',180],...manifest.icons.map(icon=>[icon.src,parseInt(icon.sizes)])]){
  const png=fs.readFileSync(path.join(root,file));
  assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);
}
for(const page of ['index.html','precommande.html']){
  const html=read(page);
  assert.match(html,/rel="manifest" href="manifest.webmanifest" crossorigin="use-credentials"/);
  assert.match(html,/rel="apple-touch-icon"/);
}
const html=read('index.html');
const origin='https://test.example';
function boot(ua,app=false,embedded=false){
  const events={},nodes={};
  function el(id){
    assert.ok(html.includes('id="'+id+'"'),id);
    return nodes[id]??={open:false,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}};
  }
  const doc={getElementById:el,documentElement:{classList:{toggle(){}}},querySelectorAll:()=>[el('fpInstall')],querySelector:()=>null};
  const location=new URL('/?ouvrir=installer&projet=privé',origin);
  const win={isSecureContext:true,addEventListener(key,fn){events[key]=fn}};
  win.self=win;win.top=embedded?{}:win;
  let sw,copied,imports=0;
  const navigator={userAgent:ua,serviceWorker:{register:async url=>{sw=url}},clipboard:{writeText:async url=>{copied=url}}};
  new Function('document','location','window','navigator','matchMedia','importPhoto',read('mobile.js'))(doc,location,win,navigator,()=>({matches:app}),()=>imports++);
  return {el,events,sw,copied:()=>copied,imports:()=>imports};
}
async function run(){
  const chat=boot('Android; wv) ChatGPT',false,true);
  assert.equal(chat.sw,undefined);
  assert.ok(chat.el('installDialog').open&&chat.el('installBrowser').open);
  await chat.el('installCopy').onclick();
  assert.equal(chat.copied(),origin+'/?ouvrir=installer#installer');
  chat.el('installPhoto').onclick();
  assert.equal(chat.imports(),1);assert.equal(chat.el('installDialog').open,false);
  const ios=boot('iPhone Safari',true);
  assert.equal(ios.el('quickPhoto').hidden,false);assert.equal(ios.el('fpInstall').hidden,true);
  assert.equal(ios.el('installDialog').open,false);ios.el('quickPhoto').onclick();assert.equal(ios.imports(),1);
  const mobile=boot('Android Chrome');assert.equal(mobile.sw,'./sw.js');
  const app=mobile.el('installPrompt');let calls=0;
  assert.equal(app.hidden,true);
  mobile.events.beforeinstallprompt({preventDefault(){},async prompt(){calls++},userChoice:Promise.resolve({outcome:'dismissed'})});
  assert.equal(app.hidden,false);await app.onclick();await app.onclick();
  assert.equal(calls,1);assert.equal(app.hidden,true);assert.equal(mobile.el('installDialog').open,true);
  mobile.events.appinstalled();assert.equal(mobile.el('installDialog').open,false);
  let onFetch;
  const worker={location:{origin},addEventListener(name,fn){if(name==='fetch')onFetch=fn}};
  new Function('self','fetch',read('sw.js'))(worker,async req=>{
    if(req.url.endsWith('offline'))throw Error();
    return new Response('Privé',{status:401});
  });
  const invoke=(url,method='GET',mode='navigate')=>{
    let response;
    onFetch({request:{url,method,mode},respondWith(p){response=p}});
    return response;
  };
  assert.equal(invoke(origin+'/api/order','POST'),undefined);
  assert.equal(invoke(origin+'/assets/logo.png','GET','no-cors'),undefined);
  assert.equal(invoke('https://other.example/'),undefined);
  assert.equal((await invoke(origin+'/')).status,401);
  const offline=await invoke(origin+'/?offline');
  assert.equal(offline.status,503);assert.equal(offline.headers.get('Cache-Control'),'no-store');
  assert.match(await offline.text(),/Connexion indisponible/);
  console.log('Manifeste, icônes, liens, installation simulée et comportement réseau vérifiés.');
}
run().catch(e=>{console.error(e);process.exitCode=1});
