// Rendu sur l'appareil. Les vues alignées sont libérées à la fin de chaque dessin.
'use strict';
function drawSeries(images,w,h,styles,emit){
  const n=w*h,clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const mono=new Float32Array(n),rgb=new Uint8ClampedArray(n*3);
  const primary=images[0];
  function luminosity(data){
    const l=new Float32Array(n);
    for(let i=0;i<n;i++)l[i]=.27*data[4*i]+.6*data[4*i+1]+.13*data[4*i+2];
    return l;
  }
  // Flou séparable à fenêtre glissante. Les deux passages approchent une gaussienne.
  function blur(src,r){
    const tmp=new Float32Array(n),out=new Float32Array(n),d=2*r+1;
    function axis(input,output,N,M,stride,step){
      for(let j=0;j<M;j++){
        const a=j*step;let sum=input[a]*(r+1);
        for(let k=1;k<=r;k++)sum+=input[a+k*stride];
        for(let k=0;k<N;k++){
          output[a+k*stride]=sum/d;
          sum+=input[a+Math.min(N-1,k+r+1)*stride]-input[a+Math.max(0,k-r)*stride];
        }
      }
    }
    axis(src,tmp,w,h,1,w);axis(tmp,out,h,w,w,1);
    return out;
  }
  function limits(l,data){
    const hist=new Uint32Array(256);let count=0;
    for(let y=h*.28|0;y<h*.78;y++)for(let x=w*.24|0;x<w*.76;x++){
      const i=y*w+x;
      if(data[4*i+3]>190){hist[l[i]|0]++;count++}
    }
    function q(p){let k=0;for(let i=0;i<256;i++)if((k+=hist[i])>=count*p)return i;return 255}
    if(count<w*h*.17||q(.97)-q(.03)<20)throw Error('Visage trop sombre, coupé ou peu contrasté. Remplacez cette vue par une photo plus lumineuse.');
    return [q(.015),q(.5),q(.985)];
  }
  const refs=images.map((data,k)=>{
    const l=luminosity(data),[low,mid,high]=limits(l,data);
    return {data,l,broad:blur(blur(l,9),9),low,mid,high};
  });
  const a=refs[0];
  // Fusion à deux échelles. Les hautes fréquences (regard, expression, lunettes)
  // restent celles de la vue principale. Les divergences locales réduisent le poids des autres vues.
  for(let i=0;i<n;i++){
    const j=i*4;
    let shift=0,rc=0,gc=0,bc=0,weights=0;
    for(let k=1;k<refs.length;k++){
      const b=refs[k],match=Math.min(1.4,Math.max(.7,(a.high-a.low)/(b.high-b.low)));
      const delta=(b.broad[i]-b.mid)*match+a.mid-a.broad[i];
      const weight=b.data[j+3]/255/(1+(delta/52)**2);
      shift+=weight*delta;
      rc+=weight*(b.data[j]-b.l[i]);gc+=weight*(b.data[j+1]-b.l[i]);bc+=weight*(b.data[j+2]-b.l[i]);
      weights+=weight;
    }
    const ratio=1/(weights+1.6),v=mono[i]=a.l[i]+shift*ratio;
    rgb[i*3]=v+(1.6*(primary[j]-a.l[i])+rc)*ratio;
    rgb[i*3+1]=v+(1.6*(primary[j+1]-a.l[i])+gc)*ratio;
    rgb[i*3+2]=v+(1.6*(primary[j+2]-a.l[i])+bc)*ratio;
  }
  const tiny=blur(mono,1),medium=blur(blur(tiny,3),3),large=blur(blur(medium,8),8);
  const range=Math.max(65,a.high-a.low),fields=new Float32Array(n*6);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,k=i*6;
    const grain=(Math.imul(i^(i>>>8),1578731191)>>>24)/255-.5;
    const wash=Math.sin(y/13+x/25)+Math.sin(y/23-x/16)+Math.sin(x/6+y/7)*.4;
    const u=(x-w*.5)/(w*.5),v=(y-h*.493)/(h*.51),radius=Math.hypot(u,v);
    const mask=smooth((1.01-radius+.009*wash+grain*.018)/.205)*primary[i*4+3]/255;
    const light=clamp((.69*tiny[i]+.31*mono[i]-a.low)/range);
    const ink=clamp((medium[i]-tiny[i])*.019+(large[i]-tiny[i])*.009-.028);
    const wave=3*wash+.035*large[i];
    const hatch=clamp((Math.sin(.72*x+.51*y+wave)-.64)*3)*clamp((.78-light)*2.6)
      +clamp((Math.sin(.65*x-.61*y+wave)-.69)*3.3)*clamp((.48-light)*4);
    fields[k]=mask;fields[k+1]=light;fields[k+2]=ink;fields[k+3]=hatch;fields[k+4]=grain;fields[k+5]=wash;
  }
  for(const style of styles){
    const out=new Uint8ClampedArray(4*n);
    for(let i=0;i<n;i++){
      const k=i*6,j=i*4,alpha=fields[k];
      if(alpha<.005)continue;
      const t=fields[k+1],ink=fields[k+2],hatch=fields[k+3],grain=fields[k+4],wash=fields[k+5];
      out[j+3]=255*alpha;
      if(style==='trait'){
        const dark=clamp(ink*1.6+.64*clamp((.14-t)*7));
        const z=255-238*smooth((dark-.075)*1.6);
        out[j]=out[j+1]=out[j+2]=z;
      }else if(style==='crayon'){
        const z=254-112*(1-t)**1.85-134*ink-hatch*24+grain*(12+35*(1-t));
        out[j]=z;out[j+1]=z;out[j+2]=z-1;
      }else{
        const bd=style==='bd',book=style==='enfant',map=style==='carte';
        const lum=clamp((medium[i]-a.low)/range);
        const base=bd?Math.round(t*6)/6:clamp((book?.6:.36)*t+(book?.4:.64)*lum+wash*.014);
        const L=bd?39+210*base:book?72+179*base:map?76+171*base:77+174*base;
        const line=bd?180*smooth((ink-.07)*2.4):map?100*ink:book?78*ink:74*ink;
        const tone=L-line+grain*(bd?2:book?32:map?19:12)-(map?14:book?17:0)*hatch;
        const chroma=(bd?1.18:map?.55:book?1.02:.85)*(1-.55*ink);
        const tint=clamp(tone/80);
        out[j]=tone+(rgb[i*3]-mono[i])*chroma+(map?17:book?9:4)*tint;
        out[j+1]=tone+(rgb[i*3+1]-mono[i])*chroma+(map?3:1)*tint;
        out[j+2]=tone+(rgb[i*3+2]-mono[i])*chroma-(map?20:book?7:1)*tint;
      }
    }
    emit(style,out);
  }
}
if(typeof document==='undefined'&&typeof self!=='undefined'){
  self.onmessage=({data:{images,w,h,styles}})=>{
    try{
      drawSeries(images,w,h,styles,(style,data)=>self.postMessage({style,data},[data.buffer]));
      self.postMessage({done:true});
    }catch(error){self.postMessage({error:error.message})}
  };
}
