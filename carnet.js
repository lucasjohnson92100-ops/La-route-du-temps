// Une référence locale pointe vers les dessins terminés. Seuls les dessins sont inscrits dans la base du navigateur.
const Carnet=(()=>{
  const W=600,H=700,entries=new Map(),types=['crayon','trait','aquarelle','carte','bd','enfant'];
  function canvas(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;return c;
  }
  function geometry(points){
    const [a,b,m]=points,dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
    const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
    const h=((m.y-y)*dx-(m.x-x)*dy)/(d*d),shift=((m.x-x)*dx+(m.y-y)*dy)/(d*d);
    if(d<26||dx<.52*d||h<.46||h>1.8||Math.abs(shift)>.52)throw Error('Choisissez un visage de face assez grand. Touchez chaque œil, puis le milieu des lèvres.');
    return {x,y,d,h,shift,theta:Math.atan2(dy,dx)};
  }
  function aligned(view,goal){
    const {x,y,d,h,shift,theta}=geometry(view.points);
    const c=canvas(W,H),ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.translate(W/2,310);
    ctx.scale(148/d,148/d*goal.h/h);
    ctx.transform(1,0,(goal.shift-shift)/h,1,0,0);
    ctx.rotate(-theta);ctx.imageSmoothingQuality='high';ctx.drawImage(view.image,-x,-y);
    const bytes=ctx.getImageData(0,0,W,H).data;c.width=c.height=1;
    return bytes;
  }
  function pack(bytes){
    const c=canvas(W,H);c.getContext('2d').putImageData(new ImageData(bytes,W,H),0,0);
    return new Promise((ok,fail)=>c.toBlob(blob=>{
      c.width=c.height=1;
      blob?ok(blob):fail(Error('Enregistrement impossible. Libérez de la mémoire et réessayez.'));
    },'image/webp',.94));
  }
  async function create(views,chosen,signal){
    if(views.length<2||views.length>4)throw Error('Ajoutez deux à quatre photos.');
    const goal=geometry(views[0].points);
    const images=views.map(v=>aligned(v,goal));
    const styles=[chosen,...types.filter(k=>k!==chosen)];
    const tasks={},emit=(k,bytes)=>{tasks[k]=pack(bytes)};
    await new Promise((ok,fail)=>{
      let worker,ended=false;
      const timer=setTimeout(()=>end(Error('Dessin trop long. Réessayez avec deux vues.')),40000);
      function end(error){
        if(ended)return;
        ended=true;clearTimeout(timer);worker?.terminate();
        signal.removeEventListener('abort',cancel);
        error?fail(error):ok();
      }
      function cancel(){end(Error('Dessin interrompu.'))}
      function local(){
        worker?.terminate();
        if(ended)return;
        try{drawSeries(images,W,H,styles,emit);end()}catch(err){end(err)}
      }
      signal.addEventListener('abort',cancel,{once:true});
      if(signal.aborted)return cancel();
      try{
        worker=new Worker('gravure.js?v=23');
        worker.onmessage=({data})=>{
          if(data.error)return end(Error(data.error));
          if(data.done)return end();
          try{emit(data.style,data.data)}catch(err){end(err)}
        };
        worker.onerror=local;
        worker.postMessage({images,w:W,h:H,styles});
      }catch{local()}
    });
    const files=await Promise.all(styles.map(k=>tasks[k]));
    if(signal.aborted)throw Error('Dessin interrompu.');
    return Object.fromEntries(styles.map((k,i)=>[k,files[i]]));
  }
  function db(action){
    return new Promise((ok,fail)=>{
      const req=indexedDB.open('route-portraits',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('dessins');
      req.onerror=req.onblocked=()=>fail(Error('Stockage local indisponible.'));
      req.onsuccess=()=>{
        const conn=req.result;
        try{
          const tx=conn.transaction('dessins','readwrite');
          const r=action(tx.objectStore('dessins'));
          tx.oncomplete=()=>{conn.close();ok(r.result)};
          tx.onerror=tx.onabort=()=>{conn.close();fail(Error('Stockage local indisponible.'))};
        }catch(e){conn.close();fail(e)}
      };
    });
  }
  function attach(id,files,count,saved){
    if(!types.every(k=>files?.[k] instanceof Blob&&/^image\/(webp|png)$/.test(files[k].type)))throw Error('Dessin indisponible.');
    close(id);
    const urls=Object.fromEntries(types.map(k=>[k,URL.createObjectURL(files[k])]));
    entries.set(id,{urls,files,count,saved});return id;
  }
  function close(id){
    const art=entries.get(id);
    if(art){Object.values(art.urls).forEach(url=>URL.revokeObjectURL(url));entries.delete(id)}
  }
  async function keep(files,count,remember){
    const id='art-'+crypto.randomUUID();
    if(remember)await db(s=>s.put({files,count},id));
    return attach(id,files,count,remember);
  }
  async function restore(id){
    if(!/^art-[a-f0-9-]{36}$/.test(id))return;
    if(entries.has(id))return id;
    const record=await db(s=>s.get(id));
    if(record)return attach(id,record.files,record.count,true);
  }
  async function remove(id){
    if(!id)return;
    await db(s=>s.delete(id));close(id);
  }
  function url(id,k){return entries.get(id)?.urls[k]||''}
  function download(files,style){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(files[style]);a.download='portrait-'+style+(files[style].type==='image/webp'?'.webp':'.png');
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  return {db,create,geometry,canvas,keep,restore,remove,close,url,download,get:id=>entries.get(id)};
})();
