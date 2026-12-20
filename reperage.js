// Une seule image par vue. Les associations sont explicites, sans reconnaissance automatique.
'use strict';
const Reperage=(()=>{
  function mark(view,who,points){
    const ordered=[...points.slice(0,2).sort((a,b)=>a.x-b.x),points[2]];
    const g=Carnet.geometry(ordered);
    for(const [person,other] of view.marks){
      if(person!==who&&Math.hypot(g.x-other.x,g.y-other.y)<.68*Math.max(g.d,other.d))
        throw Error('Ce visage est déjà repéré pour '+(person.name.trim()||'une autre personne')+'. Choisissez un autre visage ou retirez ses repères.');
    }
    view.marks.set(who,g);
  }
  function paint(ctx,view,who,scale){
    const width=ctx.canvas.width,height=ctx.canvas.height;
    for(const [person,g] of view.marks){
      const color=who===person?'#006261':'#2f4964';
      ctx.save();ctx.translate(g.x,g.y);ctx.rotate(g.theta);
      const path=()=>{
        ctx.beginPath();ctx.ellipse(0,.14*g.d,1.13*g.d,1.58*g.d,0,0,Math.PI*2);
      };
      path();ctx.lineWidth=4*scale;ctx.strokeStyle='white';ctx.stroke();
      ctx.lineWidth=2.2*scale;ctx.strokeStyle=color;ctx.stroke();ctx.restore();
      ctx.save();ctx.scale(scale,scale);
      ctx.font='600 13px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
      const text=person.name.trim()||'Visage',w=Math.min(width/scale-2,100,ctx.measureText(text).width+14);
      const x=Math.min(width/scale-w/2-1,Math.max(w/2+1,g.x/scale));
      let y=(g.y-1.42*g.d)/scale-7;
      if(y<12)y=Math.min(height/scale-12,(g.y+1.79*g.d)/scale+7);
      ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x-w/2,y-10,w,20,7);ctx.fill();
      ctx.fillStyle='white';ctx.fillText(text,x,y,w-9);ctx.restore();
    }
  }
  // Recadrage sans déformation. Le masque exclut les autres visages marqués et les coins de la photo.
  function crop(view,person,w=720){
    const g=view.marks.get(person);
    const c=Carnet.canvas(w,Math.round(w*7/6)),b=c.getContext('2d');
    b.fillStyle='#f7f6f1';b.fillRect(0,0,c.width,c.height);
    b.save();b.translate(w/2,w*.535);b.scale(w/3.28,w/3.28);
    b.beginPath();b.ellipse(0,.046,1.54,1.79,0,0,2*Math.PI);b.clip();
    b.scale(1/g.d,1/g.d);b.rotate(-g.theta);b.translate(-g.x,-g.y);
    b.imageSmoothingQuality='high';b.drawImage(view.image,0,0);
    for(const [other,o] of view.marks)if(person!==other){
      b.save();b.translate(o.x,o.y);b.rotate(o.theta);
      b.beginPath();b.ellipse(0,.14*o.d,1.18*o.d,1.62*o.d,0,0,2*Math.PI);b.fill();b.restore();
    }
    b.restore();return c;
  }
  function viewsFor(refs,who){return refs.filter(v=>v.marks.has(who))}
  async function prepare(refs,people){
    const list=[];
    for(const person of people){
      const sources=[];
      for(const view of viewsFor(refs,person)){
        const c=crop(view,person);
        try{
          const data=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.95));
          if(!data)throw Error('Recadrage impossible. Réessayez avec des photos plus petites.');
          sources.push(data);
        }finally{c.width=c.height=1}
      }
      if(sources.length)list.push({person,sources});
    }
    return list;
  }
  return {mark,paint,crop,viewsFor,prepare};
})();
