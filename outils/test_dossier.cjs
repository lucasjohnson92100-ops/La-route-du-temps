// Exécuter avec node outils/test_dossier.cjs [répertoire du site]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=process.argv[2]||path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const js=read('index.html').split('<script>')[1].split('</script>')[0];
const slice=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b,js.indexOf(a)));
const code=read('toiles.js')+js.split('const expandedSections')[0]+
  slice('function memoryArt(', 'const STEPS =')+
  slice('const specialScenes = {', 'function aiHTML(');
const jpeg=new Blob(['identifying bytes'],{type:'image/jpeg'});
const webp=new Blob(['artwork'],{type:'image/webp'});
const store=new Map(),storage={
  get:id=>store.get(id),put:(value,id)=>store.set(id,value),delete:id=>store.delete(id)
};
const mock={db:async cb=>cb(storage),get:id=>store.get(id),url:()=>''};
const d=read('dossier.js').replace('return {open,url,key,','return {build,unpack,install,ready,assemble,open,url,key,');
const api=new Function('Carnet','document','fetch',read('archive.js')+d+code+
  ';return {Dossier,ArchiveRDT,blank,newPerson,poster,artURL,memoryArt}')(mock,{addEventListener(){}},async url=>({ok:true,blob:async()=>new Blob([fs.readFileSync(path.join(root,url))])}));
const {Dossier:D,ArchiveRDT:zip}=api;
const s={...api.blank(),occ:'autre',names:'Camille',title:'Été & mer',start:'2025-01-01',end:'2025-12-31',contact:'secret'};
const p=api.newPerson({name:'Camille',cat:'Adulte'});
s.people=[p];
s.events=[2,1].map(i=>({id:'e'+i,title:'Plage '+i,date:'2025-06-0'+i,people:[p.id],icon:'ship',a:{},els:[{k:'sign',a:{text:'Nice'}}]}));
const run=async()=>{
  for(const style of ['carte','trait','aquarelle','bd','enfant','crayon']){
    s.draw=style;
    const out=await D.build(s),entries=await zip.open(out);
    const json=await (await entries.get('projet.json')()).text();
    const m=JSON.parse(json);
    assert.equal(m.draw,style);assert.equal(m.events[0].title,'Plage 1');
    assert.deepEqual(m.events[1].people,['P01']);
    assert.ok(!json.includes('secret'));
    const txt=await (await entries.get('CONSIGNES.txt')()).text();
    for(const word of ['P01.png','S01.png','S02.png','Nice','Été & mer'])assert.ok(txt.includes(word));
    const other=await D.unpack(out);
    assert.ok(D.ready(other));assert.ok(entries.has('style/'+style+'.webp'));
    const {sample,...content}=m;assert.equal(sample,'style/'+style+'.webp');
    assert.deepEqual(D.assemble(other).m,content);
    if(process.env.RDT_ZIP_TEST)fs.writeFileSync(process.env.RDT_ZIP_TEST,new Uint8Array(await out.arrayBuffer()));
  }
  p.photos=[{ref:'art-123'}];p.consent=true;
  store.set('art-123',{files:{crayon:webp},sources:[jpeg,jpeg]});
  const plain=await D.build(s),full=await D.build(s,true);
  assert.equal((await plain.text()).includes('identifying bytes'),false);
  assert.equal((await full.text()).includes('identifying bytes'),true);
  assert.deepEqual([...(await zip.open(full)).keys()].filter(k=>k.startsWith('photos/')),['photos/P01-01.jpg','photos/P01-02.jpg']);
  const e=s.events[0];D.install(p,s.draw,webp);D.install(e,s.draw,webp);
  const a=api.artURL(p,s.draw),b=D.url(e,s.draw);
  assert.ok(a&&b&&a!==b);
  for(const format of ['30x40','route','toise']){
    const svg=api.poster({...s,format});
    assert.ok(svg.includes(a)&&svg.includes(b));
  }
  assert.ok(!D.url(e,'bd'));
  const all=await zip.open(await D.build(s));
  assert.ok(all.has('dessins/S02.webp')&&all.has('dessins/P01.webp'));
  await D.save(s);
  assert.ok(!JSON.stringify([...store.get(D.key(s))]).includes('sources'));
  const draft=structuredClone(s);
  await D.restore(draft,D.key(s));assert.ok(D.url(draft.events[0],s.draw));
  s.format='route';
  D.install(s,s.draw,webp);
  const plate=D.url(s,s.draw);
  assert.ok(plate&&api.poster(s).includes(plate));
  assert.ok(!api.poster(s).includes(b));
  const packet=await zip.open(await D.build(s));
  assert.ok(packet.has('dessins/R01.webp'));
  assert.ok((await (await packet.get('CONSIGNES.txt')()).text()).includes('R01.png'));
  await D.save(s);
  const again=structuredClone(s);
  await D.restore(again,D.key(s));assert.ok(D.url(again,s.draw));
  assert.ok(!D.url(again,'bd'));
  again.events[1].title='Autre lieu';assert.ok(!D.url(again,s.draw));
  D.clearScenes(s,p);assert.ok(!D.url(s,s.draw));
  D.install(e,s.draw,webp);
  e.title='Mis à jour';assert.ok(!D.url(e,s.draw));
  await D.remove(D.key(s));assert.ok(!store.has(D.key(s)));
  e.date='';await assert.rejects(D.build(s));
  const corrupted=new Uint8Array(await plain.arrayBuffer());corrupted[54]^=1;
  await assert.rejects(async()=>{for(const open of (await zip.open(new Blob([corrupted]))).values())await open()});
  await assert.rejects(zip.open(await zip.create(new Map([['../hors-dossier','x']]))));
  await assert.rejects(D.unpack(await zip.create(new Map([['projet.json','{"version":"invalide"}']]))));
  console.log('Six styles, ZIP, consentement, confidentialité, restitution, brouillon et trois formats vérifiés.');
};
run().catch(e=>{console.error(e);process.exitCode=1});
