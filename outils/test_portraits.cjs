// Exécuter avec node outils/test_portraits.cjs [chemin vers index.html]
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = process.argv[2] || require('node:path').join(__dirname, '../index.html');
const js = fs.readFileSync(path,'utf8').split('<script>')[1].split('</script>')[0];
new Function(js);
const api = new Function(js.split('const expandedSections')[0] +
  'return {PQ,DRAW,CATS,S,newPerson,portraitDrawing,optionDrawing,personDesc,pa};')();
const {PQ,DRAW,CATS,S,newPerson,portraitDrawing,optionDrawing,personDesc,pa} = api;
const questions = PQ.filter(q=>q.options || q.palette || q.colors);
const values = q=>q.options || q.colors || Object.keys(q.palette);
let renders = 0;
function check(svg,key) {
  assert.doesNotMatch(svg,/NaN|undefined|Infinity/,key);
  assert.ok(svg.includes('data-portrait-style="'+S.draw+'"'),key);
  const ids = new Set([...svg.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]));
  for (const [,id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.has(id),id);
  renders++;
}
assert.equal(pa(newPerson({description:'un homme qui rit aux éclats'})).expression,'Rire');
for (S.draw of Object.keys(DRAW)) {
  for (const q of questions) {
    const found = new Set();
    for (const v of values(q)) {
      const p = newPerson({[q.id]:v});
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
