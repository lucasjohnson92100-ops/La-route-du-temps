// Exécuter avec node outils/test_serie.cjs [répertoire du site]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=process.argv[2]||path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const draw=new Function(read('gravure.js')+';return drawSeries')();
const styles=['carte','trait','aquarelle','bd','enfant','crayon'];
const w=120,h=140;
function sample(seed){
  const pixels=new Uint8ClampedArray(4*w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const L=x*1.35+40+35*Math.sin(.11*y+seed);
    pixels.set([L+22+seed*3,L,L-13,255],(y*w+x)*4);
  }
  return pixels;
}
const views=[0,1,2,3].map(sample);
function series(images){
  const result={};draw(images,w,h,styles,(key,data)=>result[key]=data);
  assert.deepEqual(Object.keys(result),styles);
  for(const key of styles){
    assert.equal(result[key].length,4*w*h);
    assert.equal(result[key][3],0);
    assert.equal(result[key][(70*w+60)*4+3],255);
    for(const other of styles)if(key!==other)assert.notDeepEqual(result[key],result[other]);
  }
  return result;
}
const pair=series(views.slice(0,2)),three=series(views.slice(0,3)),four=series(views);
for(const k of styles){
  assert.notDeepEqual(pair[k],three[k]);
  assert.notDeepEqual(three[k],four[k]);
}
assert.throws(()=>draw([views[0],new Uint8ClampedArray(w*h*4)],w,h,styles,()=>{}),/contrasté/);
const html=read('index.html');
const js=html.split('<script>')[1].split('</script>')[0];
assert.ok(!html.includes('id="addPerson"'));
assert.match(html,/id="fpFile"[^>]+multiple/);
const slice=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b,js.indexOf(a)));
const store={url:(id,k)=>'blob:'+id+'-'+k,get:id=>id&&{saved:true}};
const code=read('toiles.js')+js.split('const expandedSections')[0]+
  slice('function memoryArt(', 'const STEPS =')+
  slice('const specialScenes = {', 'function aiHTML(');
const api=new Function('Carnet',code+';return {S,newPerson,poster,memoryArt,personDesc}') (store);
const project=api.S;
const member=api.newPerson({name:'Test',cat:'Adulte'});
member.photos=[{ref:'art-fictif'}];member.consent=true;
Object.assign(project,{occ:'autre',tpl:'autre',people:[member],events:[1,2].map(i=>({title:'Souvenir '+i,people:[member.id],date:'2025-03-0'+i,icon:'ship',a:{}}))});
assert.match(api.personDesc(member).fr,/portrait validé/);
for(const style of styles){
  project.draw=style;
  for(const format of ['route','30x40','toise']){
    project.format=format;
    const svg=api.poster(project);
    assert.equal(svg.split('blob:art-fictif-'+style).length-1,2);
  }
}
member.consent=false;assert.equal(api.memoryArt(project.events[0],project),'');
console.log('Deux à quatre vues, six styles, deux souvenirs et trois formats vérifiés.');
