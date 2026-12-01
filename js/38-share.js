'use strict';
// SHARE MY PROGRESS — from the book card: a picture of the book's progress (words, its goal and deadline,
// your streak and today's words) with your buddy, to send to friends. The phone's share menu opens with it;
// where there's none, the picture is downloaded.

const CARD_W = 1080;
const CARD_H = 1350;

// Your buddy as a picture: the one on screen, with its colours written in (they come from the page's styles)
async function buddyImage() {
  const live = $('#petArt svg');
  if (!live) return null;
  const copy = live.cloneNode(true);
  const from = [live, ...live.querySelectorAll('*')];
  [copy, ...copy.querySelectorAll('*')].forEach((n, k) => {
    const cs = getComputedStyle(from[k]);
    ['fill', 'stroke', 'stroke-width', 'opacity', 'display'].forEach((p) => n.setAttribute(p, cs.getPropertyValue(p)));
    n.removeAttribute('class');
  });
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', 640);
  copy.setAttribute('height', 660);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(copy.outerHTML);
  await img.decode().catch(() => {});
  return img.naturalWidth ? img : null;
}

// Text that wraps on whole words, at most `lines` lines
function wrapText(g, text, x, y, width, lineH, lines) {
  const out = text.split(/\s+/).reduce((l, w) => {
    const last = l[l.length - 1];
    if (last !== undefined && g.measureText(last + ' ' + w).width <= width) l[l.length - 1] = last + ' ' + w;
    else l.push(w);
    return l;
  }, []);
  out.slice(0, lines).forEach((t, n) => g.fillText(n === lines - 1 && out.length > lines ? t + '…' : t, x, y + n * lineH));
  return Math.min(lines, out.length);
}

async function shareProgress(b) {
  const c = Object.assign(document.createElement('canvas'), { width: CARD_W, height: CARD_H });
  const g = c.getContext('2d');
  // the attic: dark wood and a warm glow
  const bg = g.createRadialGradient(540, 520, 60, 540, 620, 900);
  bg.addColorStop(0, '#4a3220');
  bg.addColorStop(1, '#140e0a');
  g.fillStyle = bg;
  g.fillRect(0, 0, CARD_W, CARD_H);
  g.textAlign = 'center';
  g.fillStyle = '#f3e6c8';
  g.font = 'italic 600 76px Georgia, serif';
  const lines = wrapText(g, b.title, 540, 170, 900, 88, 2);
  let y = 170 + lines * 88 + 40;
  g.fillStyle = '#ffc56b';
  g.font = '800 150px system-ui, sans-serif';
  g.fillText(num(b.words), 540, y + 110);
  g.fillStyle = '#d9c6a3';
  g.font = '40px system-ui, sans-serif';
  g.fillText(b.target ? tr('words of') + ' ' + num(b.target) : tr('words'), 540, y + 175);
  y += 230;
  if (b.target) {
    g.fillStyle = '#ffffff22';
    g.beginPath();
    g.roundRect(140, y, 800, 34, 17);
    g.fill();
    g.fillStyle = '#ffc56b';
    g.beginPath();
    g.roundRect(140, y, Math.max(34, 8 * pct(b)), 34, 17);
    g.fill();
    g.fillStyle = '#f3e6c8';
    g.font = '600 36px system-ui, sans-serif';
    const d = deadlineOf(b);
    g.fillText(`${pct(b)}%` + (d && d.left && d.days > 0 ? ` · ${num(d.days)} ${tr('days left')}` : ''), 540, y + 95);
    y += 120;
  }
  g.font = '600 44px system-ui, sans-serif';
  g.fillStyle = '#f3e6c8';
  g.fillText(`🔥 ${num(streak())} ${tr('days in a row')}   ✍️ ${num(wroteToday())} ${tr('today')}`, 540, y + 50);
  const pet = await buddyImage();
  if (pet) g.drawImage(pet, 540 - 320, CARD_H - 660 - 70, 640, 660);
  g.fillStyle = '#b89a6e';
  g.font = '34px Georgia, serif';
  g.fillText('My Writershelf', 540, CARD_H - 50);
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
  const file = new File([blob], `${b.title}.png`.replace(/[\\/:*?"<>|]/g, ''), { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: b.title });
    } catch {} // closed without sharing
  } else download(blob, file.name); // 31-export.js
}
