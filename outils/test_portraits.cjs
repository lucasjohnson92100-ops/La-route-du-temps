// Exécuter avec node outils/test_portraits.cjs [chemin vers index.html]
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = process.argv[2] || require('node:path').join(__dirname, '../index.html');
const js = fs.readFileSync(path,'utf8').split('<script>')[1].split('</script>')[0];
new Function(js);
const api = new Function(js.split('const expandedSections')[0] +
  'return {canUsePhoto,PQ,DRAW,CATS,S,newPerson,portraitDrawing,optionDrawing,personDesc,pa,personBody,choicesFor,selectCollection,STYLIST,BABY_STYLES,outfitFamily,collections,currentSet};')();
const {PQ,DRAW,CATS,S,newPerson,portraitDrawing,optionDrawing,personDesc,pa} = api;
const questions = PQ.filter(q=>q.options || q.palette || q.colors);
const values = q=>q.options || q.colors || Object.keys(q.palette);
// Les attributs sont les données effectivement reçues par le compositeur, quel que soit le cadrage.
const layers = svg=>[...svg.matchAll(/data-atelier="([^"]*)"/g)].map(m=>JSON.parse(m[1].replaceAll('&quot;','"').replaceAll('&#39;',"'")));
const subject=newPerson({name:'Prénom privé',description:'Femme de 35 ans, cheveux roux et bouclés, lunettes rondes dorées, nez retroussé, yeux verts en amande, sourire discret, pull vert.'});
assert.equal(pa(subject).top,'vert');
for(const style of Object.keys(DRAW)){
  const [head]=layers(portraitDrawing(subject,'head',false,style));
  assert.deepEqual(head,layers(portraitDrawing(subject,'body',false,style))[0]);
  const expected={style,age:'adulte',sex:'f',hairstyle:'Bouclés',haircolor:'roux',frames:'Doré',glasses:'Rondes',eyes:'vert',eyeShape:'En amande',nose:'Retroussé',expression:'Sourire discret'};
  for(const [k,v] of Object.entries(expected))assert.equal(head[k],v,k);
  for(const k of ['name','description','birth','notes'])assert.ok(!(k in head));
  const child=newPerson({cat:'Bébé',sex:'Masculin',haircolor:'blond'});
  const carrying=api.personBody(subject,'adulte','example-','#101010','#ffffff',{style,carry:child});
  const [parent,baby]=layers(carrying);
  assert.deepEqual(parent,head);
  assert.equal(baby.age,'bebe');
  assert.equal(baby.haircolor,'blond');
  assert.equal(baby.style,style);
}
subject.a.nose='Fin';
assert.equal(layers(portraitDrawing(subject,'head'))[0].nose,'Fin');
let renders = 0;
function check(svg,key) {
  assert.doesNotMatch(svg,/NaN|undefined|Infinity/,key);
  assert.ok(svg.includes('data-portrait-style="'+S.draw+'"'),key);
  const [head]=layers(svg);
  assert.equal(head.style,S.draw);
  assert.ok(CATS[head.age]);
  assert.match(svg,/<image data-head=/);
  assert.equal((svg.match(/<g[ >]/g)||[]).length,(svg.match(/<\/g>/g)||[]).length,key);
  const ids = new Set([...svg.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]));
  for (const [,id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.has(id),id);
  renders++;
}
assert.equal(pa(newPerson({description:'un homme qui rit aux éclats'})).expression,'Rire');
for (S.draw of Object.keys(DRAW)) {
  for (const q of questions) {
    const found = new Set();
    for (const v of values(q)) {
      const p = newPerson({...(q.id==='romper'?{cat:'Bébé'}:{}),[q.id]:v});
      const svg = portraitDrawing(p,'body');
      check(svg,q.id+v);
      found.add(svg.replace(/look[0-9]+-/g,'look-'));
      if(q.vis) check(optionDrawing(p,q,v),q.id+v);
    }
    if (S.draw==='carte') assert.equal(found.size,values(q).length,q.id);
  }
  for(const cat of Object.values(CATS)) {
    for(let i=0;i<80;i++) {
      const a={cat};
      for(const q of questions) if(q.id!=='cat') {
        const opts=values(q);
        a[q.id]=opts[(i*17+q.id.length)%opts.length];
      }
      const p=newPerson(a);
      for(const view of ['head','body']) check(portraitDrawing(p,view),JSON.stringify(a));
      personDesc(p,new Date().toISOString().slice(0,10));
    }
    const hair=questions.find(q=>q.id==='hairstyle');
    for(const hairstyle of hair.options) for(const accessory of questions.find(q=>q.id==='accessory').options) {
      check(portraitDrawing(newPerson({cat,hairstyle,accessory}),'head'),hairstyle+accessory);
    }
  }
}
console.log(renders,'rendus vérifiés pour',questions.reduce((n,q)=>n+values(q).length,0),'valeurs');
// Non-régression de l'atelier en pied. Vérifier les deux clés de cache, et
// non seulement le dessin de secours qui utilise les mêmes réglages.
const outfitOf=svg=>JSON.parse(svg.match(/data-suit="([^"]*)"/)[1].replaceAll('&quot;','"'));
const alex=newPerson({name:'Test privé',description:'Homme athlétique, épaules larges, jambes longues, visage en cœur, menton pointu, joues pleines, dégradé bouclé, mèches cuivrées, col roulé marron, pantalon rouge, bottes crème et montre.'});
for(const style of Object.keys(DRAW)){
  const svg=portraitDrawing(alex,'body',false,style);
  const [head]=layers(svg), suit=outfitOf(svg);
  for(const [key,value] of Object.entries({style,face:'En cœur',chin:'Pointu',cheeks:'Pleines',hairstyle:'Dégradé bouclé',highlights:'Cuivre'}))assert.equal(head[key],value,key);
  for(const [key,value] of Object.entries({style,build:'Athlétique',legs:'Longues',shoulders:'Larges',shirt:1,pants:0,foot:2,shoes:'#ecc88a',jewel:'Montre'}))assert.equal(suit[key],value,key);
  assert.deepEqual(suit,outfitOf(portraitDrawing(alex,'head',false,style)));
  assert.equal(head.skin,suit.skin);
  assert.doesNotMatch(JSON.stringify(suit),/privé|description/);
}
for(const id of ['waist','hips','legs','shoulders','pattern','build','volume','parting','highlights','face','chin','cheeks','hairstyle','hatcolor']){
  const opts=values(PQ.find(q=>q.id===id));
  const keys=opts.map(value=>{
    const svg=portraitDrawing(newPerson({accessory:'Bonnet',[id]:value}),'body');
    return JSON.stringify([layers(svg),outfitOf(svg)]);
  });
  assert.equal(new Set(keys).size,opts.length,id);
}
const {choicesFor,selectCollection,STYLIST,BABY_STYLES,outfitFamily,collections,currentSet}=api;
for(const [id,count] of [['hairstyle',37],['topkind',32],['outfit',14],['shoes',8],['romper',4]]){
  const q=PQ.find(q=>q.id===id);
  const a=newPerson({sex:'Féminin'}),b=newPerson({sex:'Masculin'}),p=newPerson();
  const f=choicesFor(a,q),m=choicesFor(b,q);
  assert.equal(choicesFor(p,q).length,count);
  assert.deepEqual(new Set(f.concat(m)),new Set(q.options));
  collections.set(p,'u');
  assert.deepEqual(new Set(choicesFor(p,q)),new Set(f.filter(o=>m.includes(o))));
  collections.set(b,'n');
  assert.equal(choicesFor(b,q).length,count);
}
assert.equal(STYLIST.length,31);
assert.equal(BABY_STYLES.length,8);
for(const looks of [STYLIST,BABY_STYLES]){
  assert.equal(new Set(looks.map(x=>x.label)).size,looks.length);
  for(const look of looks){
    const p=newPerson(look.a);
    assert.equal(currentSet(looks,pa(p)),look.label);
    for(const [key,val] of Object.entries(look.a)){
      const q=PQ.find(field=>field.id===key);
      assert.ok(values(q).includes(val),key+' '+val);
    }
    for(const group of ['f','m','u','n']){
      const visible=selectCollection(looks,group,outfitFamily).includes(look);
      assert.equal(visible,group==='n'||group===outfitFamily(look)||outfitFamily(look)==='u');
    }
  }
}

// Le portrait de session suit le personnage, sans dépendre de sa tenue.
// Les scènes de jeunesse, les autres personnes et les brouillons n'en héritent pas.
const imported=newPerson({cat:'Adulte',sex:'Masculin',name:'Personnage test'});
imported.photos=[{ref:'local-42-'}];
for(const style of Object.keys(DRAW)){
  imported.consent=false;
  assert.equal(layers(portraitDrawing(imported,'head',false,style))[0].photoRef,undefined);
  imported.consent=true;
  const [head]=layers(portraitDrawing(imported,'head',false,style));
  assert.equal(head.photoRef,'local-42-');
  assert.equal(head.style,style);
  assert.equal(layers(portraitDrawing(newPerson(),'head',false,style))[0].photoRef,undefined);
  imported.a.topkind=imported.a.topkind==='Marinière'?'Col mao':'Marinière';
  assert.deepEqual(layers(portraitDrawing(imported,'body',false,style))[0],head);
  for(const [age,label] of Object.entries(CATS)){
    const [frame]=layers(api.personBody(imported,age,'scene-','#123456','#ffffff',{style}));
    const allowed=['senior','adulte'].includes(age);
    assert.equal(frame.photoRef,allowed?'local-42-':undefined);
    assert.equal(api.canUsePhoto(newPerson({cat:label})),allowed);
  }
}
const draftCode=js.slice(js.indexOf('function writeDraft()'),js.indexOf("window.addEventListener('pagehide'"));
let draft;global.reopening=null;global.activePhoto=p=>p?.consent&&p?.photos?.[0]?.ref;
new Function('S','portraits','localStorage','DRAFT_KEY',draftCode+';writeDraft();')(
  {occ:'couple',events:[],people:[imported]},new WeakMap(),{setItem:(_,s)=>draft=s},'test'
);
assert.ok(draft&&!draft.includes('local-42-'));
const [saved]=JSON.parse(draft).s.people;
assert.deepEqual(saved.photos,[]);
assert.equal(saved.consent,false);
console.log('Photo vérifiée pour les six styles, les cinq âges et le brouillon.');
