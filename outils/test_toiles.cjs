// Exécuter avec node outils/test_toiles.cjs [répertoire du site]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=process.argv[2]||path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const lib=read('toiles.js');
const js=read('index.html').split('<script>')[1].split('</script>')[0];
new Function(js);
const slice=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b,js.indexOf(a)));
const code=lib+js.split('const expandedSections')[0]+
  slice('function memoryArt(', 'const STEPS =')+
  slice('const vignetteKeys =','function aiHTML(');
const {Toiles:T,poster,drawOf,blank,OCC,TPL,DRAW}=new Function(code+';return {Toiles,poster,drawOf,blank,OCC,TPL,DRAW}')();
assert.deepEqual(T.keys,Object.keys(OCC));
assert.deepEqual(T.drawings.slice().sort(),Object.keys(DRAW).sort());
for(const p of ['index.html','precommande.html']){
  const html=read(p);
  assert.match(html,/src="toiles\.js/);assert.match(html,/id="modeles"/);
  assert.ok(!html.includes('assets/routes/modele-'));
}
function verify(svg,k,style,n){
  assert.ok(!/undefined|NaN|assets\/ia\//.test(svg));
  assert.ok(svg.includes('data-medium="'+style+'"'));
  const paths=[...svg.matchAll(/<image href="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(paths[0],T.background(k,style));
  assert.equal(paths.length,n+1);
  assert.ok(paths.slice(1).every(p=>p.startsWith('assets/evenements/'+style+'/')));
  for(const p of paths)assert.ok(fs.existsSync(path.join(root,p)),p);
  const defs=[...svg.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(defs).size,defs.length);
  for(const [,id] of svg.matchAll(/url\(#([^)]+)\)/g))assert.ok(defs.includes(id),id);
  if(['carte','enfant'].includes(style))assert.ok(svg.includes('stroke-dasharray="1 4.7"'));
}
for(const k of T.keys){
  assert.equal(T.names[k][0],OCC[k].label);
  assert.equal(T.names[k][1],TPL[k].label);
  for(const style of T.drawings){
    assert.equal(T.styles[style].title,DRAW[style].label);
    verify(T.example(k,style),k,style,5);
    for(let n=0;n<=7;n++){
      const s={...blank(),occ:k,tpl:k,draw:style,format:'route',title:'Camille & Tom <2026>',start:'2025-01-01',end:'2026-01-01',
        events:Array.from({length:n},(_,i)=>({date:'2025-02-0'+(i+1),title:'Souvenir '+i,icon:'ship',a:{dest:'Lille'}}))};
      const svg=poster(s);
      verify(svg,k,style,n);
      assert.match(svg,/Camille &amp; Tom &lt;2026&gt;/);
      assert.equal(drawOf(s),style);
      assert.ok(!svg.includes('Camille & Tom'));
    }
  }
}
console.log('5 contextes × 6 styles. 30 aperçus et 240 affiches avec zéro à sept souvenirs vérifiés.');
