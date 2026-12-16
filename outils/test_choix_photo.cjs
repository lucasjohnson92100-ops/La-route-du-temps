// Exécuter avec node outils/test_choix_photo.cjs [chemin vers index.html]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = process.argv[2] || require('node:path').join(__dirname, '../index.html');
const page = fs.readFileSync(path,'utf8');
assert.match(page, /<button [^>]*id="fpChoose"[^>]*>Choisir une photo<\/button>/);
assert.match(page, /<input type="file" id="fpFile" accept="image\/\*" disabled>/);
const part = (from,to)=>page.slice(page.indexOf(from),page.indexOf(to,page.indexOf(from)));
// Isoler les gestionnaires et simuler le sélecteur système et le décodage.
const connect=new Function('controls',`
  const {yes,choose,hint,file,dlg,fallback,canvas,source,FileReader,Image}=controls;
  let phase='start',closed=false,ticket=0;
  const warn=text=>controls.message=text;
  const show=name=>controls.step=phase=name;
  const reset=()=>{},guidePoints=()=>{};
  ${part('  function agreed(){','  function guidePoints(){')}
  ${part('  file.onchange=async()=>{','  $(\'#fpUndo\').onclick=')}
`);
async function run(){
  let clicked=0,picked=0,decoded=0;
  const yes={checked:false,setAttribute(){},focus(){}};
  const file={disabled:true,click(){clicked++},showPicker(){picked++}};
  const controls={yes,file,hint:{},choose:{focus(){}},dlg:{open:true},fallback:{hidden:true},
    canvas:{},source:{getContext:()=>({drawImage(){decoded++}})},
    FileReader:class{readAsDataURL(){this.result='data:image/png;base64,test';this.onload()}},
    Image:class{async decode(){this.naturalWidth=2400;this.naturalHeight=1200}}};
  connect(controls);
  const {choose,fallback}=controls;
  choose.onclick();
  assert.equal(picked+clicked,0);
  assert.match(controls.hint.textContent,/Cochez/);
  yes.checked=true;
  choose.onclick();
  assert.equal(picked,1);
  assert.equal(file.disabled,false);
  file.oncancel();
  assert.equal(fallback.hidden,false);
  file.showPicker=()=>{throw Error('Sélecteur inaccessible')};
  choose.onclick();
  assert.equal(clicked,1);
  delete file.showPicker;
  choose.onclick();
  assert.equal(clicked,2);
  file.files=[{type:'image/png',size:13*1024*1024}];
  await file.onchange();
  assert.match(controls.message,/12 Mo/);
  assert.equal(decoded,0);
  file.files=[{type:'image/webp',size:340000}];
  await file.onchange();
  assert.equal(controls.step,'align');
  assert.equal(controls.canvas.width,1600);
  assert.equal(decoded,1);
  assert.equal(file.value,'');
  assert.equal(choose.disabled,false);
  console.log('Accord, ouverture, annulation, accès de secours et passage au cadrage vérifiés.');
}
run().catch(e=>{console.error(e);process.exitCode=1});
