// node outils/test_groupes.cjs [répertoire du site]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=process.argv[2]||path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read('index.html');
const js=html.split('<script>')[1].split('</script>')[0];
const dlg=html.split('<dialog id="fromPhoto"')[1].split('</dialog>')[0];
assert.doesNotMatch(dlg,/fpStyle|fpFinalStyle|style de (dessin|l’affiche)|<select/i);
assert.doesNotMatch(js.slice(js.indexOf('async function importPhoto'),js.indexOf('function portraitBox')),/Carnet\.create|S\.draw\s*=/);
const doc={addEventListener(){},createElement(type){
  assert.equal(type,'canvas');
  return {getContext(){return new Proxy({},{get:(o,k)=>o[k]||(()=>{})})},
    toBlob(done){done(new Blob(['crop'+this.width+'x'+this.height],{type:'image/jpeg'}))}};
}};
const d=read('dossier.js').replace('return {open,url,key,','return {portraitPack,install,open,url,key,');
const api=new Function('document','fetch',read('carnet.js')+read('reperage.js')+read('archive.js')+d+
  js.split('const expandedSections')[0]+';return {Reperage,Dossier,ArchiveRDT,blank,newPerson}')(
  doc,async url=>({ok:true,blob:async()=>new Blob([fs.readFileSync(path.join(root,url))])}));
const {Reperage:R,Dossier:D,ArchiveRDT:zip}=api;
const s={...api.blank(),contact:'à garder privé',title:'jamais transmis',events:[{title:'hors lot'}]};
const one=api.newPerson({name:'Anna',cat:'Adulte'}),two=api.newPerson({name:'Tom',cat:'Adulte'}),other=api.newPerson({name:'Hors lot',cat:'Adulte'});
s.people=[other,one,two];
for(const person of s.people)person.name=person.a.name;
const v1={image:{raw:'photo originale'},marks:new Map()},v2={marks:new Map()},refs=[v1,v2];
const pts=x=>[{x:x+60,y:90},{x,y:90},{x:x+30,y:151}];
R.mark(v1,one,pts(50));
assert.throws(()=>R.mark(v1,two,pts(51)),/déjà/);
assert.throws(()=>R.mark(v1,two,[{x:1,y:1},{x:2,y:2},{x:2,y:3}]),/visage/);
R.mark(v1,two,pts(370));
R.mark(v2,one,pts(250));
assert.equal(R.viewsFor(refs,one).length,2);
assert.equal(R.viewsFor(refs,two).length,1);
assert.deepEqual(R.viewsFor(refs,other),[]);
async function run(){
  const batch=await R.prepare(refs,s.people);
  assert.equal(batch.length,2);
  for(const {person,sources} of batch){
    D.attach(person,sources);
    assert.ok(!JSON.stringify(person).includes('sources'));
  }
  D.attach(other,[new Blob(['ne pas exporter'],{type:'image/jpeg'})]);
  for(const draw of ['crayon','trait','aquarelle','enfant','bd','carte']){
    s.draw=draw;
    const files=await zip.open(await D.portraitPack(s,[one,two]));
    const out=async f=>(await files.get(f)()).text();
    const meta=JSON.parse(await out('portraits.json'));
    assert.equal(meta.draw,draw);
    assert.equal(meta.sample,'style/'+draw+'.webp');
    assert.deepEqual(meta.people.map(p=>[p.code,p.name,p.photos.length]),[['P02','Anna',2],['P03','Tom',1]]);
    for(const entry of meta.people)for(const f of entry.photos)assert.equal(await out(f),'crop720x840');
    const text=await out('CONSIGNES.txt');
    assert.match(text,/P03.png — Tom/);assert.match(text,/Redessine de zéro/);
    assert.doesNotMatch(text+JSON.stringify(meta),/Hors lot|jamais transmis|à garder privé/);
    assert.equal(files.size,6);
  }
  D.forget(one);assert.equal(D.count(one),0);assert.equal(D.count(two),1);
  await assert.rejects(D.portraitPack(s,[one]));
  console.log('Repérage de groupe, personne absente, doublons, recadrages isolés et six directions artistiques vérifiés.');
}
run().catch(e=>{console.error(e);process.exitCode=1});
