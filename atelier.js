// Atelier local. Les photos et leurs dessins restent dans la mémoire de cet onglet.
(() => {
'use strict';
const sheets=new Map(), rendered=new Map(), parts=new Map(), pending=new Map();
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function load(key){
  if(!sheets.has(key)){
    const fetchPlate=retry=>new Promise((resolve,reject)=>{
      const img=new Image();
      const timer=setTimeout(()=>reject(Error(key)),9000);
      img.onload=()=>{clearTimeout(timer);resolve(img)};
      img.onerror=()=>{clearTimeout(timer);reject(Error(key))};
      img.src='assets/atelier/'+key+'.webp'+(retry?'?retry=2':'');
    });
    const plate=fetchPlate(false).catch(()=>fetchPlate(true)).catch(error=>{sheets.delete(key);throw error});
    remember(sheets,key,plate,13);
  }
  return sheets.get(key);
}
function crop(image,x,y,w,h){
  const c=canvas(w,h), ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,x,y,w,h,0,0,w,h);
  return ctx.getImageData(0,0,w,h);
}
function remember(map,key,value,max){
  if(map.size>=max)map.delete(map.keys().next().value);
  map.set(key,value);
  return value;
}
const unit=x=>Math.min(1,Math.max(0,x));
const falloff=x=>{const t=unit(1-x*x);return t*t};
const mix=(a,b,t)=>a+(b-a)*t;
const gray=([r,g,b])=>.27*r+.61*g+.12*b;
const iris={marron:[105,59,32],vert:[85,132,80],noisette:[153,110,48],bleu:[62,132,171],gris:[109,127,138]};
const tones={s1:[255,222,199],s2:[243,193,153],s3:[219,158,109],s4:[185,120,76],s5:[138,85,54],s6:[90,53,36]};
const dye={brun:[99,61,41],noir:[46,38,43],chatain:[150,94,58],gris:[153,150,149],blanc:[211,207,197],roux:[183,77,32],blond:[205,159,86]};
// Registre des tempes, crâne, menton, pupilles et lèvres des dix portraits.
// Les six planches ont les mêmes repères, indépendants du cadrage de sortie.
const marks=[
 [3,304,76,437,108,213,257,353],[304,608,46,445,401,517,252,363],
 [608,914,33,446,699,825,229,351],[914,1222,25,451,1005,1133,223,349],[1222,1534,33,449,1316,1439,228,354],
 [3,304,557,919,108,213,740,835],[304,604,530,930,400,515,730,842],
 [604,910,504,933,695,820,706,832],[910,1218,500,940,1002,1127,697,827],[1218,1534,502,946,1316,1437,698,835]
];
function geometry(a){
  const index=['bebe','enfant','ado','adulte','senior'].indexOf(a.age)+(a.sex==='m'?5:0);
  const [l,r,t,b,left,right,ey,my]=marks[index];
  const cx=(l+r)/2,cy=(t+b)/2;
  const w=(a.age==='bebe'?355:a.age==='enfant'?322:300)*({Rond:1.115,Allongé:.87,Carré:1.065,'En cœur':1.04,Losange:1.025,Triangle:.99}[a.face]||1);
  const sx=w/(r-l),sy=400/(b-t);
  const eyes=(ey-cy)*sy, mouth=(my-cy)*sy;
  const spacing=({Rapprochés:-6,Écartés:6}[a.spacing]||0);
  return {index,l,r,t,b,left,right,ey,my,cx,cy,w,sx,sy,eyes,mouth,spacing};
}
// Images privées. Une clé de session permet aux cadrages du même personnage
// de partager le dessin sans sérialiser la photo dans le projet.
const references=new Map();
let refSeq=0;
function prepareReference(source,points){
  const [a,b,m]=points;
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
  const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
  const h=((m.y-y)*dx-(m.x-x)*dy)/(d*d);
  const offset=((m.x-x)*dx+(m.y-y)*dy)/(d*d);
  if(d<15||dx<.55*d||h<.48||h>1.82||Math.abs(offset)>.55)throw Error('Placez les points au centre des deux yeux puis au milieu des lèvres, sur un visage de face.');
  // Normaliser le roulis, le décalage de la bouche et les proportions.
  const c=canvas(360,480),ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.translate(180,206);
  ctx.scale(144/d,144/(d*h));
  ctx.transform(1,0,-offset/h,1,0,0);
  ctx.rotate(-Math.atan2(dy,dx));
  ctx.drawImage(source,-x,-y);
  const data=ctx.getImageData(0,0,360,480).data;
  const shade=new Float32Array(360*480),hist=new Uint32Array(256);
  let count=0;
  for(let i=0;i<shade.length;i++){
    const j=i*4,u=i%360,v=i/360|0;
    shade[i]=.27*data[j]+.61*data[j+1]+.12*data[j+2];
    if(data[j+3]>200&&u>66&&u<294&&v>108&&v<397){
      hist[Math.floor(shade[i])]++;count++;
    }
  }
  if(count<46000)throw Error('Le visage est trop près du bord. Essayez une photo où le visage apparaît en entier.');
  const quantile=q=>{let sum=0;for(let i=0;i<256;i++)if((sum+=hist[i])>=count*q)return i;return 255};
  const low=quantile(.025),high=quantile(.95);
  if(high-low<22)throw Error('La photo manque de contraste. Essayez une photo mieux éclairée.');
  const code='local-'+(++refSeq)+'-';
  references.set(code,{data,shade,low,high});
  return code;
}
function forgetReference(code){
  if(!references.delete(code))return;
  for(const cache of [parts,rendered])for(const key of cache.keys())if(key.includes(code))cache.delete(key);
}
window.PortraitPhoto=Object.freeze({prepare:prepareReference,forget:forgetReference});
function inkReference(raw,W,H,g,style,code){
  const ref=references.get(code);
  if(!ref)throw Error('Photo indisponible');
  const {data,shade,low,high}=ref;
  const scale=1/(high-low);
  const cx=(g.left+g.right)/2-g.l,cy=g.ey-g.t+7;
  const smooth=t=>{t=unit(t);return t*t*(3-2*t)};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const dst=(y*W+x)*4;
    if(!raw[dst+3])continue;
    const u=(x-cx)/(g.right-g.left),v=(y-cy)/(g.my-g.ey);
    // Garder les oreilles et le contour dessiné. Fondu autour des tempes et du menton.
    const mask=smooth((1.035-Math.abs(u)-.155*Math.max(0,v-.58))/.20)*smooth((v+.91)/.39)*smooth((1.59-v)/.28);
    if(mask<=0)continue;
    const sx=Math.round(180+144*u),sy=Math.round(206+144*v),i=sy*360+sx,p=i*4;
    if(sx<10||sx>=350||sy<10||sy>=470||!data[p+3])continue;
    const l=shade[i],near=(shade[i-1]+shade[i+1]+shade[i-360]+shade[i+360]+4*l)/8;
    const far=(shade[i-6]+shade[i+6]+shade[i-2160]+shade[i+2160]+shade[i-1444]+shade[i+1444]+shade[i-1436]+shade[i+1436])/8;
    const contrast=unit((near-low)*scale),edge=unit((far-near)*scale*3.4);
    const grain=(Math.imul(i^(i>>>8),1578731191)>>>24)/255-.5;
    const hatch=((sx+2*sy)%9<2?1:0)*unit((.77-contrast)*2);
    let r,gc,b;
    if(style==='trait'){
      r=gc=b=252-229*unit(edge*1.52+unit((.20-contrast)*5));
    }else if(style==='crayon'){
      r=gc=b=78+171*contrast-58*edge+grain*23-27*hatch;
    }else{
      const bd=style==='bd',book=style==='enfant',sepia=style==='carte';
      const level=bd?Math.round(contrast*6)/6:contrast;
      const tone=42+194*level-(bd?102:book?48:sepia?69:44)*edge+(bd?0:grain*(book?28:sepia?20:11))-(sepia?16:book?12:0)*hatch;
      const chroma=unit((data[p]-data[p+1]-30)/68)*unit(1.45-Math.abs(v-1)*5)*unit(1.4-Math.abs(u)*2.1);
      const white=unit((tone-172)/65)*unit(1-(data[p]-data[p+2])/35);
      const warm=unit(tone/150)*(1-white);
      r=tone+warm*(33+chroma*19);
      gc=tone-warm*(3+chroma*22);
      b=tone-warm*(40+chroma*7);
      if(bd&&tone<62){r=32;gc=24;b=25}
    }
    const alpha=mask*data[p+3]/255;
    raw[dst]=mix(raw[dst],r,alpha);raw[dst+1]=mix(raw[dst+1],gc,alpha);raw[dst+2]=mix(raw[dst+2],b,alpha);
  }
}


// Déformation continue en coordonnées inverses : les paupières se déplacent
// avec les pupilles tandis que les oreilles et les contours restent fixes.
function face(a,g,img,rest){
  const {l,r,t,b,left,right,ey,my,cx,cy,w,sx,sy,spacing,index}=g;
  const pad=7,W=r-l,H=b-t+2*pad;
  const key=JSON.stringify([index,a.photoRef,a.style,a.face,a.chin,a.cheeks,a.haircolor,a.eyes,a.skin,a.brows,a.spacing,a.eyeShape,a.nose,a.expression,a.mouth]);
  if(parts.has(key))return parts.get(key);
  const raw=crop(img,l,t-pad,W,H).data;
  if(a.photoRef)inkReference(raw,W,H,g,a.style,a.photoRef);
  const closed=rest&&crop(rest,l,t-pad,W,H).data;
  const c=canvas(W,H),ctx=c.getContext('2d'),im=ctx.createImageData(W,H),dst=im.data;
  const line=a.style==='trait',pencil=a.style==='crayon',comic=a.style==='bd';
  const skin=tones[a.skin]||tones.s2, color=iris[a.eyes]||iris.marron;
  const depth=gray(skin)/200, richness=unit((243-skin[0])/153);
  const mood=a.expression, surprise=mood==='Étonné', calm=mood==='Serein', laugh=mood==='Rire';
  const jawProfiles={
    Rond:[.045,.055,-.02],Carré:[.01,.082,.046],Allongé:[-.02,-.025,0],
    'En cœur':[.015,-.09,-.047],Losange:[.052,-.079,-.04],Triangle:[-.018,.091,.014]
  };
  const [cheek,jowl,tip]=jawProfiles[a.face]||[0,0,0];
  const jawTip=tip+({Pointu:-.125,Large:.098}[a.chin]||0);
  const apples=cheek+({Creuses:-.05,Pleines:.058}[a.cheeks]||0);
  const mouthScale=({Fine:.83,Large:1.15}[a.mouth]||1)*(surprise?.64:laugh?1.07:1);
  const nose=({Fin:.78,Large:1.25,Retroussé:.93}[a.nose]||1);
  const eyeSize=({Grands:1.24,Discrets:.82}[a.eyeShape]||1)*(surprise?1.16:1);
  const brow={Fins:.65,Épais:1.36}[a.brows]||1;
  const soft=mood==='Sourire discret', blendMouth=calm||soft||surprise||mood==='Sérieux';
  const eyeRadius=a.style==='enfant'?16:13;
  const hairTone=dye[a.haircolor]||dye.brun;
  for(let j=0;j<H;j++){
    const y=j+t-pad, dy=y-ey, lip=y-my, chin=unit((y-ey)/(b-ey));
    const blend=unit((chin-.22)/.57),point=unit((chin-.62)/.38);
    const jaw=1+apples*falloff((chin-.37)/.42)+jowl*blend*blend*(3-2*blend)+jawTip*point*point*(3-2*point);
    const eyeWeight=falloff(dy/44),browWeight=falloff((dy+37)/24);
    const noseWeight=falloff((dy-(my-ey)*.56)/42);
    const mouthWeight=falloff(lip/58);
    for(let i=0;i<W;i++){
      const x=l+i,dx=x-cx,side=dx<0?-1:1;
      const ex=side<0?left:right, d=x-ex-side*spacing;
      // Les pommettes et le menton changent sans déplacer les yeux ou les dents.
      let u=dx/(1+(jaw-1)*unit((Math.abs(dx)-22)/66)),v=y;
      if(dy>-76&&dy<47){
        const zone=falloff(d/61);
        u-=side*spacing*zone*falloff(dy/73);
        u+=d*(1/eyeSize-1)*zone*eyeWeight;
        v+=dy*(1/eyeSize-1)*zone*eyeWeight;
        if(a.eyeShape==='En amande')v+=(d*side*.23+dy*.21)*zone*eyeWeight;
        v+=((dy+37)*(1/brow-1)+(surprise?10:0))*zone*browWeight;
      }
      if(noseWeight){
        const k=noseWeight*falloff(dx/67);
        u+=dx*(1/nose-1)*k;
        if(a.nose==='Retroussé')v+=8*k;
      }
      if(mouthWeight){
        const k=mouthWeight*falloff(dx/114);
        u+=dx*(1/mouthScale-1)*k;
        if(laugh)v-=lip*k*.33;
        if(soft||calm)v+=k*(Math.min(1,dx*dx/2025)*18-3);
        if(surprise)v+=k*Math.min(11,dx*dx*.012);
      }
      if(u+cx<=l||u+cx>=r-1)continue;
      const xx=Math.max(0,Math.min(W-1.01,u+cx-l)),yy=Math.max(0,Math.min(H-1.01,v-t+pad));
      const X=xx|0,Y=yy|0,fx=xx-X,fy=yy-Y;
      const p=4*(X+Y*W),out=4*(i+j*W);
      if(!raw[p+3]&&!raw[p+7]&&!raw[p+4*W+3]&&!raw[p+4*W+7])continue;
      // Échantillonnage bilinéaire pour conserver les traits fins du papier.
      for(let k=0;k<4;k++){
        const q=p+k,z=q+4*W;
        dst[out+k]=mix(mix(raw[q],raw[q+4],fx),mix(raw[z],raw[z+4],fx),fy);
      }
      let R=dst[out],G=dst[out+1],B=dst[out+2];
      const wink=calm||laugh||(mood==='Clin d’œil'&&side>0);
      if(closed){
        const mask=Math.max(wink?unit((1-((u+cx-ex)/51)**2-((v-ey-1)/30)**2)*2.65):0,
          blendMouth?unit((1-(u/99)**2-((v-my)/50)**2)*3):0);
        if(mask>0){
          const q=p+4*W*(dy<45?14:0);
          let rr=closed[q],gg=closed[q+1],bb=closed[q+2];
          if(line)rr=gg=bb=255*unit((gg-85)/44);
          if(comic){rr=gg<70?20:rr;gg=gg<70?15:gg;bb=gg<70?12:bb}
          R=mix(R,rr,mask);G=mix(G,gg,mask);B=mix(B,bb,mask);
        }
      }
      const lum=.27*R+.61*G+.12*B;
      if(line){dst[out]=dst[out+1]=dst[out+2]=lum;continue}
      const ix=u+cx-ex,iy=v-ey;
      const eye=!wink&&Math.abs(ix)<38&&Math.abs(iy)<15;
      const teeth=!blendMouth&&Math.abs(v-my)<24&&Math.abs(u)<69;
      // La zone claire suit les paupières ou l'arc du sourire, sans bord dur.
      const whites=eye?unit((1-(ix/35)**2-(iy/14)**2)*1.6):
        teeth?unit((1-(u/64)**2-((v-my+u*u*.003)/21)**2)*1.45):0;
      const white=whites*(pencil?unit((lum-184)/66):unit((lum-108)/70)*unit(1-(R-B-16)/74));
      const tint=(1-white)*unit(lum/85);
      if(pencil){
        R=G=B=lum*mix(1,.52+.48*depth,tint);
      }else{
        // Conserver les volumes de l'illustration, ses hautes lumières et le blanc des yeux.
        const bounce=richness*(Math.max(0,lum-198)*.34+26*unit((lum-203)/52)**2);
        const ratio=lum/201, m=richness*.35;
        R=mix(R,skin[0]*mix(R/243,ratio,m)+bounce,1-white);
        G=mix(G,skin[1]*mix(G/193,ratio,m)+bounce,1-white);
        B=mix(B,skin[2]*mix(B/153,ratio,m)+bounce,1-white);
        if(browWeight){
          const power=falloff((iy+34)/21)*falloff(ix/58)*unit((148-lum)/89)*.48;
          R=mix(R,hairTone[0]*.78,power);G=mix(G,hairTone[1]*.78,power);B=mix(B,hairTone[2]*.78,power);
        }
        if(eye){
          const amt=unit((1-(ix/eyeRadius)**2-(iy/11)**2)*3)*unit((lum-25)/35)*unit((212-lum)/60);
          const f=lum/108;
          R=mix(R,color[0]*f,amt);G=mix(G,color[1]*f,amt);B=mix(B,color[2]*f,amt);
        }
        if(a.style==='carte'){R=R*.96+9;G=G*.86+lum*.14;B=B*.81+lum*.18}
        if(a.style==='enfant'){
          const blush=falloff((Math.abs(u)-89)/48)*falloff((iy-49)/36);
          R=R*.92+21+26*blush;G=G*.92+17-13*blush;B=B*.91+15;
        }
      }
      dst[out]=R;dst[out+1]=G;dst[out+2]=B;
    }
  }
  ctx.putImageData(im,0,0);
  return remember(parts,key,c,30);
}
// Coordonnées de coupe et de pose. L'origine locale est le milieu du visage.
// Le menton est à +200, le sommet du crâne à -200.
const stylesm={
 'Dégradé ras':[0,78,512,379,-201,-246,405,286],
 'Plaqués en arrière':[512,52,512,417,-204,-286,407,342],
 'Crête':[1024,0,512,476,-202,-355,395,412],
 'Mèche rétro':[0,520,512,432,-203,-301,405,348],
 'Frange courte':[512,537,512,412,-199,-271,399,317],
 'Chignon haut rasé':[1024,493,512,474,-203,-358,399,431]
};
const stylesf={
 'Doubles macarons':[0,0,512,463,-267,-318,509,503],
 'Couronne tressée':[512,0,512,462,-246,-297,492,468],
 'Crans rétro':[1024,0,512,426,-251,-277,485,447],
 'Frange rideau':[0,463,512,561,-319,-270,622,700],
 'Tresses à rubans':[512,463,512,561,-332,-266,655,837],
 'Chignon flou':[1024,442,512,582,-235,-339,465,567]
};

const cuts={
 'Dégradé bouclé':[0,0,512,425,-198,-286,405,325],
 'Banane':[512,0,512,425,-199,-277,398,311],
 'Raie au milieu':[1024,0,512,425,-211,-286,422,355],
 'Afro':[0,461,516,563,-249,-323,498,551],
 'Carré à frange':[516,461,504,563,-238,-331,469,568],
 'Boucles longues':[1024,461,512,563,-240,-288,480,733]
};
const locks={
 'Très courts':[0,0,384,445,-165,-340,330,389],
 'En brosse':[388,0,377,445,-169,-340,338,389],
 Courts:[768,0,383,445,-175,-349,350,399],
 'Raie sur le côté':[1152,0,384,445,-169,-346,338,395],
 'Coupe garçonne':[0,514,384,461,-181,-318,362,454],
 'Carré court':[385,514,375,465,-204,-298,408,542],
 'Bouclés':[761,514,392,464,-203,-301,406,472],
 'Frisés':[1153,514,383,464,-202,-300,404,446],
 'Mi-longs':[0,0,378,485,-237,-289,474,624],
 'Longs':[379,0,370,545,-289,-249,562,890],
 'Ondulés':[751,0,394,528,-306,-246,587,840],
 'Dreadlocks':[1148,0,388,490,-262,-300,518,684],
 'Tresses':[0,501,356,523,-238,-273,443,688],
 'Couettes':[357,550,428,474,-321,-281,640,663],
 'Queue de cheval':[788,531,372,493,-175,-332,473,684],
 'Chignon':[1158,495,378,529,-225,-345,450,683]
};
const longCuts=new Set(['Mi-longs','Longs','Ondulés','Dreadlocks','Tresses','Couettes','Queue de cheval','Chignon']);
const hats={
 'Chapeau':[0,80,672,495,-265,-321,530,250],
 'Bonnet':[680,0,570,570,-199,-375,398,315],
 'Casquette':[0,646,623,600,-185,-321,355,271],
 'Nœud':[627,654,627,590,51,-238,143,139]
};
const beards={
 Courte:[0,0,440,440,-196,-107,392,415],
 Longue:[450,0,423,442,-191,-5,382,407],
 Bouc:[889,0,432,405,-145,-23,290,258],
 Moustache:[1338,0,431,385,-99,-24,198,181],
 'Moustache guidon':[0,490,438,378,-105,-12,210,177]
};
function pigment(img,spec,a,kind){
  const [x,y,w,h]=spec;
  const key=[kind,x,y,a.style,a.haircolor,kind==='hats'?a.hatTint:a.highlights].join(':');
  if(parts.has(key))return parts.get(key);
  const c=canvas(w,h),ctx=c.getContext('2d'),im=crop(img,x,y,w,h),D=im.data;
  const color=dye[a.haircolor]||dye.brun;
  const line=a.style==='trait',pencil=a.style==='crayon',comic=a.style==='bd';
  const base=(line||comic)?D.slice():null;
  const shade=({Miel:[240,183,99],Argent:[212,212,214],Cuivre:[218,106,58]})[a.highlights];
  for(let i=0;i<D.length;i+=4){
    if(!D[i+3])continue;
    const L=.28*D[i]+.6*D[i+1]+.12*D[i+2];
    if(line){
      const edge=Math.abs(base[i+5]-base[i-3])+Math.abs(base[i+4*w+1]-base[i-4*w+1]);
      const border=Math.min(base[i+7],base[i-1],base[i+4*w+3],base[i-4*w+3])<100;
      if(border)D[i+3]=Math.min(255,D[i+3]*1.6);
      D[i]=D[i+1]=D[i+2]=border?24:255-230*unit((edge-27)/67)*unit((185-L)/90)-90*unit((52-L)/32);
      continue;
    }
    for(let k=0;k<3;k++){
      const highlight=kind==='long'||kind==='short'||kind==='coupes'||kind==='stylesm'||kind==='stylesf'?unit((L-84)/86):0;
      const m=pencil?gray(color):shade?mix(color[k],shade[k],highlight*.91):color[k];
      const v=comic?Math.round(L/53)*53:L;
      let val=v<101?m*(.15+.85*v/101):mix(m,254,(v-101)/154);
      if(kind==='hats'){
        const tint=a.hatTint;
        val=pencil?L:tint?mix(D[i+k],parseInt(tint.slice(1+2*k,3+2*k),16)*L/149+Math.max(0,L-182)*.48,.84):D[i+k];
      }
      if(pencil)val=val*.84+36;
      if(comic&&Math.min(base[i+11],base[i-5],base[i+8*w+3],base[i-8*w+3])<90)val*=.36;
      if(a.style==='enfant')val+=13+7*Math.sin(i*12.98);
      if(a.style==='carte')val=mix(val,L,.21)+[10,6,-3][k];
      D[i+k]=val;
    }
  }
  ctx.putImageData(im,0,0);
  return remember(parts,key,c,30);
}
function gear(ctx,a,g){
  const ink=a.style==='trait'||a.style==='bd'?'#201b18':a.style==='crayon'?'#434343':'#51392e';
  const path=(d,sw=2,fill=null,stroke=ink)=>{
    const p=new Path2D(d);
    if(fill){ctx.fillStyle=fill;ctx.fill(p)}
    if(sw){ctx.lineWidth=sw;ctx.strokeStyle=stroke;ctx.stroke(p)}
  };
  ctx.lineCap=ctx.lineJoin='round';
  ctx.save();
  ctx.translate(0,g.eyes);
  const dx=(g.right-g.left)*g.sx/2+g.spacing;
  ctx.translate(((g.left+g.right)/2-g.cx)*g.sx,0);
  if(a.mark==='Taches de rousseur'){
    for(let i=0;i<58;i++){
      ctx.fillStyle=ink;ctx.globalAlpha=.27+.24*Math.cos(i*13);
      ctx.beginPath();ctx.arc(Math.sin(77*i)*92,32+19*Math.sin(i*44.6)+Math.abs(Math.sin(77*i))*9,1.3+.78*Math.sin(i),0,7);ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  if(a.mark==='Grain de beauté')path('M61 63a3.3 3.3 0 1 1 0 .1',0,ink);
  if(a.mark==='Fossettes')path('M-80 95q-7 6 -2 13M77 91q8 6 4 14',1.8);
  if(a.glasses!=='Non'){
    const sun=a.glasses==='Solaires', cat=a.glasses==='Papillon', rect=a.glasses==='Rectangulaires';
    const color=a.style==='trait'||a.style==='crayon'?ink:({Doré:'#af762e',Noir:'#201d23','Écaille':'#753f21',Bleu:'#1e5475'}[a.frames]||ink);
    const rim=a.frames==='Doré'?3:5;
    for(const sign of [-1,1]){
      ctx.save();ctx.scale(sign,1);ctx.translate(dx,1);ctx.scale(dx/62,dx/62);
      const lens=rect?'M-47 -23Q-50 -29 -31 -29H40Q49 -29 47 -18L45 21Q44 33 32 33H-28Q-44 33 -45 21Z':
        cat?'M-48 -16Q-30 -31 31 -33L58 -36Q47 37 2 38Q-44 40 -48 -16Z':
        'M-46 -5C-46 -58 47 -56 47 -5C47 60 -46 58 -46 -5Z';
      path('M46 -11L70 -19',rim,null,color);
      path(lens,rim,sun?'rgba(26,25,32,.91)':'rgba(250,254,255,.07)',color);
      path(rect?'M15 -24l-12 15M24 -24l-8 10':'M5 -35Q26 -33 32 -23',3,null,'rgba(255,255,255,.7)');
      ctx.restore();
    }
    path(`M${-dx*.27} -6Q0 -17 ${dx*.27} -6`,rim,null,color);
  }
  ctx.restore();
}
async function compose(a){
  const g=geometry(a), baby=a.age==='bebe', hair=a.hairstyle;
  const tuft=baby&&['Très courts','Courts'].includes(hair);
  const beard=a.sex!=='f'&&['adulte','senior','ado'].includes(a.age)?a.beard:'Non';
  const fringe=a.fringe==='Oui'&&!['Chauve','Dégarni','En brosse','Dreadlocks','Carré à frange','Banane','Dégradé bouclé','Dégradé ras','Plaqués en arrière','Crête','Mèche rétro','Frange courte','Chignon haut rasé','Doubles macarons','Couronne tressée','Crans rétro','Frange rideau','Tresses à rubans','Chignon flou'].includes(hair);
  const hat=hats[a.accessory];
  const cut=stylesm[hair]||stylesf[hair]||cuts[hair]||(hair==='Natte'?locks.Chignon:locks[hair]);
  const type=stylesm[hair]?'stylesm':stylesf[hair]?'stylesf':cuts[hair]?'coupes':longCuts.has(hair)||hair==='Natte'?'long':'short';
  const [head,wig,extra,cap,rest]=await Promise.all([
    load(['original','aquarelle'].includes(a.style)?'water':a.style),
    cut&&!tuft?load(type):null, (tuft||fringe||hair==='Natte'||beards[beard])?load('extras'):null,
    hat?load('hats'):null, ['Sourire discret','Étonné','Sérieux','Serein','Clin d’œil','Rire'].includes(a.expression)?load('neutral'):null
  ]);
  const c=canvas(720,1060),ctx=c.getContext('2d');
  ctx.translate(360,390);
  const piece=(img,spec,kind='extras')=>ctx.drawImage(pigment(img,spec,a,kind),...spec.slice(4));
  const size=face(a,g,head,rest);
  ctx.drawImage(size,-g.w/2,-200-7*g.sy,g.w,400+14*g.sy);
  if(a.expression==='Étonné'){
    ctx.save();ctx.translate(0,g.mouth+2);
    ctx.scale(({Fine:.8,Large:1.2}[a.mouth]||1)*g.w/300,1);
    const mono=['trait','crayon'].includes(a.style);
    const shadow=ctx.createRadialGradient(0,-4,2,0,1,25);
    shadow.addColorStop(0,mono?'#151515':'#32191c');
    shadow.addColorStop(.71,mono?'#474747':'#78323a');
    shadow.addColorStop(1,mono?'#9b9b9b':'#c77d68');
    ctx.beginPath();ctx.ellipse(0,0,18,21,-.08,0,7);
    ctx.fillStyle=shadow;ctx.fill();
    ctx.strokeStyle=mono?'#434343':'#813f36';ctx.lineWidth=1.6;ctx.stroke();
    ctx.fillStyle=mono?'#bcbcbc':'#cc726b';ctx.fill(new Path2D('M-12 11Q-2 3 12 11Q1 23 -12 11'));
    ctx.restore();
  }
  if(['Trois jours','Collier de barbe','Favoris'].includes(beard)){
    ctx.save();ctx.globalCompositeOperation='source-atop';ctx.scale(g.w/300,1);
    const fuzz=dye[a.haircolor]||dye.brun, mono=['trait','crayon'].includes(a.style);
    const side=beard==='Favoris', short=beard==='Trois jours';
    // Limiter la repousse à la joue et au menton en suivant la mâchoire.
    let seed=9103;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<13500;i++){
      const x=(random()-.5)*257,y=random()*201,xx=x*x;
      const edge=side?Math.abs(x)-103-y*.06:y-(short?130:163)+xx*.0061;
      if(edge<0||side&&y>85)continue;
      if(!side&&y<g.mouth+27&&Math.abs(x)<73)continue;
      ctx.strokeStyle=mono?'#252525':'rgb('+fuzz.map(v=>Math.round(v*(.41+.38*Math.sin(i)))).join(',')+')';
      ctx.globalAlpha=(short?.11:.34)*(.6+random()*1.8)*unit(edge/21);ctx.lineWidth=short?1.16:1.85;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-x*.012+random()*2-1,y+(short?1+random()*2.2:7));ctx.stroke();
    }
    ctx.restore();
  }
  if(beards[beard]){
    ctx.save();ctx.translate(0,g.mouth-110);ctx.scale(g.w/300,1);
    piece(extra,beards[beard]);ctx.restore();
  }
  gear(ctx,a,g);
  ctx.save();
  ctx.scale(Math.min(g.w/300,hair==='Couettes'?1.04:1.19),1);
  if(hair==='Dégarni'){
    // Mèches suivant les deux tempes, sous le bord du chapeau.
    const color=dye[a.haircolor]||dye.brun;
    for(const sign of [-1,1]){
      ctx.save();ctx.scale(sign,1);
      for(let i=0;i<165;i++){
        const s=(i%25)/25,t=(i%37)/37,h=Math.sin(6.91*i);
        const lum=.6+.7*t;
        const tint=a.style==='crayon'?Array(3).fill(gray(color)):color;
        ctx.strokeStyle=a.style==='trait'?(i%13?'white':'#2f2922'):'rgb('+tint.map(c=>Math.round(c*lum)).join(',')+')';
        ctx.lineWidth=.85+(1+h)*.6;ctx.globalAlpha=.52+t*.41;
        ctx.beginPath();ctx.moveTo(117+14*s+4*h,-90+59*s+21*t);
        ctx.bezierCurveTo(143+9*h,-82+32*s,143+8*s,-48+h*23,128+9*h+11*s,7+14*t-18*s);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  if(tuft)piece(extra,[1340,500,425,350,-85,-232,169,126]);
  if(wig){
    ctx.save();
    if(hat&&a.accessory!=='Nœud')ctx.clip(new Path2D('M-325 -147H325V700H-325Z'));
    if(hair==='Natte')piece(extra,[1025,444,177,442,90,25,125,430]);
    const volume=({Plaqués:-.076,Volumineux:.14}[a.volume]||0);
    if(a.parting==='Inversé')ctx.scale(-1,1);
    // Garder les racines fixes et ajuster la masse au-dessus des tempes.
    const [x,y,w,h]=cut.slice(4);
    const thick=1+volume*.46;
    const rise=Math.min(355+y,Math.max(-28,-(y+105)*volume));
    ctx.drawImage(pigment(wig,cut,a,type),x*thick,y-rise,w*thick,h+rise);

    ctx.restore();
  }
  if(fringe)piece(extra,[450,460,440,380,-152,-226,304,237]);
  if(hat)piece(cap,hat,'hats');
  ctx.restore();
  if(a.jewel==="Boucles d'oreilles"&&!baby){
    for(const sign of [-1,1]){
      ctx.beginPath();ctx.arc(sign*g.w*.435,73,6.6,0,2*Math.PI);
      ctx.fillStyle=['trait','crayon'].includes(a.style)?'white':'#ffd489';ctx.fill();
      ctx.strokeStyle='#534230';ctx.lineWidth=1.5;ctx.stroke();
    }
  }
  return new Promise((ok,fail)=>c.toBlob(blob=>blob?ok(blob):fail(Error('Portrait vide')),'image/webp',.94));
}
// Coordonnées de coupe et points d'appui des vêtements sur un corps de 159 unités.
const lows=[[80,2,214,606,36,-7.2,8.5],[383,0,222,609,37,-7.7,7.7],[683,0,222,609,37,-7.5,7.5],[976,0,238,609,39,-7,6.6],[25,627,290,623,51,-6.2,7],[316,627,326,623,56,-6.9,6.3],[655,627,250,623,41,-7.7,7.8],[925,627,329,623,54,-6.4,6.9]];
const suits=[[27,0,300,743,62,-5,4],[347,0,305,743,63,-4.5,5],[653,0,371,745,77,-5,5],[35,751,274,778,55,-6,5.8],[358,751,300,778,60,-8,6],[710,751,279,778,56,-5.8,5.4]];
const kids=[[7,9,318,731,66,-7.7,6.4],[308,9,369,731,76,-9,6],[675,9,349,731,72,-6.3,6.7],[8,755,312,761,66,-9.7,10],[344,755,324,761,67,-9.3,10],[683,755,335,761,69,-9.5,10.6]];
const feet=[[228,440,454,660,29,227,12,12,.66],[870,1060,1094,1284,0,256,12.4,16,.55],[255,437,450,630,267,293,13.4,28,.54],[850,1057,1092,1300,306,245,12.8,12,.65],[225,436,451,657,566,216,12,11,.77],[843,1049,1099,1309,579,195,12,10,.63],[218,427,452,655,814,210,11.8,11,.72],[851,1054,1086,1299,785,237,13.6,15,.61]];
const objects=[[40,2,357,416],[444,45,370,370],[850,89,372,233],[12,478,391,305],[426,466,394,310],[843,414,392,385],[9,804,404,420],[430,800,376,445],[849,799,381,449]];
const rompers=[[44,0,570,618,138],[642,0,571,618,138],[41,622,550,632,138],[590,622,660,632,157]];
const materials=new Map(),closet=new Map(),jobs=new Map();
function material(img,id,rect,a,color){
 const [x,y,w,h]=rect,key=[id,x,y,color,a.skin,a.style,a.pattern].join(':');
 if(materials.has(key))return materials.get(key);
 const c=canvas(w,h),ctx=c.getContext('2d'),im=crop(img,x,y,w,h),D=im.data;
 const skin=tones[a.skin]||tones.s2,base=[245,202,165],rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
 const line=a.style==='trait',bd=a.style==='bd',pencil=a.style==='crayon',old=a.style==='carte',story=a.style==='enfant';
 const src=a.style==='aquarelle'||a.style==='original'?null:D.slice(), printable=/^[fmk][123]$/.test(id)||id==='baby'||id==='dresses'||id==='junior';
 const print=printable?a.pattern:'Uni';
 const full=id==='dresses'||id==='junior',goods=id==='goods',shoe=id==='shoes';
 const mid=full&&x===653?168:goods?127:shoe?102:135;
 for(let n=0,i=0;n<w*h;n++,i+=4){
   if(D[i+3]<35){D[i+3]=0;continue}
   const R=D[i],G=D[i+1],B=D[i+2],L=.25*R+.63*G+.12*B,px=n%w,py=n/w|0;
   let edge=0;
   if(src&&px>=2&&px<w-2&&py>=2&&py<h-2){
     const t=w*8;
     edge=Math.min(src[i-5],src[i+11],src[i-t+3],src[i+t+3])<117?1:
       unit((Math.abs(src[i+9]-src[i-7])+Math.abs(src[i-t+1]-src[i+t+1])-44)/76)*unit((219-L)/88);
   }

   const u=Math.abs(px/w-.5),v=py/h;
   const body=id==='baby'?v<.094&&u<.129||v>.435&&v<.65&&u<.31:id==='legs'?v>.29:full?v<.165&&u<.31||v<.56&&u>.20||v>.62:v<.176&&u<.22||v>.24&&u>.228;
   const warm=!goods&&!shoe&&body?unit((R-G-5)/18)*unit((R-B-12)/23):0;
   const blue=unit((B-R+1)/22)*unit((B-G+5)/12),light=unit(L/mid),shine=unit((L-mid)/(255-mid));
   let motif=0;
   if(blue>.2&&print&&print!=='Uni'){
     const cell=w/(full?10:12),xx=px/cell,yy=(py+.035*(L-130))/cell+Math.sin(xx*1.6)*.055;
     const dx=xx-Math.round(xx),dy=yy-Math.round(yy);
     if(print==='Pois')motif=unit((.023-dx*dx-dy*dy)*135);
     if(print==='Rayures')motif=unit((.14-Math.abs(dy))*16);
     if(print==='Carreaux')motif=(Math.abs(dx)<.15?.55:0)+(Math.abs(dy)<.15?.45:0);
     if(print==='Fleuri'){
       const petals=.19+.07*Math.cos(5*Math.atan2(dy,dx));
       motif=unit((petals-Math.sqrt(dx*dx+dy*dy))*28);
     }
     motif*=blue;
   }
   const grain=((Math.imul(n^n>>>7,1597334677)>>>24)/255-.5);
   if(line){
     D[i]=D[i+1]=D[i+2]=255-234*Math.max(edge,.88*unit((76-L)/43),motif*.66);continue;
   }
   for(let j=0;j<3;j++){
     let z=mix(D[i+j],rgb[j]*light+(255-rgb[j])*shine,blue);
     z=mix(z,skin[j]*(D[i+j]/base[j])+Math.max(0,L-206)*.23,warm);
     if(motif)z=mix(z,(rgb[1]>161?54:253)*(.52+.48*light),motif*.79);
     if(bd){
       const cel=unit((L-88)/16)*.32+unit((L-146)/17)*.23+.6;
       z=mix(blue>.5&&!motif?rgb[j]*cel:Math.round(z/42)*42,20,unit(edge*1.35));
     }
     if(!old&&!bd&&!pencil&&!story)z+=grain*9;
     if(old){
       const hatch=((px+py*2)%12<2?1:0)*unit((146-L)/83);
       z=mix(mix(z,L,.19)+(j===0?14:j===1?5:-9)+grain*20-hatch*25,[78,47,24][j],edge*.46);
     }
     if(story){
       const pencilStroke=(((px*2+py)%13)<4?-10:6)+grain*42;
       z=mix(z*.96+18+pencilStroke+(z-L)*.26,65,edge*.69);
     }
     D[i+j]=z;
   }
   if(pencil)D[i]=D[i+1]=D[i+2]=mix(75+.69*(D[i]*.27+D[i+1]*.61+D[i+2]*.12)+grain*30-((px+py)%9<2?19:0),47,edge*.68);
 }
 ctx.putImageData(im,0,0);
 if(id==='junior'&&y===9){
   if(x===7)ctx.clearRect(285,520,33,212);
   if(x===308)ctx.clearRect(0,0,27,520);
 }
 return remember(materials,key,c,26);
}
// Une transformation continue de la silhouette habillée conserve les coutures,
// les raccords aux poignets et les positions relatives des accessoires.
function shapeBody(source,a){
  if(a.age==='bebe')return source;
  const sporty=a.build==='Athlétique', rounded=a.build==='Ronde', strong=a.build==='Forte';
  const shoulders=({Fines:-.11,Larges:.135}[a.shoulders]||0)+(sporty?.13:0);
  const waist=({Marquée:-.13,Droite:.065}[a.waist]||0)+(rounded?.15:strong?.08:sporty?-.065:0);
  const hips=({Étroites:-.095,Larges:.13}[a.hips]||0)+(rounded?.1:0);
  const shift=({Longues:-6,Courtes:6}[a.legs]||0);
  if(!shoulders&&!waist&&!hips&&!shift&&!strong)return source;
  const {width:w,height:h}=source,out=canvas(w,h),ctx=out.getContext('2d');
  ctx.imageSmoothingQuality='high';
  for(let y=0;y<h;y++){
    const t=y/5;
    const gain=1+shoulders*falloff((t-15)/29)+waist*falloff((t-45)/29)+hips*falloff((t-70)/32)
      -(rounded||strong?.085:0)*unit((t-89)/44);
    const from=y-5*shift*falloff((t-61)/66);
    ctx.drawImage(source,0,Math.max(0,from),w,1,w*(1-gain)/2,y,w*gain,1);
  }
  return out;
}

async function wardrobe(a){
 const baby=a.age==='bebe',child=a.age==='enfant',all=a.full>=0;
 const base=a.shirt>=24?'f3':a.shirt>=16?'m3':(child?'k':a.sex==='m'?'m':'f')+(a.shirt<8?'1':'2');
 const suit=child?'junior':'dresses';
 const ids=baby?['baby']:all?[suit,'shoes']:[base,'legs','shoes'];
 if(a.prop||a.scarf)ids.push('goods');
 const atlas=Object.fromEntries(await Promise.all(ids.map(async id=>[id,await load(id)])));
 const c=canvas(540,810),ctx=c.getContext('2d');
 ctx.scale(5,5);ctx.translate(54,0);ctx.imageSmoothingQuality='high';
 const tile=(id,rect,col)=>material(atlas[id],id,rect,a,col);
 const mono=['trait','crayon'].includes(a.style),accent=mono?'#454545':a.trim,metal=mono?'#545454':'#a67538';
 const add=(i,x,y,w,h,ang=0)=>{
   ctx.save();ctx.translate(x,y);ctx.rotate(ang);
   ctx.drawImage(tile('goods',objects[i],a.trim),-w/2,0,w,h);ctx.restore();
 };
 const line=(d,w,color)=>{
   const p=new Path2D(d);
   ctx.strokeStyle=mono?'#222':'#573b31';ctx.lineWidth=w+.35;ctx.stroke(p);
   ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke(p);
 };
 if(baby){
   const b=rompers[a.romper],w=b[4];
   ctx.drawImage(tile('baby',b,a.top),-w/2,0,w,159);
   if(a.prop===7)add(7,3,76,54,70,.06);
 }else{
   const rect=all?(child?kids:suits)[a.full]:lows[a.pants];
   const w=rect[4],left=-w/2-(all&&a.full===1?(child?2.8:2.2):0);
   const bridal=all&&a.full===2&&!child,hem=all?0:51;
   const cloth=tile(all?suit:'legs',rect,all?a.top:a.bottom);
   const legs=()=>ctx.drawImage(cloth,left,hem,w,(bridal?158:151)-hem);
   if(!bridal){
     // Les tiges des bottes recouvrent le bas de jambe, même sur un cargo.
     if(a.foot===2){
       ctx.save();ctx.beginPath();ctx.rect(-54,0,108,child?131:134);ctx.clip();legs();ctx.restore();
     }else legs();
   }
   const [l,r,l2,r2,t,sh,sw,high,center]=feet[a.foot];
   for(let j=0;j<2;j++){
     const sx=j?l2:l,end=j?r2:r,at=rect[j+5],height=high*(child?1.12:1);
     const width=sw*(child?1.15:1)*(a.foot===2&&!all&&[0,1,2,6].includes(a.pants)?1.11:1),pos=at-width*(j?1-center:center);
     if(a.foot!==2){
       ctx.fillStyle=mono?(a.style==='trait'?'#fff':'#c6c6c6'):'rgb('+(tones[a.skin]||tones.s2).join(',')+')';
       ctx.beginPath();ctx.ellipse(at,150,child?3.75:2.86,3.8,0,0,Math.PI*2);ctx.fill();
     }
     ctx.drawImage(tile('shoes',[sx,t,end-sx,sh],a.shoes),pos,159-height,width,height);
   }
   if(bridal)legs();
   else if(a.foot===2&&(all&&a.full!==0||!all&&[5,7].includes(a.pants))){
     ctx.save();ctx.beginPath();ctx.rect(-54,0,108,all?144:133);ctx.clip();legs();ctx.restore();
   }
   if(!all){
     const i=a.shirt%8,sx=i%4*384;
     const sprite=tile(base,[sx,a.shirt>=16?(i<4?5:516):i<4?(base==='k1'?17:6):518,384,491],a.top);
     ctx.drawImage(sprite,-31.5-(a.shirt<16&&i%4===0?.85:0),0,63,81);
   }
   if(a.jewel==='Collier'){
     line('M-6 7Q0 35 6 7',.36,metal);
     ctx.fillStyle=metal;ctx.fill(new Path2D('M0 19Q-3 23 0 24Q3 23 0 19Z'));
   }
   const hand=all?(child?27:23):a.shirt>=24?23.6:22;
   if(a.jewel==='Montre'){
     ctx.save();ctx.translate(hand,all?65:66);ctx.rotate(-.07);
     line('M-3.1 0Q0 .9 3.1 0',2.45,accent);
     ctx.beginPath();ctx.arc(.16,.12,1.85,0,7);ctx.fillStyle='#fffae5';ctx.fill();
     ctx.strokeStyle=metal;ctx.lineWidth=.52;ctx.stroke();line('M.16 -1v1l1 .7',.32,'#383532');ctx.restore();
   }
   switch(a.prop){
     case 3:line('M12 7Q3 27 -21 54',1.64,accent);add(3,-21,52,22,17,.10);break;
     case 4:line('M-7 6Q-8 22 -6 33M7 6L6 33',.94,accent);add(4,0,31,16,12);break;
     case 5:line('M-16 8Q-21 27 -17 40M-9 5Q-16 23 -15 39',2.15,accent);add(5,-23,34,21,24,.12);break;
     case 6:add(6,-hand-2,73,21,23,.09);break;
     case 7:add(7,-hand-1,62,20,25,-.2);break;
     case 8:add(8,-hand-10,52,24,31,-.42);break;
   }
 }
 if(a.scarf===1)add(0,0,baby?6:1,baby?69:26,baby?76:36);
 if(a.scarf===2)add(1,baby?8:3,baby?6:3,baby?58:21,baby?55:20);
 if(a.scarf===3)add(2,0,baby?12:9,baby?32:11,baby?21:6.5);
 const finished=shapeBody(c,a);
 return new Promise((ok,fail)=>finished.toBlob(blob=>{
   if(!blob)return fail(Error('Tenue vide'));
   const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(blob);
 },'image/webp',.94));
}
// Une seule transaction visuelle par personnage. Le visage et le corps
// partagent le même cycle de chargement, même si l'un est déjà en cache.
const queue=[],active=new WeakSet();
let busy=0;
function cached(map,inflight,key,build,limit){
  if(map.has(key))return Promise.resolve(map.get(key));
  if(!inflight.has(key)){
    const task=build(JSON.parse(key)).then(url=>remember(map,key,url,limit)).finally(()=>inflight.delete(key));
    inflight.set(key,task);
  }
  return inflight.get(key);
}
function attach(image,url){
  return new Promise((ok,fail)=>{
    if(!image)return fail(Error('Calque manquant'));
    const timer=setTimeout(()=>end(false),12000);
    function end(valid){
      clearTimeout(timer);
      image.onload=image.onerror=null;
      valid?ok():fail(Error('Décodage de l’illustration'));
    }
    image.onload=()=>end(true);
    image.onerror=()=>end(false);
    image.setAttribute('href',url);
  });
}
async function render(node){
  const {atelier,suit}=node.dataset;
  const head=node.querySelector(':scope > image[data-head]');
  const body=node.querySelector(':scope > image[data-body]');
  try{
    const [portrait,outfit]=await Promise.all([
      cached(rendered,pending,atelier,async a=>{
        const url=await asURL(await compose(a));
        if(a.photoRef&&!references.has(a.photoRef))throw Error('Photo retirée');
        return url;
      },35),
      suit?cached(closet,jobs,suit,wardrobe,27):null
    ]);
    if(!node.isConnected)return;
    await Promise.all([attach(head,portrait),outfit&&attach(body,outfit)]);
    if(!node.isConnected)return;
    if(outfit){
      node.dataset.dressed='true';
      node.querySelector(':scope > [data-outline]')?.remove();
    }else{
      for(const el of node.querySelectorAll('[data-vector]'))if(el.closest('[data-atelier]')===node)el.remove();
    }
    node.dataset.painted='true';
    delete node.dataset.failed;
  }catch(error){
    head?.removeAttribute('href'); body?.removeAttribute('href');
    node.dataset.failed='true';
    console.warn('Aperçu simplifié',error);
  }finally{
    delete node.dataset.waiting;
    active.delete(node);
  }
}
function asURL(blob){
  return new Promise((ok,fail)=>{
    const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(blob);
  });
}
function drain(){
  while(queue.length&&busy<4){
    const node=queue.shift();
    if(!node.isConnected){active.delete(node);continue}
    busy++;
    render(node).finally(()=>{busy--;requestAnimationFrame(drain)});
  }
}
function draw(node){
  if(active.has(node)||node.dataset.painted)return;
  active.add(node);
  node.setAttribute('data-waiting','');
  if(node.closest('#fpPreview,#lookImage,.look-strip,.pbig'))queue.unshift(node);else queue.push(node);
  if(busy<4)drain();
}
document.addEventListener('click',e=>{
  if(e.target.closest('#retryArt'))document.querySelectorAll('#lookImage [data-failed]').forEach(draw);
});
window.addEventListener('online',()=>document.querySelectorAll('[data-failed]').forEach(draw));

const lazy=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
    lazy.unobserve(entry.target);
    if(entry.target.isConnected)draw(entry.target);
  }
},{rootMargin:'160px'});
function scan(root){
  if(root.nodeType!==1)return;
  if(root.hasAttribute('data-atelier'))draw(root);
  for(const el of root.querySelectorAll('[data-atelier]')){
    if(el.closest('.vchip,.tpl')){
      el.setAttribute('data-waiting','');
      lazy.observe(el);
    }
    else draw(el);
  }
}
new MutationObserver(records=>{
  for(const record of records){
    for(const node of record.removedNodes)if(node.nodeType===1)node.querySelectorAll('[data-atelier]').forEach(n=>lazy.unobserve(n));
    record.addedNodes.forEach(scan);
  }
}).observe(document.body,{subtree:true,childList:true});
})();
