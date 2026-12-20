'use strict';
const compactScreen = matchMedia('(max-width:800px), (max-height:500px) and (max-width:1000px)');
let screenPage = 0;
let layoutFrame;
function createPages(nodes) {
  const box = document.createElement('div');
  box.className = 'screen-body';
  const content = document.createElement('div');
  content.className = 'screen-content';
  box.append(content);
  const controls = document.createElement('div');
  controls.className = 'page-controls';
  controls.innerHTML = '<button type="button" class="btn ghost">‹ Précédent</button><span aria-live="polite"></span><button type="button" class="btn ghost">Suite ›</button>';
  nodes[0].before(box, controls);
  content.append(...nodes);
  box.restoring = nodes.some(n=>n.matches('details[open][data-fold]') || n.querySelector('details[open][data-fold]'));
  const observer = new ResizeObserver(queueLayout);
  observer.observe(content);
  observer.observe(box);
  box.disconnect = () => observer.disconnect();
  controls.firstElementChild.onclick = () => { screenPage--; layoutPages(); };
  controls.lastElementChild.onclick = () => { screenPage++; layoutPages(); };
  box.onfocusin = event => {
    if (event.target.matches('input,textarea,select,button,summary')) layoutPages(event.target);
  };
  queueLayout();
}
function queueLayout() {
  cancelAnimationFrame(layoutFrame);
  layoutFrame = requestAnimationFrame(() => layoutPages());
}
function layoutPages(target) {
  if (!compactScreen.matches) return;
  const box = document.querySelector('body.editing #journey>.screen-body, body.browsing .discover>.screen-body, body.reservation> .screen-body');
  if (!box) return;
  const content = box.firstElementChild, controls = box.nextElementSibling;
  const available = box.clientHeight + (controls.hidden ? 0 : controls.offsetHeight);
  controls.hidden = content.offsetHeight <= available;
  const height = box.clientHeight;
  if (height < 30) return;
  const top = content.getBoundingClientRect().top;
  const ranges = Array.from(content.querySelectorAll('button,input,textarea,select,summary,label,h2,h3,p,.q,.ev,.pcard,.artCard,.memoryScene,.recap,.hw,.disc,.tcard,.tpls,.chips,img')).map(node => {
    const rect = node.getBoundingClientRect();
    return {start: Math.floor(rect.top - top), end: Math.ceil(rect.bottom - top)};
  }).filter(r => r.end > r.start && r.end - r.start < height - 4);
  const pages = [0], cuts = new Map();
  while (pages.at(-1) + height < content.offsetHeight) {
    const start = pages.at(-1), limit = start + height - 2;
    let end = limit;
    for (const r of ranges) {
      if (r.start < end && r.end > end && r.start > start + height * .35) end = r.start;
    }
    if(end<=start) break;
    cuts.set(start,end);
    pages.push(box.closest("#journey") ? end : Math.min(end, content.offsetHeight - height));
  }
  const reservation = content.querySelector('#reserver');
  if (reservation) {
    const start = Math.min(content.offsetHeight - height, Math.round(reservation.getBoundingClientRect().top - top));
    if (start > 0 && !pages.includes(start)) pages.push(start);
    pages.sort((a, b) => a - b);
  }
  if (target && box.contains(target)) {
    const rect = target.getBoundingClientRect();
    const fits = y => rect.top - top >= y - 1 && rect.top - top + Math.min(rect.height, height) <= (cuts.get(y) ?? y + height) + 1;
    if (target.id === 'reserver') {
      screenPage = pages.reduce((best, y, i) => Math.abs(y - rect.top + top) < Math.abs(pages[best] - rect.top + top) ? i : best, 0);
    } else if (!fits(pages[screenPage])) {
      screenPage = Math.max(0, pages.findIndex(fits));
    }
  }
  screenPage = Math.min(Math.max(0, screenPage), pages.length - 1);
  const offset = pages[screenPage];
  box.style.setProperty('--page-tail', Math.max(0,offset+height-content.offsetHeight)+'px');
  box.scrollTop = offset;
  const cut = cuts.get(offset);
  box.style.clipPath = cut ? `inset(0 0 ${Math.max(0,height-cut+offset)}px 0)` : 'none';
  controls.firstElementChild.disabled = screenPage === 0;
  controls.lastElementChild.disabled = screenPage === pages.length - 1;
  controls.querySelector('span').textContent = `${screenPage + 1} / ${pages.length}`;
}
function sizeScreen() {
  document.body.style.setProperty('--screen-height', (window.visualViewport?.height || innerHeight) + 'px');
  queueLayout();
  if (document.activeElement.matches('input,textarea,select')) layoutPages(document.activeElement);
}
window.visualViewport?.addEventListener('resize', sizeScreen);
window.addEventListener('resize', sizeScreen);
sizeScreen();

// Sur petit écran, isoler la section choisie et laisser ses onglets accessibles.
function focusFold(section) {
  const box = section.closest('.screen-body');
  if (!box || !compactScreen.matches) return;
  const content = box.firstElementChild;
  const journey = box.parentElement;
  const old = journey.querySelector(':scope > .fold-tools');
  if (old?.section === section && section.open) return;
  if (!section.open && old?.section !== section) return;
  const previous = old?.previousPage ?? screenPage;
  old?.remove();
  content.querySelectorAll('.fold-away').forEach(n => n.classList.remove('fold-away'));
  if (!section.open) {
    screenPage = previous;
    layoutPages(section.firstElementChild);
    section.firstElementChild.focus({preventScroll:true});
    return;
  }
  const tools = document.createElement('div');
  tools.className = 'fold-tools';
  tools.section = section;
  tools.previousPage = previous;
  tools.dataset.foldKey=section.dataset.fold;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'link';
  close.textContent = '‹ ' + section.firstElementChild.textContent;
  close.setAttribute('aria-label','Fermer la section '+section.firstElementChild.textContent);
  close.onclick = () => { section.open = false; };
  tools.append(close);
  for (let node=section; node!==content; node=node.parentElement) {
    for (const other of node.parentElement.children) if(other!==node) other.classList.add('fold-away');
  }
  section.firstElementChild.classList.add('fold-away');
  const tabs=section.querySelector('.ptabs');
  if(tabs) {
    const copy=tabs.cloneNode(true);
    copy.querySelectorAll('button').forEach((btn,i)=>{
      btn.onclick=()=>tabs.children[i].click();
      btn.setAttribute('aria-selected',btn.getAttribute('aria-pressed'));
    });
    tabs.classList.add('fold-away');
    tools.append(copy);
  }
  box.before(tools);
  if (!box.restoring) screenPage=0;
  box.restoring=false;
  layoutPages();
}
