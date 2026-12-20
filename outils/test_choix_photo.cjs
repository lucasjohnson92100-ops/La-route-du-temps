// Exécuter avec node outils/test_choix_photo.cjs [chemin vers index.html]
const assert=require('node:assert/strict');
const fs=require('node:fs');
const filename=process.argv[2]||require('node:path').join(__dirname,'../index.html');
const page=fs.readFileSync(filename,'utf8');
assert.equal((page.match(/id="fpFile"/g)||[]).length,1);
assert.ok(!page.includes('fpFallback'));
for(const id of ['fpChoose','fpPaste','fpSnap','fpCopy','fpDrop','fpURL','fpPicker','fpInstall','fpSwitch','fpRotate'])assert.ok(page.includes('id="'+id+'"'));
const part=(start,end)=>{
  const a=page.indexOf(start),b=page.indexOf(end,a);
  assert.ok(a>=0&&b>a);
  return page.slice(a,b);
};
// Tester les gestionnaires du site avec des capacités simulées, sans caméra ni photo privée.
const connect=new Function('$','navigator','document','location','URL','Image',`
  const dlg=$('#fromPhoto'),yes=$('#fpYes'),canvas=$('#fpCanvas'),file=$('#fpFile'),message=$('#fpMessage');
  const source=$('source'),preview=$('#fpPreview'),guidePoints=()=>{};
  const choose=$('#fpChoose'),hint=$('#fpConsentHint');
  const ctx=canvas.getContext('2d');let points=[],cursor=null;
  let closed=false,ticket=0,phase='start';
  ${part('  const warn=text=>{\n    message.textContent=phase', '  const refs=[],pending=[];')}
  ${part('  function agreed(){','  function guidePoints(){')}
  const refs=[],pending=[];
  ${part('  async function nextImage(){','  function point(pt){')}
  ${part('  file.onchange=async()=>{',"  $('#fpUndo').onclick=")}
  return ()=>phase;
`);
const photo={type:'image/webp',size:340000};
function setup(nav={},badImage=false){
  let urls=0;
  const nodes=new Map();
  function find(sel){
    if(!nodes.has(sel))nodes.set(sel,{setAttribute(){},toggleAttribute(){},focus(){},select(){},blur(){},querySelectorAll:()=>[],getContext(){return {drawImage(){},setTransform(){}}}});
    return nodes.get(sel);
  }
  const doc={addEventListener(key,fn){this[key]=fn}};
  find('#fromPhoto').open=true;
  const phase=connect(find,nav,doc,{pathname:'/',origin:'https://test.example',search:'?private=1'},
    class extends URL{static createObjectURL(){urls++;return 'blob:local'} static revokeObjectURL(){urls--}},
    class{removeAttribute(){} set src(value){this.naturalWidth=2400;this.naturalHeight=1200;badImage?this.onerror():this.onload()}});
  return {find,phase,doc,urls:()=>urls,yes:find('#fpYes'),file:find('#fpFile'),choose:find('#fpChoose'),paste:find('#fpPaste'),snap:find('#fpSnap')};
}
async function run(){
  let reads=0,stopped=0,link;const lenses=[];
  const clipboard={async read(){reads++;return [{types:['image/webp'],getType:async()=>photo}]},async writeText(txt){link=txt}};
  const {find,yes,file,choose,paste,snap,phase}=setup({clipboard});
  choose.onclick();await paste.onclick();await snap.onclick();
  assert.equal(reads,0);
  assert.match(find('#fpConsentHint').textContent,/Cochez/);
  yes.checked=true;
  file.onclick();file.oncancel();
  assert.equal(find('#fpManual').hidden,true);
  file.onclick();file.files=[{type:'image/png',size:25*1024*1024}];await file.onchange();
  assert.match(find('#fpHelp').textContent,/24 Mo/);
  file.files=[{type:'image/svg+xml',size:512,name:'fake.jpg'}];await file.onchange();
  assert.match(find('#fpHelp').textContent,/Format/);
  file.files=[{type:'image/jpeg',size:0}];await file.onchange();
  assert.match(find('#fpHelp').textContent,/vide/);
  const unreadable=setup({},true);unreadable.yes.checked=true;
  unreadable.file.files=[{type:'image/heic',size:1000}];await unreadable.file.onchange();
  assert.match(unreadable.find('#fpHelp').textContent,/JPEG/);
  assert.equal(unreadable.urls(),0);assert.equal(unreadable.file.disabled,false);
  await find('#fpCopy').onclick();
  assert.equal(link,'https://test.example/?ouvrir=photo#photo');
  await snap.onclick();assert.match(find('#fpHelp').textContent,/indisponible/);
  await paste.onclick();
  assert.equal(phase(),'align');
  assert.equal(find('#fpCanvas').width,1600);
  const manual=setup({clipboard:{read:async()=>{throw Error('refus')}}});
  manual.yes.checked=true;
  await manual.paste.onclick();
  assert.equal(manual.find('#fpManual').hidden,false);
  await manual.find('#fpCopy').onclick();
  assert.equal(manual.find('#fpURL').hidden,false);
  await manual.find('#fromPhoto').onpaste({preventDefault(){},clipboardData:{items:[{kind:'file',type:'image/webp',getAsFile:()=>photo}]}});
  assert.equal(manual.phase(),'align');
  const gallery=setup();gallery.yes.checked=true;gallery.file.files=[photo];await gallery.file.onchange();
  assert.equal(gallery.phase(),'align');assert.equal(gallery.file.value,'');
  assert.equal(gallery.urls(),0);
  gallery.find('#fpRotate').onclick();
  assert.equal(gallery.find('#fpCanvas').width,800);
  assert.equal(gallery.find('#fpCanvas').height,1600);
  const unnamed=setup();unnamed.yes.checked=true;
  unnamed.file.files=[{name:'portrait.JPG',type:'',size:20*1024*1024}];await unnamed.file.onchange();
  assert.equal(unnamed.phase(),'align');
  const denied=setup({mediaDevices:{async getUserMedia(){throw {name:'NotAllowedError'}}}});
  denied.yes.checked=true;await denied.snap.onclick();
  assert.match(denied.find('#fpHelp').textContent,/bloquée/);assert.equal(denied.phase(),'start');
  const camera=setup({mediaDevices:{async getUserMedia(spec){
    assert.equal(spec.audio,false);lenses.push(spec.video.facingMode);
    return {getTracks:()=>[{stop(){stopped++}}],getVideoTracks:()=>[{}]};
  }}});
  camera.yes.checked=true;
  Object.assign(camera.find('#fpVideo'),{play:async()=>{},videoWidth:1080,videoHeight:1920});
  await camera.snap.onclick();camera.doc.hidden=true;camera.doc.visibilitychange();
  assert.equal(stopped,1);assert.equal(camera.phase(),'start');
  camera.doc.hidden=false;await camera.snap.onclick();await camera.find('#fpSwitch').onclick();
  assert.deepEqual(lenses,['user','user','environment']);
  camera.find('#fpCapture').onclick();
  assert.equal(camera.phase(),'align');assert.equal(stopped,3);
  console.log('Accord, galerie, collage, lien, caméra et arrêt des pistes vérifiés avec des entrées simulées.');
}
run().catch(e=>{console.error(e);process.exitCode=1});

