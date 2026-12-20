// Petites archives de création. Écriture ZIP sans recompression des photos.
// Lecture limitée aux fichiers simples, sans extraction sur le disque.
'use strict';
const ArchiveRDT=(()=>{
  const max=72*1024*1024, enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
  const table=Uint32Array.from({length:256},(_,c)=>{
    for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;
    return c;
  });
  function checksum(bytes){
    let c=0xffffffff;
    for(let i=0;i<bytes.length;i++)c=table[(c^bytes[i])&255]^(c>>>8);
    return (c^0xffffffff)>>>0;
  }
  function ensure(ok,msg='ZIP incomplet ou incompatible. Utilisez le fichier téléchargé depuis l’atelier.'){
    if(!ok)throw Error(msg);
  }
  const header=n=>new DataView(new ArrayBuffer(n));
  const put=(h,i,v)=>h.setUint16(i,v,true),long=(h,i,v)=>h.setUint32(i,v,true);
  async function create(entries){
    const files=[],index=[]; let offset=0,size=0;
    for(const [path,value] of entries){
      const blob=value instanceof Blob?value:new Blob([value]),name=enc.encode(path);
      ensure(offset+blob.size+name.length+30<max-65536,'Dossier trop lourd. Réduisez le nombre de photos ou leur taille.');
      const crc=checksum(new Uint8Array(await blob.arrayBuffer())),local=header(30),central=header(46);
      long(local,0,0x04034b50);long(central,0,0x02014b50);put(central,4,20);
      for(const [h,i] of [[local,4],[central,6]]){
        put(h,i,20);put(h,i+2,0x800);put(h,i+8,33);
        long(h,i+10,crc);long(h,i+14,blob.size);long(h,i+18,blob.size);put(h,i+22,name.length);
      }
      long(central,42,offset);files.push(local.buffer,name,blob);index.push(central.buffer,name);
      offset+=30+name.length+blob.size;size+=46+name.length;
    }
    const end=header(22);long(end,0,0x06054b50);put(end,8,entries.size);put(end,10,entries.size);
    long(end,12,size);long(end,16,offset);
    return new Blob([...files,...index,end.buffer],{type:'application/zip'});
  }
  async function open(blob){
    ensure(blob.size<=max&&blob.size>=22,'Le ZIP doit peser moins de 72 Mo.');
    const buf=await blob.arrayBuffer(),dv=new DataView(buf);
    const u=i=>dv.getUint16(i,true),v=i=>dv.getUint32(i,true);
    let z=buf.byteLength-22;
    while(z>0&&z>=buf.byteLength-65557&&v(z)!==0x06054b50)z--;
    ensure(z>0&&v(z)===0x06054b50&&z+22+u(z+20)===buf.byteLength&&!u(z+4)&&!u(z+6));
    let pos=v(z+16),total=0;const count=u(z+10),out=new Map();
    ensure(count<=140&&pos+v(z+12)===z);
    for(let k=0;k<count;k++){
      ensure(pos+46<=z&&v(pos)===0x02014b50);
      const n=u(pos+28),compressed=v(pos+20),length=v(pos+24),method=u(pos+10),crc=v(pos+16),p=v(pos+42);
      ensure(n<=512&&pos+46+n<=z&&p+30<=z&&v(p)===0x04034b50&&(u(pos+8)&1)===0);
      const path=dec.decode(new Uint8Array(buf,pos+46,n));
      pos+=46+n+u(pos+30)+u(pos+32);
      ensure(!path.startsWith('/')&&!path.includes('\\')&&!path.split('/').includes('..')&&!path.includes('\0'));
      if(path.endsWith('/')||path.startsWith('__MACOSX/')||path.split('/').pop().startsWith('.'))continue;
      const start=p+30+u(p+26)+u(p+28);
      total+=length;
      ensure(!out.has(path)&&start+compressed<=v(z+16)&&length<=16*1024*1024&&total<=max&&[0,8].includes(method));
      out.set(path,async()=>{
        const data=blob.slice(start,start+compressed);
        let bytes;
        if(!method){ensure(length===compressed);bytes=new Uint8Array(await data.arrayBuffer())}
        else{
          ensure(typeof DecompressionStream!=='undefined','Décompressez ce ZIP et sélectionnez les images.');
          const reader=data.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
          let offset=0;bytes=new Uint8Array(length);
          try{while(true){
            const r=await reader.read();if(r.done)break;
            ensure(offset+r.value.length<=length);bytes.set(r.value,offset);offset+=r.value.length;
          }}finally{await reader.cancel().catch(()=>{})}
          ensure(offset===length);
        }
        ensure(checksum(bytes)===crc,'Un fichier du dossier est endommagé.');
        return new Blob([bytes]);
      });
    }
    ensure(pos===z);
    return out;
  }
  return {create,open};
})();
