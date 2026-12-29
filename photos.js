// Photos page: even, full-width rows, and a large view that slides open under the tapped photo.
// Without this script the gallery still works, and each thumbnail links to its full-size file.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const galleries = [...document.querySelectorAll('.gallery')].map(list => ({
  list, items: [...list.children], rows: [], width: 0,
}));

// Split the photos into rows whose heights are as close as possible to the target.
function layout(g) {
  const style = getComputedStyle(g.list);
  const gap = parseFloat(style.columnGap);
  const target = parseFloat(style.getPropertyValue('--row')) * parseFloat(getComputedStyle(document.documentElement).fontSize);
  const width = g.list.getBoundingClientRect().width;
  if (!width) return; // folded away; the ResizeObserver runs this again when it opens
  const ratios = g.items.map(li => parseFloat(li.style.getPropertyValue('--r')));
  const best = [{ cost: 0 }];
  for (let end = 1; end <= ratios.length; end++) {
    best[end] = { cost: Infinity };
    for (let start = end - 1, sum = 0; start >= 0; start--) {
      sum += ratios[start];
      const height = (width - gap * (end - start - 1)) / sum;
      const cost = best[start].cost + Math.log(height / target) ** 2;
      if (cost < best[end].cost) best[end] = { cost, start, height };
    }
  }
  g.rows = [];
  for (let end = ratios.length; end > 0; end = best[end].start) {
    const { start, height } = best[end];
    g.rows.unshift(g.items.slice(start, end));
    for (let i = start; i < end; i++) g.items[i].style.flex = `0 0 ${ratios[i] * height - 0.05}px`;
  }
  g.width = width;
}

const viewer = document.createElement('li');
viewer.className = 'viewer';
viewer.innerHTML = `<div class="fold"><div class="frame" role="group" aria-label="Large photo" tabindex="-1">
  <img alt="">
  <button class="prev" type="button" aria-label="Previous photo"></button>
  <button class="next" type="button" aria-label="Next photo"></button>
  <button class="close" type="button" aria-label="Close photo"></button>
  <p aria-live="polite"><span class="caption"></span> <span class="count"></span></p>
</div></div>`;
const part = name => viewer.querySelector(name);
let open = null; // { g, i }
let closing = 0;

const link = () => open.g.items[open.i].firstElementChild;

function place() {
  const row = open.g.rows.find(r => r.includes(open.g.items[open.i]));
  if (row.at(-1).nextElementSibling !== viewer) row.at(-1).after(viewer);
}

function show(g, i) {
  clearTimeout(closing);
  if (open) { link().removeAttribute('aria-expanded'); }
  open = { g, i };
  link().setAttribute('aria-expanded', 'true');
  const thumb = link().firstElementChild;
  const img = part('img');
  img.src = thumb.src; // shown at once, until the full photo has loaded
  img.alt = thumb.alt;
  const full = new Image();
  full.onload = () => { if (open && link().href === full.src) img.src = full.src; };
  full.src = link().href;
  part('.caption').textContent = thumb.alt;
  part('.count').textContent = `${i + 1} / ${g.items.length}`;
  part('.prev').disabled = i === 0;
  part('.next').disabled = i === g.items.length - 1;
  place();
}

function openAt(g, i) {
  const item = g.items[i];
  const before = item.getBoundingClientRect().top;
  const wasIn = viewer.isConnected && viewer.classList.contains('open') && viewer.previousElementSibling;
  show(g, i);
  if (viewer.previousElementSibling !== wasIn) {
    viewer.classList.remove('open');
    viewer.offsetHeight; // start the slide from zero height
  }
  viewer.classList.add('open');
  scrollBy({ top: item.getBoundingClientRect().top - before, behavior: 'instant' });
  part('.frame').focus({ preventScroll: true });
  setTimeout(() => open && viewer.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }), calm.matches ? 0 : 360);
}

function step(by) {
  const i = open.i + by;
  if (i < 0 || i >= open.g.items.length) return;
  const before = viewer.getBoundingClientRect().top;
  show(open.g, i);
  scrollBy({ top: viewer.getBoundingClientRect().top - before, behavior: 'instant' }); // keep the photo where it was
  if (document.activeElement?.disabled || !viewer.contains(document.activeElement)) part('.frame').focus({ preventScroll: true });
}

function close() {
  const from = link();
  from.removeAttribute('aria-expanded');
  open = null;
  viewer.classList.remove('open');
  from.focus({ preventScroll: true });
  from.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
  closing = setTimeout(() => viewer.remove(), calm.matches ? 0 : 360);
}

for (const g of galleries) {
  g.list.classList.add('even');
  layout(g);
  new ResizeObserver(() => {
    if (Math.abs(g.list.getBoundingClientRect().width - g.width) < 0.5) return;
    layout(g);
    if (open?.g === g) place();
  }).observe(g.list);
  g.list.closest('details').addEventListener('toggle', e => {
    if (e.target.open || open?.g !== g) return;
    link().removeAttribute('aria-expanded');
    open = null;
    viewer.classList.remove('open');
    viewer.remove();
  });
  g.items.forEach((li, i) => li.firstElementChild.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // let the photo open in a new tab
    e.preventDefault();
    if (open?.g === g && open.i === i) close(); else openAt(g, i);
  }));
}
part('.prev').addEventListener('click', () => step(-1));
part('.next').addEventListener('click', () => step(1));
part('.close').addEventListener('click', close);
document.addEventListener('keydown', e => {
  if (!open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') close();
  else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
});
let touch = null;
viewer.addEventListener('touchstart', e => { touch = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
viewer.addEventListener('touchend', e => {
  if (!touch || !open) return;
  const dx = e.changedTouches[0].clientX - touch.clientX, dy = e.changedTouches[0].clientY - touch.clientY;
  touch = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > 2 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
}, { passive: true });
