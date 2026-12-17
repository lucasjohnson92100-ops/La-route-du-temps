// Exécuter avec node outils/test_choix_photo.cjs [chemin vers index.html]
const assert=require('node:assert/strict');
const fs=require('node:fs');
const filename=process.argv[2]||require('node:path').join(__dirname,'../index.html');
const page=fs.readFileSync(filename,'utf8');
assert.equal((page.match(/id="fpFile"/g)||[]).length,1);
assert.ok(!page.includes('fpFallback'));
for(const id of ['fpChoose','fpPaste','fpSnap','fpCopy','fpDrop','fpURL'])assert.ok(page.includes('id="'+id+'"'));
const part=(start,end)=>{
  const a=page.indexOf(start),b=page.indexOf(end,a);
  assert.ok(a>=0&&b>a);
  return page.slice(a,b);
};
// Tester les gestionnaires du site avec des capacités simulées, sans caméra ni photo privée.
const connect=new Function('$','navigator','document','location','FileReader','Image',`
  const dlg=$('#fromPhoto'),yes=$('#fpYes'),canvas=$('#fpCanvas'),file=$('#fpFile'),message=$('#fpMessage');
  const source=$('source'),preview=$('#fpPreview'),guidePoints=()=>{};
  const choose=$('#fpChoose'),hint=$('#fpConsentHint');
  let closed=false,ticket=0,phase='start';
  ${part('  const warn=text=>{\n    message.textContent=phase', '  function forget(){')}
  ${part('  function agreed(){','  function guidePoints(){')}
  ${part('  file.onchange=async()=>{',"  $('#fpUndo').onclick=")}
  return ()=>phase;
`);
const photo={type:'image/webp',size:340000};
function setup(nav={}){
  const nodes=new Map();
  function find(sel){
    if(!nodes.has(sel))nodes.set(sel,{setAttribute(){},focus(){},select(){},blur(){},querySelectorAll:()=>[],getContext(){return {drawImage(){},setTransform(){}}}});
    return nodes.get(sel);
  }
  const doc={addEventListener(key,fn){this[key]=fn}};
  find('#fromPhoto').open=true;
  const phase=connect(find,nav,doc,{pathname:'/',origin:'https://test.example',search:'?private=1'},
    class{readAsDataURL(){this.result='data:image/png;base64,test';this.onload()}},
    class{async decode(){this.naturalWidth=2400;this.naturalHeight=1200}});
  return {find,phase,doc,yes:find('#fpYes'),file:find('#fpFile'),choose:find('#fpChoose'),paste:find('#fpPaste'),snap:find('#fpSnap')};
}
async function run(){
  let clicked=0,picked=0,reads=0,stopped=0,link;
  const clipboard={async read(){reads++;return [{types:['image/webp'],getType:async()=>photo}]},async writeText(txt){link=txt}};
  const {find,yes,file,choose,paste,snap,phase}=setup({clipboard});
  file.showPicker=()=>picked++;file.click=()=>clicked++;
  choose.onclick();await paste.onclick();await snap.onclick();
  assert.equal(picked+clicked+reads,0);
  assert.match(find('#fpConsentHint').textContent,/Cochez/);
  yes.checked=true;
  choose.onclick();assert.equal(picked,1);file.oncancel();
  assert.equal(find('#fpManual').hidden,false);
  file.showPicker=()=>{throw Error()};
  choose.onclick();assert.equal(clicked,1);
  delete file.showPicker;
  choose.onclick();assert.equal(clicked,2);
  file.files=[{type:'image/png',size:13*1024*1024}];await file.onchange();
  assert.match(find('#fpHelp').textContent,/12 Mo/);
  await find('#fpCopy').onclick();
  assert.equal(link,'https://test.example/?v=21#photo');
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
  const camera=setup({mediaDevices:{async getUserMedia(spec){
    assert.equal(spec.audio,false);
    return {getTracks:()=>[{stop(){stopped++}}],getVideoTracks:()=>[{}]};
  }}});
  camera.yes.checked=true;
  Object.assign(camera.find('#fpVideo'),{play:async()=>{},videoWidth:1080,videoHeight:1920});
  await camera.snap.onclick();camera.doc.hidden=true;camera.doc.visibilitychange();
  assert.equal(stopped,1);assert.equal(camera.phase(),'start');
  camera.doc.hidden=false;await camera.snap.onclick();camera.find('#fpCapture').onclick();
  assert.equal(camera.phase(),'align');assert.equal(stopped,2);
  console.log('Accord, galerie, collage, lien, caméra et arrêt des pistes vérifiés avec des entrées simulées.');
}
run().catch(e=>{console.error(e);process.exitCode=1});

