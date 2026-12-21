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
  // Récits de démonstration. Ne jamais copier leurs personnages dans le brouillon.
  const names={
    naissance:['Naissance','Le ruban de Lou','Naissance'],
    couple:['Couple','Un vélo pour deux','Rencontre'],
    anniversaire:['Anniversaire','Les lacets du lac','Naissance'],
    mariage:['Mariage','Sous le figuier','Rencontre'],
    autre:['Autre','Le sentier des douaniers','Départ']
  };
  const stories={
    naissance:{
      title:'La première année de Lou',place:'Granville',
      line:'Tu tenais encore ton lapin par l’oreille.',
      description:'Du berceau aux premiers pas, un ruban se déroule entre les nuages.',
      moments:[
        ['2024-09-17','Le grand lit','À la maternité, ce lapin nous semblait minuscule. Posé à côté de toi dans le berceau, il prenait toute la place.'],
        ['2025-03-19','La bonne oreille','Tu as fait ta première dent sur son oreille gauche. La droite, tu la gardais pour t’endormir.'],
        ['2025-09-17','Trois pas et demi','Papa avait tendu les bras. Tu as fait trois pas et demi, le lapin serré contre toi. On a oublié de filmer.']
      ]
    },
    couple:{
      title:'Jeanne & Malo',place:'Nantes',
      line:'Tout ça pour une roue à plat.',
      description:'Deux rues sous la pluie, un pont sur la Loire et une maison jaune.',
      moments:[
        ['2018-10-06','La crevaison','Il a sorti une rustine de sa poche. J’ai tenu le parapluie. La librairie a fermé avant qu’on ait fini de bavarder.'],
        ['2019-05-12','Le tandem','Pour notre premier dimanche sur les bords de Loire, on a loué un tandem. Au bout du pont, on riait trop pour pédaler.'],
        ['2024-08-31','La maison jaune','On a mangé des crêpes assis sur les cartons, à Trentemoult. Il restait juste assez de place dans l’entrée pour nos deux vélos.']
      ]
    },
    anniversaire:{
      title:'Les 60 ans d’André',place:'Lac d’Annecy',
      line:'Papa, tu prends encore la route du col ?',
      description:'Une vieille deux-chevaux, trois générations et les virages au-dessus du lac.',
      moments:[
        ['1974-04-14','La clé de douze','À huit ans, tu connaissais les outils de ton père par cœur. Tu montais sur une caisse pour voir sous le capot.'],
        ['1998-07-26','Les vacances en deuche','Avec la tente sur le toit, on se faisait doubler par les vélos dans la montée. Tu disais que ça laissait le temps de voir le lac.'],
        ['2026-03-29','Le même virage','Pour tes soixante ans, on a caché le gâteau dans le coffre. Ton petit-fils a soufflé la première bougie avant toi.']
      ]
    },
    mariage:{
      title:'Alma & Gabriel',place:'Luberon',
      line:'On a dansé là où tu m’as dit oui.',
      description:'Un chemin de pétales traverse le verger, des fiançailles au bal.',
      moments:[
        ['2023-08-26','Le pique-nique','Tu avais caché la bague dans le panier, entre le pain et les figues. J’ai failli la passer à ton frère avec le fromage.'],
        ['2025-06-13','Les fleurs de Mamie','La veille du mariage, on a cueilli les fleurs du jardin à deux. Mamie a noué mon bouquet avec un ruban de sa robe de mariée.'],
        ['2025-06-14','Notre première danse','Le sapin de Noël a prêté ses guirlandes au figuier. On avait répété une valse pendant des semaines. On a fini pieds nus.']
      ]
    },
    autre:{
      title:'Nora & Oslo, plein ouest',place:'Finistère',
      line:'Il a fait le chemin deux fois. Moi, une.',
      description:'À pied et à quatre pattes, du port de Douarnenez à la pointe du Raz.',
      moments:[
        ['2025-05-02','Les lacets du départ','Sur le quai de Douarnenez, j’ai refait trois fois mes lacets. Oslo tirait déjà sur la laisse. On avait quatre jours devant nous.'],
        ['2025-05-04','Une place sous la tente','Ce soir-là, près de la baie des Trépassés, Oslo a pris le côté sec de la tente. J’ai gardé le café chaud.'],
        ['2025-05-05','Le bout du monde','Au premier rayon de soleil, on a vu le phare de la Vieille. Je croyais que j’allais pleurer. Oslo a aboyé contre une mouette.']
      ]
    }
  };
  const keys=Object.keys(names),drawings=Object.keys(styles);
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const dates=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',year:'numeric'});
  const fmt=d=>{const time=new Date(d+'T12:00');return isNaN(time)?'':dates.format(time)};
  const serif="'IM Fell English',Georgia,serif";
  const family=style=>style==='bd'?'Trebuchet MS,Arial,sans-serif':style==='enfant'?'Comic Sans MS,Trebuchet MS,sans-serif':serif;
  // La peinture est indépendante de la typographie pour garder noms et dates exacts.
  const background=(k,style)=>'assets/chemins/'+style+'/'+k+'.webp';
  const illustration=(k,style)=>'assets/recits/'+style+'/'+k+'.webp';
  const picture=(k,style)=>'assets/evenements/'+style+'/'+k+'.webp';
  function bookPlate({k,style,title,start,end,art,place='',line='',description='',intro=false}){
    const {paper,ink,accent}=styles[style],id='carnet'+(++sequence);
    const comic=style==='bd',width=Math.max(1,title.length);
    const size=Math.max(18,Math.min(54,Math.floor(658/(width*(comic || style==='enfant' ? .565 : .49)))));
    const label=place?place+'   ·   '+(start.slice(0,4)===end.slice(0,4)?start.slice(0,4):start.slice(0,4)+' – '+end.slice(0,4)):
      start&&end?'du '+fmt(start)+' au '+fmt(end):'';
    const note=line||label;
    const h=place?1342:1380,y=place?148:115;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 768 1563" class="storyPlate${intro?' intro':''}" role="img"
      aria-label="${esc([title,label,description,line].filter(Boolean).join(' · '))}" data-canvas="${k}" data-medium="${style}">
      <defs><linearGradient id="${id}-mist" x2="0" y2="1">
        <stop stop-color="${paper}"/><stop offset=".04" stop-color="${paper}" stop-opacity="0"/>
        <stop offset=".965" stop-color="${paper}" stop-opacity="0"/><stop offset="1" stop-color="${paper}"/></linearGradient></defs>
      <rect width="768" height="1563" fill="${paper}"/>
      <image href="${esc(art)}" x="30" y="${y}" width="708" height="${h}" preserveAspectRatio="xMidYMid ${place?'slice':'meet'}"/>
      <rect x="30" y="${y}" width="708" height="${h}" fill="url(#${id}-mist)"/>
      <g text-anchor="middle" fill="${ink}" font-family="${family(style)}">
        <text x="384" y="${place?76:78}" font-size="${size}" font-weight="${comic?'bold':'normal'}" ${width>48?'textLength="652" lengthAdjust="spacingAndGlyphs"':''}>${esc(title)}</text>
        ${place?`<text x="384" y="121" font-style="italic" font-size="29" fill="${accent}">${esc(label)}</text>`:''}
        <text x="384" y="1532" font-style="italic" font-size="${Math.min(31,Math.floor(1200/Math.max(1,note.length)))}">${esc(note)}</text>
      </g></svg>`;
  }
  function example(k,style){
    const story=stories[k],m=story.moments;
    return bookPlate({...story,k,style,start:m[0][0],end:m[2][0],art:illustration(k,style)});
  }
  function reading(k,style,index){
    const {moments}=stories[k], [date,label,description]=moments[index];
    // Dans un cadrage horizontal, centrer les visages plutôt que le bord du papier.
    const focus={naissance:[93,51,6],couple:[91,49,3],anniversaire:[94,49,2],mariage:[90,48,3],autre:[92,44,2]};
    return `<div class="page-illustration" style="--paper:${styles[style].paper};--ink:${styles[style].ink}">
      <div class="page-scene"><img src="${illustration(k,style)}" style="object-position:50% ${focus[k][index]}%" alt=""></div>
      <div class="page-copy" aria-live="polite">
        <time datetime="${date}">${esc(fmt(date))}</time>
        <h3>${esc(label)}</h3><p>${esc(description)}</p>
      </div>
      <div class="read-nav">${move(-1,'Souvenir précédent')}<span>${index+1} / ${moments.length}</span>${move(1,'Souvenir suivant')}</div>
    </div>`;
  }
  // Pour la toise et les formats vectoriels, interpoler les virages de chaque récit.
  // Les points [progression, déport] vont du premier souvenir au dernier.
  const bends={
    naissance:[[0,0],[.13,.53],[.31,-.96],[.51,.91],[.59,.66],[.74,-.45],[.93,.38],[1,.1]],
    couple:[[0,0],[.14,0],[.26,-.32],[.43,.88],[.57,.32],[.73,-.84],[.86,-.52],[1,.53]],
    anniversaire:[[0,.55],[.13,-1],[.25,1],[.37,-.91],[.5,.87],[.59,-.76],[.71,.66],[.79,-.56],[.88,.45],[.95,-.31],[1,.04]],
    mariage:[[0,-.7],[.23,.9],[.36,1],[.47,.24],[.61,-.95],[.77,-.7],[.92,.52],[1,.72]],
    autre:[[0,.06],[.09,.77],[.23,.36],[.28,.6],[.48,-.63],[.59,.92],[.66,.47],[.74,.61],[.89,-.22],[.93,.03],[1,-.82]]
  };
  function offset(k,style,u){
    const knots=bends[k],i=Math.max(1,knots.findIndex(p=>p[0]>=Math.min(1,u)));
    const [a,x]=knots[i-1],[b,y]=knots[i],t=Math.min(1,Math.max(0,(u-a)/(b-a)));
    const left=knots[i-2]||knots[i-1],right=knots[i+1]||knots[i];
    const m=(y-left[1])*(b-a)/(b-left[0]),n=(right[1]-x)*(b-a)/(right[0]-a);
    const curve=x+(y-x)*t*t*(3-2*t)+t*(1-t)*((1-t)*m-t*n);
    const pressure={aquarelle:.96,crayon:1,carte:1.04,bd:1.08,enfant:.92,trait:.9}[style]||1;
    return Math.max(-1.1,Math.min(1.1,curve*pressure));
  }

  // Réserves de papier autour du ruban, du pont, des lacets, de l’arbre et de la falaise.
  // Deux rives, sept places au maximum. Les grandes scènes ont leur propre rythme.
  const banks={
    naissance:[[574,1240],[172,1090],[594,933],[171,778],[568,610],[186,458],[584,274]],
    couple:[[186,1280],[579,1140],[184,947],[588,804],[190,642],[577,499],[181,315]],
    anniversaire:[[567,1299],[164,1120],[593,992],[172,820],[574,665],[176,457],[589,308]],
    mariage:[[571,1270],[183,1117],[570,967],[163,805],[598,649],[201,465],[564,298]],
    autre:[[164,1290],[556,1128],[185,973],[602,795],[165,667],[553,474],[196,319]]
  };
  const features={
    naissance:[[550,1090],[203,704],[559,446]],
    couple:[[197,1170],[214,719],[561,548]],
    anniversaire:[[548,1204],[195,838],[556,474]],
    mariage:[[547,1184],[192,875],[563,456]],
    autre:[[216,1230],[565,808],[186,578]]
  };
  function spot(k,style,n,i){
    const pair=n===1?[1]:n===2?[0,2]:[0,1,2];
    const indices={4:[0,2,3,5],5:[0,1,3,4,6],6:[0,1,2,3,4,5],7:[0,1,2,3,4,5,6]};
    const [x,y]=n<4?features[k][pair[i]]:banks[k][indices[n][i]];
    const d=n===1?288:n<4?244:n<6?204:174;
    const dx=Math.round(15*offset(k,style,1-y/1563));
    return [Math.max(156,Math.min(x+dx,612)),y,d];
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
    const comic=style==='bd',mono=style==='trait';
    const art=background(k,style),n=events.length;
    const width=Math.max(1,title.length);
    const font=Math.min(48,Math.max(19,Math.floor(660/(width*(comic||style==='enfant' ? .565 : .49)))));
    const text=(x,y,size,str,more='')=>`<text x="${x}" y="${y}" font-size="${size}" ${more}>${esc(str)}</text>`;
    const fade=`<linearGradient id="${id}-fade" x2="0" y2="1">
      <stop stop-color="${paper}"/><stop offset=".052" stop-color="${paper}" stop-opacity="0"/>
      <stop offset=".94" stop-color="${paper}" stop-opacity="0"/><stop offset="1" stop-color="${paper}"/></linearGradient>`;
    const dims='x="24" y="146" width="720" height="1344"';
    const vignette=`<radialGradient id="${id}-wash">
      <stop offset="0" stop-color="${paper}"/><stop offset=".66" stop-color="${paper}"/>
      <stop offset=".82" stop-color="${paper}" stop-opacity=".94"/><stop offset="1" stop-color="${paper}" stop-opacity="0"/>
      </radialGradient>`;
    const dateLine=start&&end?'du '+fmt(start)+' au '+fmt(end):'';
    const scenes=events.map((event,i)=>{
      const [x,y,diameter]=spot(k,style,n,i),r=diameter/2;
      const labels=lines(event.title),p=y+r+17;
      const titleLines=labels.map((line,j)=>text(x,p+31+j*27,Math.min(28,Math.round(434/line.length)),line)).join('');
      const svg=event.scene||`<image href="${esc(event.img)}" width="240" height="240" preserveAspectRatio="xMidYMid meet"/>`;
      return `<g class="rv${event.pop?' pop':''}" style="--d:${(.35+(i+1)*1.5/Math.max(n,1)).toFixed(2)}s">
        <ellipse cx="${x}" cy="${y}" rx="${r+48}" ry="${r+46}" fill="url(#${id}-wash)"/>
        <ellipse cx="${x}" cy="${p+14*labels.length}" rx="167" ry="${labels.length>1?66:52}" fill="url(#${id}-wash)"/>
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
      <rect ${dims} fill="url(#${id}-fade)"/>
      <g text-anchor="middle" fill="${ink}" font-family="${family(style)}">
        <g class="m-ttl" font-weight="${comic?'bold':'normal'}">
        ${text(384,77,font,title,width>50?'textLength="650" lengthAdjust="spacingAndGlyphs"':'')}
        ${text(384,119,27,dateLine,'font-style="italic" fill="'+accent+'"')}</g>
        ${scenes}
        ${text(384,1532,26,origin+(start?' · '+fmt(start):''))}
      </g></svg>`;
  }
  function dropdown(style){
    return `<label class="medium-select"><img src="${illustration('naissance',style)}" alt="">
      <select aria-label="Style de dessin" data-medium-select>${drawings.map(k=>`<option value="${k}" ${k===style?'selected':''}>${styles[k].title}</option>`).join('')}</select>
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></label>`;
  }
  function swatches(style){
    return `<div class="medium-list" role="group" aria-label="Style de dessin">${drawings.map(k=>`<button type="button" aria-label="${styles[k].title}" title="${styles[k].title}" data-style-choice="${k}" aria-pressed="${k===style}"><img width="40" height="40" src="${illustration('naissance',k)}" alt=""><span>${styles[k].short}</span></button>`).join('')}</div>`;
  }
  const zoomIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="6.8"/><path d="M10 7v6M7 10h6m-1 2 7 7"/></svg>';
  const move=(dir,label)=>`<button type="button" class="turn-canvas" data-turn="${dir}" aria-label="${label}"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${dir===1?'M7 4l6 6-6 6':'M13 4l-6 6 6 6'}"/></svg></button>`;
  function navigation(k){
    return `<div class="canvas-nav">${move(-1,'Modèle précédent')}<label><select aria-label="Contexte de l’affiche" data-story>${keys.map(key=>`<option value="${key}" ${k===key?'selected':''}>${names[key][0]}</option>`).join('')}</select></label>${move(1,'Modèle suivant')}</div>`;
  }
  function mount(el,{style='aquarelle',onStyle,onStart}={}){
    let current='naissance',page=0,mode='poster';
    const compact=matchMedia('(max-width:800px), (max-height:500px) and (max-width:1000px)');
    compact.addEventListener('change',()=>paint(false));
    const dialog=document.createElement('dialog');
    dialog.className='canvas-zoom';dialog.setAttribute('aria-label','Aperçu du modèle');
    document.body.append(dialog);
    el.innerHTML=`<div class="canvas-heading"><h2 id="tplshowT">Cinq histoires à parcourir</h2>
      <p>Choisissez un style et ouvrez l’une de ces cinq histoires fictives.</p></div>
      <div class="canvas-tools">${swatches(style)}${dropdown(style)}</div>
      <div class="canvas-switch">${navigation(current)}</div>
      <div class="canvas-grid" id="tgrid"></div><div class="canvas-sr" role="status"></div>`;
    const grid=el.querySelector('#tgrid');
    dialog.innerHTML=`<div class="canvas-heading"><h2>Votre modèle</h2><button class="canvas-close" type="button" aria-label="Fermer l’aperçu">×</button></div>
      <div class="canvas-settings">${navigation(current)}${dropdown(style)}${swatches(style)}
        <div class="story-info"></div></div>
      <nav class="plate-options" aria-label="Explorer le modèle">
        <button type="button" data-mode="poster">Affiche</button><button type="button" data-mode="story">Lire l’histoire</button><button type="button" data-mode="base">Décor seul</button>
      </nav><div class="canvas-large"></div>
      <button type="button" class="canvas-create" data-start>Créer mon affiche</button>`;
    const large=dialog.querySelector('.canvas-large');
    const sync=container=>{
      container.querySelectorAll('[data-style-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.styleChoice===style)));
      const field=container.querySelector('[data-medium-select]');
      field.value=style;field.previousElementSibling.src=illustration(current,style);
      container.querySelector('[data-story]').value=current;
      container.querySelectorAll('[data-style-choice] img').forEach(img=>img.src=illustration(current,img.parentElement.dataset.styleChoice));
    };
    function inspect(){
      const story=stories[current];
      dialog.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
      dialog.querySelector('.story-info').innerHTML=`<p>${esc(story.description)}</p><p>${mode==='base'?'Placez vos souvenirs sur ce chemin et ajoutez vos dessins.':'Cet exemple est une fiction. Votre affiche commencera avec le décor seul.'}</p>`;
      if(mode==='story'){
        large.innerHTML=reading(current,style,page);
      }else if(mode==='base'){
        large.innerHTML=`<img class="blank-plate" alt="${esc(story.description)}" src="${background(current,style)}">`;
      }else large.innerHTML=example(current,style);
    }
    function paint(rebuild=true){
      if(rebuild)grid.innerHTML=keys.map(k=>`<article class="canvas-card" data-context="${k}">
        <button type="button" class="canvas-view" data-inspect="${k}" aria-label="Agrandir · ${names[k][1]} · ${styles[style].short}">
          <span class="canvas-print">${example(k,style)}</span><span class="canvas-lens">${zoomIcon}</span>
        </button>
        <div class="canvas-caption"><span>${names[k][0]}</span><h3>${names[k][1]}</h3></div>
        <button class="story-link" type="button" data-read="${k}" aria-label="Lire l’histoire · ${esc(stories[k].title)}">Lire l’histoire</button>
        <button class="canvas-create" type="button" data-start="${k}" aria-label="Choisir ${names[k][1]} en style ${styles[style].short}">Choisir ce modèle</button>
      </article>`).join('');
      for(const card of grid.children)card.classList.toggle('selected',card.dataset.context===current);
      sync(el);
      el.querySelector('.canvas-heading h2').textContent=compact.matches?names[current][1]:'Cinq histoires à parcourir';
      el.querySelector('.canvas-sr').textContent='Exemple fictif · '+names[current][1]+' · '+styles[style].title;
      if(dialog.open){
        sync(dialog);dialog.querySelector('[data-start]').dataset.start=current;
        dialog.querySelector('h2').textContent=names[current][1];
        inspect();
      }
    }
    function choose(value,notify=true){
      if(value===style||!drawings.includes(value))return;
      style=value;paint();if(notify)onStyle?.(value);
    }
    function select(k){
      if(!keys.includes(k))return;
      current=k;page=0;paint(false);
    }
    function open(k,view='poster',drawing=style){
      if(!keys.includes(k))return;
      mode=view;choose(drawing,false);dialog.showModal();select(k);
    }
    function turn(d){
      page=(page+3+d)%3;
      inspect();large.querySelector('[data-turn="'+d+'"]').focus({preventScroll:true});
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
        else if(b.dataset.mode){mode=b.dataset.mode;inspect()}
        else if(b.dataset.styleChoice)choose(b.dataset.styleChoice);
        else if(b.dataset.turn&&b.closest('.read-nav'))turn(+b.dataset.turn);
        else if(b.dataset.turn)select(keys[(keys.indexOf(current)+Number(b.dataset.turn)+keys.length)%keys.length]);
        else if(b.dataset.inspect)open(b.dataset.inspect);
        else if(b.dataset.read)open(b.dataset.read,'story');
        else if(b.dataset.start){
          const k=b.dataset.start;
          if(dialog.open)dialog.close();
          if(onStart)onStart(k,style);
          else location.assign('index.html?modele='+k+'&dessin='+style+'#creer');
        }
      });
    }
    dialog.onkeydown=e=>{
      if(mode!=='story'||e.target.matches('select')||!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();turn(e.key==='ArrowRight'?1:-1);
    };
    dialog.onclose=()=>large.replaceChildren();
    paint();
    return {setStyle:value=>choose(value,false),select,open};
  }
  return {compose,styles,keys,names,drawings,example,dropdown,mount,background,picture,stories,illustration,bookPlate,reading,offset};
})();
