// Une seule composition pour la collection, l’éditeur, les dossiers reçus et l’impression.
'use strict';
const Toiles=(()=>{
  const styles={
    aquarelle:{title:'Aquarelle lumineuse',short:'Aquarelle',paper:'#fffdf7',ink:'#234945',accent:'#916440'},
    crayon:{title:'Crayon de papier, fait main',short:'Crayon',paper:'#fcfbf6',ink:'#37383b',accent:'#666366'},
    trait:{title:'Trait minimaliste noir et blanc',short:'Trait noir',paper:'#ffffff',ink:'#161616',accent:'#373737'},
    carte:{title:'Carte ancienne douce',short:'Carte ancienne',paper:'#fff6df',ink:'#51321f',accent:'#86522e'},
    bd:{title:'BD réaliste en couleurs',short:'BD couleur',paper:'#fffcef',ink:'#172f43',accent:'#8b4123'},
    enfant:{title:'Livre pour enfants',short:'Jeunesse',paper:'#fffcf0',ink:'#265281',accent:'#ae4d35'}
  };
  const names={
    naissance:['Naissance','Nuit étoilée','Naissance'],
    couple:['Couple','Deux chemins','Rencontre'],
    anniversaire:['Anniversaire','Les années','Naissance'],
    mariage:['Mariage','Vers le grand jour','Rencontre'],
    autre:['Autre','Carte au trésor','Départ']
  };
  const examples={
    naissance:['La première année de Léa','2025-03-12','2026-03-12',[
      ['2025-04-24','Premier sourire','sourire'],['2025-07-19','En vacances','ship'],
      ['2025-11-08','Bonjour, Moka','puppy'],['2025-12-25','Premier Noël','noel'],['2026-02-02','Premiers pas','steps']]],
    couple:['Camille & Tom, notre chemin','2018-06-02','2026-06-02',[
      ['2018-06-02','Notre rencontre','rencontre'],['2019-08-10','Premier voyage','ship'],
      ['2021-01-15','Emménagement','house'],['2022-05-01','Moka arrive','puppy'],['2025-02-14','Fiançailles','fiancailles']]],
    anniversaire:['Les 50 ans de Paul','1976-05-04','2026-05-04',[
      ['1982-09-01','Entrée à l’école','school'],['1998-07-01','Diplôme','cap'],['2003-06-14','Mariage','chapel'],
      ['2006-03-02','Naissance de Jade','cradle'],['2015-08-01','Tour du monde','ship']]],
    mariage:['Inès & Hugo, le grand jour','2019-09-21','2026-06-20',[
      ['2019-09-21','Notre rencontre','rencontre'],['2020-07-10','Premier voyage','ship'],
      ['2021-10-01','Notre chez-nous','house'],['2025-01-01','La demande','fiancailles'],['2026-06-20','Nos alliances','chapel']]],
    autre:['La grande aventure de Sam','2024-01-10','2024-12-20',[
      ['2024-02-01','Lisbonne','ship'],['2024-05-12','Concert à Rio','music'],['2024-08-03','Un chiot adopté','puppy'],
      ['2024-11-02','Brevet de plongée','cap'],['2024-12-20','De retour','house']]]
  };
  const keys=Object.keys(names),drawings=Object.keys(styles);
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const dates=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',year:'numeric'});
  const fmt=d=>{const time=new Date(d+'T12:00');return isNaN(time)?'':dates.format(time)};
  const serif="'IM Fell English',Georgia,serif";
  const family=style=>style==='bd'?'Trebuchet MS,Arial,sans-serif':style==='enfant'?'Comic Sans MS,Trebuchet MS,sans-serif':serif;
  const background=(k,style)=>'assets/routes/'+(style==='crayon'?'':style+'/')+k+'.webp';
  const picture=(k,style)=>'assets/evenements/'+style+'/'+k+'.webp';
  // Les décors « carte » et « jeunesse » réservent le milieu de la feuille aux étapes.
  // Les tracés reprennent les deux extrémités peintes, dans le repère du paysage.
  function trail(style,k,id){
    if(style!=='carte'&&style!=='enfant')return '';
    const junior=style==='enfant',travel=k==='autre';
    const start=junior?(travel?'M117 111 C25 158 152 153 156 187':'M141 107 C21 159 149 142 156 187'):
      'M109 106 C-29 145 146 140 156 185';
    const finish=travel&&!junior?'C82 276 117 278 108 303':junior?'C83 278 131 272 102 303':'C81 280 118 282 83 298';
    const curve=start+' C164 222 64 207 72 249 '+finish;
    const edge=junior?'#d8a152':'#a47843';
    return `<defs>
      <linearGradient id="${id}-join" x2="0" y2="1">
        <stop stop-color="white" stop-opacity="0"/><stop offset=".18" stop-color="white"/>
        <stop offset=".88" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/>
      </linearGradient>
      <mask id="${id}-trail" maskUnits="userSpaceOnUse" x="0" y="98" width="240" height="210">
        <rect y="98" width="240" height="210" fill="url(#${id}-join)"/>
      </mask></defs><g transform="translate(24 164) scale(3 3.04)" fill="none" stroke-linecap="round" mask="url(#${id}-trail)">
      <path d="${curve}" stroke="${edge}" opacity=".28" stroke-width="15"/>
      <path d="${curve}" stroke="${junior?'#ffe9b2':'#fff2cd'}" opacity=".92" stroke-width="13.5"/>
      <path d="${curve}" stroke="${edge}" stroke-dasharray="1 4.7" stroke-width="1.25" opacity=".78"/>
      <path d="${curve}" transform="translate(1.7 1.4)" stroke="${edge}" stroke-width="12.5" stroke-dasharray=".25 1.5" opacity=".09"/>
    </g>`;
  }
  function lines(title){
    const words=title.trim().split(/\s+/),parts=[''];
    for(let w of words){
      const last=parts.length-1,joined=(parts[last]+' '+w).trim();
      if(joined.length<=18)parts[last]=joined;
      else if(last===1){parts[last]=parts[last].slice(0,17)+'…';break}
      else if(!parts[last])parts[last]=w.slice(0,17)+'…';
      else parts.push(w.length>18?w.slice(0,17)+'…':w);
    }
    return parts;
  }
  let sequence=0;
  function compose({k,style,title,start,end,origin,events,intro=false}){
    const id='canvas'+(++sequence),{ink,accent,paper}=styles[style];
    const graphite=style==='crayon',comic=style==='bd',mono=style==='trait';
    const art=background(k,style),n=events.length,diameter=n>5?158:182,r=diameter/2;
    const span=n<2?0:n===2?384:n===3?590:n<6?675:812;
    const width=Math.max(1,title.length);
    const font=Math.min(48,Math.max(19,Math.floor(660/(width*(comic||style==='enfant' ? .565 : .49)))));
    const text=(x,y,size,str,more='')=>`<text x="${x}" y="${y}" font-size="${size}" ${more}>${esc(str)}</text>`;
    const fade=graphite?'':`<linearGradient id="${id}-fade" x2="0" y2="1">
      <stop stop-color="${paper}"/><stop offset=".052" stop-color="${paper}" stop-opacity="0"/>
      <stop offset=".94" stop-color="${paper}" stop-opacity="0"/><stop offset="1" stop-color="${paper}"/></linearGradient>`;
    const dims=graphite?'x="0" y="0" width="768" height="1563"':'x="24" y="164" width="720" height="1307"';
    const vignette=`<radialGradient id="${id}-wash">
      <stop offset="0" stop-color="${paper}"/><stop offset=".66" stop-color="${paper}"/>
      <stop offset=".82" stop-color="${paper}" stop-opacity=".94"/><stop offset="1" stop-color="${paper}" stop-opacity="0"/>
      </radialGradient>`;
    const dateLine=start&&end?'du '+fmt(start)+' au '+fmt(end):'';
    const divider=`<g stroke="${accent}" stroke-width="1.4" fill="none" opacity=".78">
      <path d="M253 139H364 M404 139H515"/>
      <path fill="${accent}" d="M384 130Q385 138 394 139Q385 140 384 148Q383 140 374 139Q383 138 384 130Z"/></g>`;
    const frame=graphite?'':`<rect x="14" y="14" width="740" height="1535" stroke="${accent}" stroke-width="${comic?3:1.75}" fill="none" opacity=".65"/>
      <path d="M24 1535v-36m0 36h36M744 1535v-36m0 36h-36M24 24v36m0-36h36M744 24v36m0-36h-36" stroke="${accent}" fill="none" stroke-width="2.25"/>`;
    const scenes=events.map((event,i)=>{
      const x=i%2?151:617,y=Math.round(787+span/2-i*span/Math.max(1,n-1));
      const labels=lines(event.title),p=y+r+9;
      const titleLines=labels.map((line,j)=>text(x,p+31+j*27,Math.min(28,Math.round(434/line.length)),line)).join('');
      const svg=event.scene||`<image href="${esc(event.img)}" width="240" height="240" preserveAspectRatio="xMidYMid meet"/>`;
      return `<g class="rv${event.pop?' pop':''}" style="--d:${(.35+(i+1)*1.5/Math.max(n,1)).toFixed(2)}s">
        <ellipse cx="${x}" cy="${y}" rx="${r+36}" ry="${r+34}" fill="url(#${id}-wash)"/>
        <ellipse cx="${x}" cy="${p+14*labels.length}" rx="151" ry="${labels.length>1?66:52}" fill="url(#${id}-wash)"/>
        <g data-memory-art="" transform="translate(${x-r} ${y-r}) scale(${diameter/240})" style="mix-blend-mode:multiply">${svg}</g>
        <g paint-order="stroke" stroke="${paper}" stroke-width="5" stroke-linejoin="round">
          ${text(x,p,21,fmt(event.date),'font-style="italic" fill="'+accent+'"')}${titleLines}
        </g></g>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1563" class="${intro?'intro':''}" role="img"
      aria-label="${esc(title+' · '+styles[style].title)}" data-canvas="${k}" data-medium="${style}">
      <defs>${fade}${vignette}${mono?`<filter id="${id}-bw" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/></filter>`:''}</defs>
      <rect width="768" height="1563" fill="${paper}"/>
      <image href="${art}" ${dims} preserveAspectRatio="none" ${mono?'filter="url(#'+id+'-bw)"':''}/>
      ${trail(style,k,id)}${graphite?'':`<rect ${dims} fill="url(#${id}-fade)"/>`}${frame}
      <g text-anchor="middle" fill="${ink}" font-family="${family(style)}">
        <g class="m-ttl" font-weight="${comic?'bold':'normal'}">
        ${text(384,77,font,title,width>50?'textLength="650" lengthAdjust="spacingAndGlyphs"':'')}
        ${text(384,113,24,dateLine,'font-style="italic" fill="'+accent+'"')}${divider}</g>
        ${scenes}
        ${text(384,1518,23,origin+(start?' · '+fmt(start):''))}
      </g></svg>`;
  }
  function example(k,style){
    const [title,start,end,moments]=examples[k];
    const events=moments.map(([date,title,pic])=>({date,title,img:picture(pic,style)}));
    return compose({k,style,title,start,end,origin:names[k][2],events});
  }
  function dropdown(style){
    return `<label class="medium-select"><img src="${picture('house',style)}" alt="">
      <select aria-label="Style de dessin" data-medium-select>${drawings.map(k=>`<option value="${k}" ${k===style?'selected':''}>${styles[k].title}</option>`).join('')}</select>
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></label>`;
  }
  function swatches(style){
    return `<div class="medium-list" role="group" aria-label="Style de dessin">${drawings.map(k=>`<button type="button" aria-label="${styles[k].title}" title="${styles[k].title}" data-style-choice="${k}" aria-pressed="${k===style}"><img width="40" height="40" src="${picture('house',k)}" alt=""><span>${styles[k].short}</span></button>`).join('')}</div>`;
  }
  const zoomIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="6.8"/><path d="M10 7v6M7 10h6m-1 2 7 7"/></svg>';
  const move=(dir,label)=>`<button type="button" class="turn-canvas" data-turn="${dir}" aria-label="${label}"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${dir===1?'M7 4l6 6-6 6':'M13 4l-6 6 6 6'}"/></svg></button>`;
  function navigation(k){
    return `<div class="canvas-nav">${move(-1,'Modèle précédent')}<label><select aria-label="Contexte de l’affiche" data-story>${keys.map(key=>`<option value="${key}" ${k===key?'selected':''}>${names[key][0]}</option>`).join('')}</select></label>${move(1,'Modèle suivant')}</div>`;
  }
  function mount(el,{style='aquarelle',onStyle,onStart}={}){
    let current='naissance';
    const compact=matchMedia('(max-width:800px), (max-height:500px) and (max-width:1000px)');
    compact.addEventListener('change',()=>paint(false));
    const dialog=document.createElement('dialog');
    dialog.className='canvas-zoom';dialog.setAttribute('aria-label','Aperçu du modèle');
    document.body.append(dialog);
    el.innerHTML=`<div class="canvas-heading"><h2 id="tplshowT">Un modèle pour chaque histoire</h2>
      <p>Choisissez un style pour comparer les cinq décors.</p></div>
      <div class="canvas-tools">${swatches(style)}${dropdown(style)}</div>
      <div class="canvas-switch">${navigation(current)}</div>
      <div class="canvas-grid" id="tgrid"></div><div class="canvas-sr" role="status"></div>`;
    const grid=el.querySelector('#tgrid');
    dialog.innerHTML=`<div class="canvas-heading"><h2>Votre modèle</h2><button class="canvas-close" type="button" aria-label="Fermer l’aperçu">×</button></div>
      <div class="canvas-settings">${navigation(current)}${dropdown(style)}${swatches(style)}
        <div class="canvas-detail"></div></div>
      <div class="canvas-large"></div><button type="button" class="canvas-create" data-start>Créer mon affiche</button>`;
    const sync=container=>{
      container.querySelectorAll('[data-style-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.styleChoice===style)));
      const field=container.querySelector('[data-medium-select]');
      field.value=style;field.previousElementSibling.src=picture('house',style);
      container.querySelector('[data-story]').value=current;
    };
    function paint(rebuild=true){
      if(rebuild)grid.innerHTML=keys.map(k=>`<article class="canvas-card" data-context="${k}">
        <button type="button" class="canvas-view" data-inspect="${k}" aria-label="Agrandir · ${names[k][1]} · ${styles[style].short}">
          <span class="canvas-print">${example(k,style)}</span><span class="canvas-lens">${zoomIcon}</span>
        </button>
        <div class="canvas-caption"><span>${names[k][0]}</span><h3>${names[k][1]}</h3></div>
        <button class="canvas-create" type="button" data-start="${k}" aria-label="Choisir ${names[k][1]} en style ${styles[style].short}">Choisir ce modèle</button>
      </article>`).join('');
      for(const card of grid.children)card.classList.toggle('selected',card.dataset.context===current);
      sync(el);
      el.querySelector('.canvas-heading h2').textContent=compact.matches?names[current][1]:'Un modèle pour chaque histoire';
      el.querySelector('.canvas-sr').textContent=names[current][1]+' · '+styles[style].title;
      if(dialog.open){
        sync(dialog);dialog.querySelector('.canvas-large').innerHTML=example(current,style);
        dialog.querySelector('[data-start]').dataset.start=current;
        dialog.querySelector('h2').textContent=names[current][1];
        const moments=examples[current][3];
        dialog.querySelector('.canvas-detail').innerHTML=`<h3>${styles[style].title}</h3>
          <div>${[moments[0],moments[2],moments[4]].map(([,label,pic])=>
            `<figure><img alt="" src="${picture(pic,style)}"><figcaption>${esc(label)}</figcaption></figure>`).join('')}</div>`;
      }
    }
    function choose(value,notify=true){
      if(value===style||!drawings.includes(value))return;
      style=value;paint();if(notify)onStyle?.(value);
    }
    function select(k){
      if(!keys.includes(k))return;
      current=k;paint(false);
    }
    for(const box of [el,dialog]){
      box.addEventListener('change',e=>{
        if(e.target.matches('[data-medium-select]'))choose(e.target.value);
        if(e.target.matches('[data-story]'))select(e.target.value);
      });
      box.addEventListener('click',e=>{
        if(e.target===dialog){dialog.close();return}
        const b=e.target.closest('button');
        if(!b)return;
        if(b.classList.contains('canvas-close'))dialog.close();
        else if(b.dataset.styleChoice)choose(b.dataset.styleChoice);
        else if(b.dataset.turn)select(keys[(keys.indexOf(current)+Number(b.dataset.turn)+keys.length)%keys.length]);
        else if(b.dataset.inspect){
          dialog.showModal();select(b.dataset.inspect);
        }else if(b.dataset.start){
          const k=b.dataset.start;
          if(dialog.open)dialog.close();
          if(onStart)onStart(k,style);
          else location.assign('index.html?modele='+k+'&dessin='+style+'#creer');
        }
      });
    }
    dialog.onclose=()=>dialog.querySelector('.canvas-large').replaceChildren();
    paint();
    return {setStyle:value=>choose(value,false),select};
  }
  return {compose,styles,keys,names,drawings,example,dropdown,mount,background,picture};
})();
