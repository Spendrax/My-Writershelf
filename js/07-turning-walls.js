'use strict';
// TURNING THE WALLS — the walls stand round a hexagon (120° corners), like Bookshelf.
// Swipe left/right (or tap the dots, or use the arrow keys) to turn:  Goals ← Attic → Stats
// `cam` is where you're facing: -1 = Goals, 0 = Attic, 1 = Stats (in between while swiping).
const WALLS = { goals: -1, attic: 0, stats: 1 };
const TURN_MS = 650; // how long a turn takes (css/walls.css: body.snap .view)
const FIRST = -1,
  LAST = 1; // the leftmost and rightmost walls
const wallEls = Object.entries(WALLS).map(([v, k]) => [$('#view-' + v), k]);
let view = 'attic',
  cam = 0,
  sw = null,
  swBlock = false;

const hexT = (phi) => {
  const R = innerWidth * 0.866,
    P = R * 1.55;
  return `perspective(${P}px) translateZ(${R}px) rotateY(${phi}deg) translateZ(${-R}px)`;
};
function camSet(c) {
  cam = c;
  wallEls.forEach(([el, k]) => {
    el.style.transform = hexT((c - k) * 60);
    el.style.visibility = Math.abs(k - c) < 1.5 ? '' : 'hidden';
  });
}
function go(k, now) {
  if (k !== WALLS[view]) matchWalls();
  document.body.classList.toggle('snap', !now);
  // both walls stay drawn during the turn (the one you leave doesn't vanish at the start)
  if (!now) document.body.classList.add('turning');
  camSet(k);
  wallEls.forEach(([el, kk]) => {
    el.inert = kk !== k;
    el.classList.toggle('away', kk !== k);
  });
  clearTimeout(go.t);
  go.t = setTimeout(() => document.body.classList.remove('turning'), now ? 0 : TURN_MS + 50);
  $$('.dots button').forEach((b) => b.classList.toggle('on', +b.dataset.k === k));
  const v = Object.keys(WALLS).find((w) => WALLS[w] === k);
  if (v !== view) {
    view = v;
    emit('view', v);
  }
}

$('main').addEventListener('pointerdown', (e) => {
  if (sw || e.target.closest('input,select,textarea,.pet')) return;
  document.body.classList.add('ready'); // the walls beside are drawn now, before a swipe might start (walls.css)
  sw = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    on: false,
    c0: WALLS[view],
    v: 0,
    lx: e.clientX,
    lt: performance.now(),
  };
});
addEventListener('pointermove', (e) => {
  if (!sw || e.pointerId !== sw.id) return;
  const dx = e.clientX - sw.x,
    dy = e.clientY - sw.y;
  if (!sw.on) {
    if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) {
      sw = null; // scrolling up or down, not turning
      document.body.classList.remove('ready');
      return;
    }
    if (!(Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.3)) return;
    sw.on = true;
    matchWalls();
    sw.x = e.clientX;
    clearTimeout(go.t);
    document.body.classList.remove('snap');
    document.body.classList.add('turning');
    wallEls.forEach(([el]) => (el.inert = false));
  }
  const now = performance.now();
  sw.v = (e.clientX - sw.lx) / Math.max(1, now - sw.lt);
  sw.lx = e.clientX;
  sw.lt = now;
  let c = sw.c0 - (e.clientX - sw.x) / innerWidth;
  // past the last wall it only gives a little
  if (c < FIRST) c = FIRST - Math.min(0.06, (FIRST - c) * 0.2);
  else if (c > LAST) c = LAST + Math.min(0.06, (c - LAST) * 0.2);
  // once per screen frame, however often the finger reports (some phones do it 240 times a second)
  sw.c = c;
  sw.frame ||= requestAnimationFrame(() => {
    if (sw) {
      sw.frame = 0;
      camSet(sw.c);
    }
  });
});
function swEnd(e) {
  if (!sw || e.pointerId !== sw.id) return;
  const s = sw;
  sw = null;
  document.body.classList.remove('ready');
  cancelAnimationFrame(s.frame);
  if (!s.on) return;
  camSet(s.c ?? cam); // where the finger last was
  swBlock = true;
  setTimeout(() => (swBlock = false), 80);
  const dc = cam - s.c0,
    dir = Math.sign(dc),
    fast = Math.abs(s.v) > 0.45 && Math.sign(-s.v) === dir;
  go(
    dir && s.c0 + dir >= FIRST && s.c0 + dir <= LAST && (Math.abs(dc) > 0.22 || (fast && Math.abs(dc) > 0.03))
      ? s.c0 + dir
      : s.c0,
  );
}
addEventListener('pointerup', swEnd);
addEventListener('pointercancel', swEnd);
document.addEventListener(
  'click',
  (e) => {
    if (swBlock) {
      e.stopPropagation();
      e.preventDefault();
    }
  },
  true,
);
$('.dots').onclick = (e) => {
  const k = e.target.dataset.k;
  if (k != null) go(+k);
};
document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))
    return;
  if (e.key === 'ArrowRight' && WALLS[view] < LAST) go(WALLS[view] + 1);
  if (e.key === 'ArrowLeft' && WALLS[view] > FIRST) go(WALLS[view] - 1);
});
addEventListener('resize', () => camSet(cam));

go(0, true);

// The walls scroll together: at the top of one wall, the walls beside it are at their top too;
// halfway down, they're halfway; at the bottom, at their bottom. So turning never jumps up or down.
// Done while you scroll the wall you're looking at, and again just before the room turns (a wall may have
// grown or shrunk since it was last scrolled).
function matchWalls() {
  const [lead] = wallEls.find(([, k]) => k === WALLS[view]);
  const f = lead.scrollTop / Math.max(1, lead.scrollHeight - lead.clientHeight);
  wallEls.forEach(([o]) => o !== lead && (o.scrollTop = f * (o.scrollHeight - o.clientHeight)));
}
wallEls.forEach(([el, k]) =>
  el.addEventListener('scroll', () => k === WALLS[view] && matchWalls(), { passive: true }), // only the wall you're looking at leads
);
