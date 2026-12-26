// Abelian sandpile on the square lattice: a site holding 4 or more grains
// topples and gives one grain to each neighbour. Grains leave at the edge.
const COLOURS = [[255, 255, 255], [29, 116, 187], [176, 47, 43], [22, 22, 22]]; // 0, 1, 2, 3 grains

class Sandpile {
  constructor(size) {
    this.n = size;
    this.z = new Int32Array(size * size);
    this.seen = new Uint8Array(size * size); // sites that have ever held a grain
    this.active = [];
    this.queued = new Uint8Array(size * size);
  }
  add(x, y, grains) {
    const i = y * this.n + x;
    this.z[i] += grains;
    this.seen[i] = 1;
    this.wake(i);
  }
  wake(i) {
    if (this.z[i] > 3 && !this.queued[i]) { this.queued[i] = 1; this.active.push(i); }
  }
  give(i, k) { this.z[i] += k; this.seen[i] = 1; this.wake(i); }
  // Topple every unstable site once. The final state does not depend on the order.
  step() {
    const now = this.active, n = this.n;
    this.active = [];
    for (const i of now) {
      this.queued[i] = 0;
      const k = this.z[i] >> 2, x = i % n;
      this.z[i] &= 3;
      if (x > 0) this.give(i - 1, k);
      if (x < n - 1) this.give(i + 1, k);
      if (i >= n) this.give(i - n, k);
      if (i < n * (n - 1)) this.give(i + n, k);
      this.wake(i);
    }
    return this.active.length > 0;
  }
  relax(ms = Infinity) {
    const end = performance.now() + ms;
    while (this.step()) if (performance.now() > end) return false;
    return true;
  }
  draw(canvas) {
    canvas.width = canvas.height = this.n;
    const ctx = canvas.getContext('2d'), img = ctx.createImageData(this.n, this.n);
    for (let i = 0; i < this.z.length; i++) {
      if (!this.seen[i]) continue;
      const c = COLOURS[Math.min(this.z[i], 3)];
      img.data.set([c[0], c[1], c[2], 255], 4 * i);
    }
    ctx.putImageData(img, 0, 0);
  }
}

// Small marks: grains dropped on one site, number given in data-grains.
for (const canvas of document.querySelectorAll('canvas[data-grains]')) {
  const pile = new Sandpile(41);
  pile.add(20, 20, +canvas.dataset.grains);
  pile.relax();
  // Crop to the pile, so every mark is shown at the same size.
  const edge = pile.seen.subarray(20 * 41, 21 * 41).indexOf(1), size = 41 - 2 * edge;
  const mark = new Sandpile(size);
  mark.add(size >> 1, size >> 1, +canvas.dataset.grains);
  mark.relax();
  mark.draw(canvas);
}

// Home page: the pile grows once from a single site, then waits for a tap.
const big = document.getElementById('pile');
if (big) {
  const SIZE = 151, MID = 75, TOTAL = 30000, GROW_MS = 5000;
  const pile = new Sandpile(SIZE);
  let dropped = 0, start = null, running = false;

  const frame = now => {
    if (start === null) start = now;
    const target = Math.min(TOTAL, Math.round(TOTAL * ((now - start) / GROW_MS) ** 2));
    let settled;
    if (dropped < TOTAL) {
      if (target > dropped) { pile.add(MID, MID, target - dropped); dropped = target; }
      pile.relax(10);
      settled = false;
    } else {
      settled = false;
      for (let k = 0; k < 6 && !settled; k++) settled = !pile.step();
    }
    pile.draw(big);
    running = !settled;
    if (running) requestAnimationFrame(frame);
  };

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    pile.add(MID, MID, TOTAL); dropped = TOTAL; pile.relax(); pile.draw(big);
  } else {
    running = true; requestAnimationFrame(frame);
  }

  const drop = (x, y) => {
    pile.add(x, y, 400);
    if (!running) { running = true; requestAnimationFrame(frame); }
  };
  big.addEventListener('click', e => {
    const r = big.getBoundingClientRect();
    const at = v => Math.max(0, Math.min(SIZE - 1, Math.floor(v * SIZE)));
    drop(at((e.clientX - r.left) / r.width), at((e.clientY - r.top) / r.height));
  });
  big.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); drop(MID, MID); }
  });
}
