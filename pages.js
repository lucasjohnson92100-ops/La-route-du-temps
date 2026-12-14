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
  const ranges = Array.from(content.querySelectorAll('button,input,textarea,select,summary,label,h2,h3,p,.q,.ev,.pcard,.recap,.hw,.disc,.tcard,.tpls,.chips,img')).map(node => {
    const rect = node.getBoundingClientRect();
    return {start: Math.floor(rect.top - top), end: Math.ceil(rect.bottom - top)};
  }).filter(r => r.end > r.start && r.end - r.start < height - 4);
  const pages = [0];
  while (pages.at(-1) + height < content.offsetHeight) {
    const start = pages.at(-1), limit = start + height - Math.min(42, height / 4);
    let end = limit;
    for (const r of ranges) {
      if (r.start < end && r.end > end && r.start > start + height * .35) end = r.start;
    }
    pages.push(Math.min(end, content.offsetHeight - height));
  }
  const reservation = content.querySelector('#reserver');
  if (reservation) {
    const start = Math.min(content.offsetHeight - height, Math.round(reservation.getBoundingClientRect().top - top));
    if (start > 0 && !pages.includes(start)) pages.push(start);
    pages.sort((a, b) => a - b);
  }
  if (target && box.contains(target)) {
    const rect = target.getBoundingClientRect();
    const fits = y => rect.top - top >= y - 1 && rect.top - top + Math.min(rect.height, 40) <= y + height + 1;
    if (target.id === 'reserver') {
      screenPage = pages.reduce((best, y, i) => Math.abs(y - rect.top + top) < Math.abs(pages[best] - rect.top + top) ? i : best, 0);
    } else if (!fits(pages[screenPage])) {
      screenPage = Math.max(0, pages.findIndex(fits));
    }
  }
  screenPage = Math.min(Math.max(0, screenPage), pages.length - 1);
  box.scrollTop = pages[screenPage];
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
