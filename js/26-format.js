'use strict';
// FORMATTING — in "Open and write" (10-write.js), shown as in Google Docs and saved back to it:
//   • for words: bold, italic, underline, strikethrough, size, font, colour, links
//   • for paragraphs: style (Normal, Title, Heading 1–3), alignment, bullet and numbered lists
//   • undo and redo while you change a paragraph
// A paragraph's text is kept as "runs": pieces of text with the same look, [{ t: 'Hello ', b: true }, { t: 'you' }]
// (b bold, i italic, u underline, s strikethrough, z size in points, f font, c colour like '#cc0000', l link; only
// the ones that are set). '\v' is a line break inside the paragraph (Shift+Enter in Google Docs).
// A link to a heading or bookmark of the Doc is kept as 'heading:<id>' or 'bookmark:<id>'.
// The toolbar above the Doc works on the paragraph you're changing: select words, then tap B, I, U, S or pick a
// size or font. On screen a size is shown next to Google's usual 11 points: 22 points is twice the paragraph's size.

const LOOKS_RUN = [
  ['b', 'bold', 'B,STRONG'],
  ['i', 'italic', 'I,EM'],
  ['u', 'underline', 'U'],
  ['s', 'strikethrough', 'S,STRIKE,DEL'],
];
const RUN_KEYS = ['b', 'i', 'u', 's', 'z', 'f', 'c', 'l'];
const COLOURS = { '#000000': 'Black', '#666666': 'Grey', '#cc0000': 'Red', '#e69138': 'Orange', '#bf9000': 'Gold', '#38761d': 'Green', '#1155cc': 'Blue', '#674ea7': 'Purple' };
const ALIGN_CSS = { START: 'left', CENTER: 'center', END: 'right', JUSTIFIED: 'justify' };
const ALIGNS = { START: 'Left', CENTER: 'Centre', END: 'Right', JUSTIFIED: 'Justify' };
const SIZES = [8, 9, 10, 11, 12, 14, 18, 24, 30, 36, 48];
// fonts on the menu; the ones a phone doesn't have come from Google Fonts when shown (see useFont)
const FONTS = ['Arial', 'Times New Roman', 'Georgia', 'Courier New', 'Verdana', 'Comic Sans MS', 'Lora', 'Merriweather', 'Roboto', 'Open Sans', 'Playfair Display', 'Caveat'];
const SYSTEM_FONTS = ['Arial', 'Times New Roman', 'Georgia', 'Courier New', 'Verdana', 'Comic Sans MS', 'Trebuchet MS', 'Calibri', 'Cambria'];
const PARA_STYLES = { NORMAL_TEXT: 'Normal', TITLE: 'Title', HEADING_1: 'Heading 1', HEADING_2: 'Heading 2', HEADING_3: 'Heading 3' };

const runsText = (runs) => runs.reduce((t, r) => t + r.t, '');

// Adds text to a list of runs, joined to the last one when it looks the same
function addRun(runs, t, look) {
  if (!t) return runs;
  const last = runs[runs.length - 1];
  const same = last && RUN_KEYS.every((k) => (last[k] || null) === (look[k] || null));
  if (same) last.t += t;
  else runs.push(RUN_KEYS.reduce((r, k) => (look[k] ? { ...r, [k]: look[k] } : r), { t }));
  return runs;
}

// The runs of a paragraph read from Google Docs (its text pieces, with their look)
function runsOfDoc(parts) {
  return parts.reduce((runs, p) => {
    if (!p.textRun) return runs;
    const st = p.textRun.textStyle || {};
    const look = {
      b: st.bold,
      i: st.italic,
      u: st.underline,
      s: st.strikethrough,
      z: st.fontSize?.magnitude,
      f: st.weightedFontFamily?.fontFamily,
      c: hexOf(st.foregroundColor?.color?.rgbColor),
      l: linkOf(st.link),
    };
    return addRun(runs, p.textRun.content.replace(/\n$/, ''), look);
  }, []);
}

// Google's colour ({ red: 0.8 } with parts 0–1, a missing part is 0) as '#cc0000', and back
const hexOf = (rgb) => rgb && '#' + ['red', 'green', 'blue'].reduce((h, k) => h + Math.round((rgb[k] || 0) * 255).toString(16).padStart(2, '0'), '');
const rgbOf = (hex) => ['red', 'green', 'blue'].reduce((c, k, n) => ({ ...c, [k]: parseInt(hex.slice(1 + n * 2, 3 + n * 2), 16) / 255 }), {});

// Google's link as our text, and back
function linkOf(link) {
  if (!link) return undefined;
  if (link.url) return link.url;
  const id = link.headingId || link.heading?.id;
  if (id) return 'heading:' + id;
  const mark = link.bookmarkId || link.bookmark?.id;
  return mark ? 'bookmark:' + mark : undefined;
}
const googleLink = (l) => (l.startsWith('heading:') ? { headingId: l.slice(8) } : l.startsWith('bookmark:') ? { bookmarkId: l.slice(9) } : { url: l });

// A colour too dark to read on the dark page is kept but shown in the page's ink (28-page.js has the light page)
const tooDark = (hex) => !$('#wDoc').classList.contains('paper') && ['1', '3', '5'].reduce((s, n) => s + parseInt(hex.substr(+n, 2), 16), 0) < 180;

// A font name made safe to put in a style
const cleanFont = (f) => f.replace(/[^\w \-]/g, '');

// Fonts a phone doesn't have are fetched from Google Fonts, once each (a name it doesn't know just stays unfetched)
const fontsAsked = new Set();
function useFont(f) {
  if (!f || fontsAsked.has(f) || SYSTEM_FONTS.includes(f)) return;
  fontsAsked.add(f);
  document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(f)}&display=swap">`);
}

// The size and font of a run as a style
function sizeFontCSS(r) {
  useFont(r.f);
  return (r.z ? `font-size:${r.z / 11}em;` : '') + (r.f ? `font-family:'${cleanFont(r.f)}';` : '');
}

// Runs shown on screen: each piece of text wrapped in <b>, <i>, <u>, <s>, a <span> for its size, font and colour
// (the colour is kept in data-c, since a dark one isn't shown on the dark page) and an <a> for its link
function runHTML(r) {
  let h = LOOKS_RUN.reduce((h, [k, , tags]) => (r[k] ? `<${tags.split(',')[0]}>${h}</${tags.split(',')[0]}>` : h), showText(r.t));
  if (r.c) h = `<span data-c="${esc(r.c)}"${tooDark(r.c) ? '' : ` style="color:${esc(r.c)}"`}>${h}</span>`;
  if (r.z || r.f) h = `<span style="${sizeFontCSS(r)}">${h}</span>`;
  return r.l ? `<a href="${esc(r.l)}" title="${esc(r.l)}">${h}</a>` : h;
}
const runsHTML = (runs) => runs.reduce((h, r) => h + runHTML(r), '');

// The runs of a paragraph as you edited it on screen
function runsOfScreen(el) {
  const runs = [];
  const walk = (n, look) => {
    if (n.nodeType === 3) return addRun(runs, n.data.replace(/ /g, ' '), look);
    if (n.nodeName === 'BR') return addRun(runs, '\v', look);
    if (n.nodeType !== 1) return;
    const css = n.style || {};
    const deco = css.textDecorationLine || css.textDecoration || '';
    const next = LOOKS_RUN.reduce(
      (l, [k, , tags]) => ({ ...l, [k]: l[k] || tags.split(',').includes(n.nodeName) }),
      { ...look },
    );
    if (/bold|[6-9]00/.test(css.fontWeight || '')) next.b = true;
    if (css.fontStyle === 'italic') next.i = true;
    if (deco.includes('underline')) next.u = true;
    if (deco.includes('line-through')) next.s = true;
    const size = sizeOf(n, el);
    if (size) next.z = size;
    const font = fontOf(n, el);
    if (font) next.f = font;
    const colour = colourOf(n, el);
    if (colour) next.c = colour;
    if (n.nodeName === 'A' && n.getAttribute('href')) next.l = n.getAttribute('href');
    if (/^(DIV|P)$/.test(n.nodeName) && runs.length) addRun(runs, '\v', look); // a new line the phone made
    n.childNodes.forEach((c) => walk(c, next));
  };
  el.childNodes.forEach((c) => walk(c, {}));
  // the line break a phone leaves at the very end isn't part of the text
  const last = runs[runs.length - 1];
  if (last) last.t = last.t.replace(/\v+$/, '');
  return last && !last.t ? runs.slice(0, -1) : runs;
}

// The size (points) set on one element on screen, if any: em sizes are ours; a phone sometimes writes pixels
// instead, which are compared with the paragraph's own size
function sizeOf(n, el) {
  const css = n.style?.fontSize || '';
  const half = (x) => Math.round(x * 2) / 2;
  if (css.endsWith('em')) return half(parseFloat(css) * 11);
  if (!css.endsWith('px')) return null;
  const ratio = parseFloat(getComputedStyle(n).fontSize) / parseFloat(getComputedStyle(el).fontSize);
  return Math.abs(ratio - 1) < 0.02 ? null : half(ratio * 11);
}

// The font set on one element on screen, if any (not the app's own, which a phone sometimes copies in)
function fontOf(n, el) {
  const css = n.getAttribute?.('face') || n.style?.fontFamily || '';
  const f = css.split(',')[0].replace(/["']/g, '').trim();
  return f && f !== getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim() ? f : null;
}

// The colour set on one element on screen, if any (ours in data-c; a phone may copy the page's ink in: left out)
function colourOf(n, el) {
  if (n.dataset?.c) return n.dataset.c;
  const css = n.getAttribute?.('color') || n.style?.color;
  if (!css) return null;
  const probe = Object.assign(document.createElement('i'), { style: `color:${css}` });
  el.append(probe);
  const rgb = getComputedStyle(probe).color;
  probe.remove();
  if (rgb === getComputedStyle(el).color) return null;
  const [r, g, b] = rgb.match(/\d+/g).map(Number);
  return '#' + [r, g, b].reduce((h, v) => h + v.toString(16).padStart(2, '0'), '');
}

const sameRuns = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Google's changes that give the text at `start` its look, run by run. A size or font left out goes back to
// the paragraph style's own.
function runRequests(runs, start) {
  let at = start;
  return runs.reduce((list, r) => {
    const range = { startIndex: at, endIndex: (at += r.t.length) };
    const textStyle = { bold: !!r.b, italic: !!r.i, underline: !!r.u, strikethrough: !!r.s };
    if (r.z) textStyle.fontSize = { magnitude: r.z, unit: 'PT' };
    if (r.f) textStyle.weightedFontFamily = { fontFamily: r.f };
    if (r.c) textStyle.foregroundColor = { color: { rgbColor: rgbOf(r.c) } };
    if (r.l) textStyle.link = googleLink(r.l);
    const fields = 'bold,italic,underline,strikethrough,fontSize,weightedFontFamily,foregroundColor,link';
    return list.concat({ updateTextStyle: { range, textStyle, fields } });
  }, []);
}

/* ---------- The toolbar ---------- */

let editingP = null; // the paragraph being changed (it keeps its place when the style menu takes the focus)
let pickedWords = null; // the words last selected in it (a menu takes the focus, and the selection with it)

const options = (o) => Object.entries(o).reduce((h, [v, n]) => h + `<option value="${v}">${n}</option>`, '');
$('#wTools').innerHTML =
  '<button type="button" data-cmd="undo" aria-label="Undo">↶</button><button type="button" data-cmd="redo" aria-label="Redo">↷</button>' +
  LOOKS_RUN.reduce((h, [k, name]) => h + `<button type="button" data-look="${name}" class="t-${k}" aria-label="${name[0].toUpperCase() + name.slice(1)}">${k.toUpperCase()}</button>`, '') +
  '<button type="button" data-cmd="link" aria-label="Link">🔗</button>' +
  '<button type="button" data-list="bullet" aria-label="Bullet list">•≡</button><button type="button" data-list="number" aria-label="Numbered list">1≡</button>' +
  `<select id="wAlign" aria-label="Alignment">${options(ALIGNS)}</select>` +
  `<select id="wColour" aria-label="Text colour"><option value="">Colour</option>${Object.entries(COLOURS).reduce((h, [v, n]) => h + `<option value="${v}" style="color:${v}">■ ${n}</option>`, '')}</select>` +
  `<select id="wStyle" aria-label="Paragraph style">${Object.entries(PARA_STYLES).reduce((h, [v, n]) => h + `<option value="${v}">${n}</option>`, '')}</select>` +
  `<select id="wSize" aria-label="Text size"><option value="">Size</option>${SIZES.reduce((h, z) => h + `<option>${z}</option>`, '')}</select>` +
  `<select id="wFont" aria-label="Font"><option value="">Font</option>${FONTS.reduce((h, f) => h + `<option style="font-family:'${f}'">${f}</option>`, '')}</select>`;

// tapping a button doesn't take the focus away from the paragraph
$('#wTools').addEventListener('pointerdown', (e) => e.target.closest('button') && e.preventDefault());
$('#wTools').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (btn?.dataset.cmd) return command(btn.dataset.cmd);
  if (btn?.dataset.list) return setParaLook('list', paraLook().list === btn.dataset.list ? '' : btn.dataset.list);
  const look = btn?.dataset.look;
  if (!look) return;
  if (!editingP?.isContentEditable) return toast('Tap a paragraph first, then select words');
  document.execCommand('styleWithCSS', false, false);
  document.execCommand(look === 'strikethrough' ? 'strikeThrough' : look);
  editingP.dispatchEvent(new Event('input', { bubbles: true }));
  drawTools();
});

// Undo, redo (inside the paragraph you're changing) and links
function command(cmd) {
  if (!editingP?.isContentEditable) return toast('Tap a paragraph first, then select words');
  if (cmd === 'link') {
    const inLink = getSelection().anchorNode?.parentElement?.closest('a');
    if (inLink && editingP.contains(inLink)) {
      getSelection().selectAllChildren(inLink);
      document.execCommand('unlink');
    } else {
      if (getSelection().isCollapsed) return toast('Select the words for the link first');
      const words = getSelection().getRangeAt(0).cloneRange();
      const url = prompt(tr('Link address'), 'https://')?.trim();
      if (!url || url === 'https://') return;
      editable(editingP);
      getSelection().removeAllRanges();
      getSelection().addRange(words);
      document.execCommand('createLink', false, /^(https?:|mailto:|heading:|bookmark:)/.test(url) ? url : 'https://' + url);
    }
  } else document.execCommand(cmd);
  editingP.dispatchEvent(new Event('input', { bubbles: true }));
  drawTools();
}

// Links don't open while you write (tap them to change them); the address shows when you hold or hover them
$('#wDoc').addEventListener('click', (e) => e.target.closest('a') && e.preventDefault());

// The paragraph's look ({ named, align, list }) and changing one part of it
function paraLook() {
  const p = editingP && writing?.paras[editingP.dataset.i];
  return p ? lookOf(p, editingP.dataset.i, loadDraft(writing.b)) : { named: 'NORMAL_TEXT', align: 'START', list: '' };
}
function setParaLook(key, value) {
  if (!editingP) return toast('Tap a paragraph first, then select words');
  const i = editingP.dataset.i;
  const p = writing.paras[i];
  const draft = loadDraft(writing.b);
  const st = { ...draft.styles[i], [key]: value };
  if (value === lookOf(p, i, { styles: {} })[key]) delete st[key]; // back to how it is in the Doc
  if (Object.keys(st).length) draft.styles[i] = st;
  else delete draft.styles[i];
  keepDraft(draft);
  const keep = editingP.dataset.i;
  drawDoc(); // the heading, list numbers and alignment, drawn again
  const p2 = $(`#wDoc p[data-i="${keep}"]`);
  if (p2 && !p.fixed) editable(p2);
  drawCount();
}

// The style and alignment menus work on the whole paragraph you're changing
$('#wStyle').onchange = (e) => setParaLook('named', e.target.value);
$('#wAlign').onchange = (e) => setParaLook('align', e.target.value);

// The size and font menus: the selected words get the size or font picked ("Size" or "Font": the paragraph's own).
// The browser wraps the words in a marker (<font size="7"> for a size, <font face="ws-mark"> for a font: each one
// clears only the old value of what's being changed), which is turned into our own style.
// shortcut: words inside a bigger piece already sized or fonted can't go back to the paragraph's own; pick a value.
function sizeOrFont(key, value) {
  if (key === 'c') return colour(value);
  if (!editingP || !pickedWords || pickedWords.collapsed) return toast('Tap a paragraph first, then select words');
  editable(editingP);
  getSelection().removeAllRanges();
  getSelection().addRange(pickedWords);
  document.execCommand('styleWithCSS', false, false);
  if (key === 'z') document.execCommand('fontSize', false, '7');
  else document.execCommand('fontName', false, 'ws-mark');
  const prop = key === 'z' ? 'fontSize' : 'fontFamily';
  editingP.querySelectorAll(key === 'z' ? 'font[size="7"]' : 'font[face="ws-mark"]').forEach((mark) => {
    mark.removeAttribute(key === 'z' ? 'size' : 'face');
    mark.querySelectorAll('*').forEach((n) => {
      n.style[prop] = '';
      if (key === 'f') n.removeAttribute('face');
    });
    mark.style[prop] = !value ? '' : key === 'z' ? `${value / 11}em` : `'${cleanFont(value)}'`;
  });
  if (key === 'f') useFont(value);
  editingP.dispatchEvent(new Event('input', { bubbles: true }));
  drawTools();
}
// A colour: the browser marks the words with <font color="#010203">, which becomes our own data-c ("Colour": none)
function colour(value) {
  if (!editingP || !pickedWords || pickedWords.collapsed) return toast('Tap a paragraph first, then select words');
  editable(editingP);
  getSelection().removeAllRanges();
  getSelection().addRange(pickedWords);
  document.execCommand('styleWithCSS', false, false);
  document.execCommand('foreColor', false, '#010203');
  editingP.querySelectorAll('font[color="#010203"]').forEach((mark) => {
    mark.removeAttribute('color');
    mark.querySelectorAll('[data-c],font[color]').forEach((n) => {
      delete n.dataset.c;
      n.removeAttribute('color');
      n.style.color = '';
    });
    if (value) mark.dataset.c = value;
    mark.style.color = value && !tooDark(value) ? value : '';
  });
  editingP.dispatchEvent(new Event('input', { bubbles: true }));
  drawTools();
}
$('#wColour').onchange = (e) => sizeOrFont('c', e.target.value);
$('#wSize').onchange = (e) => sizeOrFont('z', +e.target.value);
$('#wFont').onchange = (e) => sizeOrFont('f', e.target.value);

// The size and font set where the selection starts ('' when it's the paragraph's own)
function lookAtSelection(key) {
  for (let n = getSelection().anchorNode; n && n !== editingP; n = n.parentNode) {
    const v = n.nodeType === 1 && (key === 'z' ? sizeOf(n, editingP) : key === 'c' ? colourOf(n, editingP) : fontOf(n, editingP));
    if (v) return String(v);
  }
  return '';
}

// A menu that doesn't list the value shown gets it added (a 15-point size or a font from Google Docs)
function showIn(select, value) {
  if (value && ![...select.options].some((o) => o.value === value)) select.add(new Option(value, value));
  select.value = value;
}

// The buttons light up for the look of the selected words, the menu shows the paragraph's style
function drawTools() {
  const on = !!editingP?.isContentEditable;
  $$('#wTools [data-look]').forEach((b) => b.classList.toggle('on', on && document.queryCommandState(b.dataset.look === 'strikethrough' ? 'strikeThrough' : b.dataset.look)));
  if (editingP) {
    const look = paraLook();
    $('#wStyle').value = look.named;
    $('#wAlign').value = look.align;
    $$('#wTools [data-list]').forEach((b) => b.classList.toggle('on', look.list === b.dataset.list));
  }
  const inside = on && getSelection().rangeCount && editingP.contains(getSelection().anchorNode);
  if (!inside) return;
  // (only selected words are kept: tapping a menu can drop the selection to a bare cursor first)
  if (!getSelection().isCollapsed) pickedWords = getSelection().getRangeAt(0).cloneRange();
  showIn($('#wSize'), lookAtSelection('z'));
  showIn($('#wFont'), lookAtSelection('f'));
  showIn($('#wColour'), lookAtSelection('c'));
}
document.addEventListener('selectionchange', () => $('#dlgWrite').open && drawTools());
