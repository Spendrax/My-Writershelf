'use strict';
// FIND AND REPLACE — in "Open and write" (10-write.js): 🔍 opens a bar that finds words in the whole Doc (capitals
// or not), lights them up, and jumps from one to the next. "Replace" changes the one shown, "Replace all" every
// one; like any change, they're kept on this phone until you save to the Doc.
// Pictures and tables (fixed paragraphs) are left out: they can only be changed in Google Docs.
// shortcut: words split by a line break inside a paragraph aren't found as one. Upgrade: search across '\v'.

let finds = []; // [{ i: paragraph number, at: where in its text, len }]
let findAt = -1; // the one shown

// Where a place in a paragraph's text is on screen (a line break counts as one, like '\v' in the text)
function domPoint(p, off) {
  const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeType === 3) {
      if (off <= n.length) return [n, off];
      off -= n.length;
    } else if (n.nodeName === 'BR') {
      if (off === 0) return [n.parentNode, [...n.parentNode.childNodes].indexOf(n)];
      off -= 1;
    }
  }
  return [p, p.childNodes.length];
}

function domRange(f) {
  const p = $(`#wDoc p[data-i="${f.i}"]`);
  if (!p) return null;
  const r = document.createRange();
  r.setStart(...domPoint(p, f.at));
  r.setEnd(...domPoint(p, f.at + f.len));
  return r;
}

// Lights the finds up (browsers without highlights still jump to each one)
function lightUp() {
  if (!window.CSS?.highlights) return;
  CSS.highlights.delete('ws-find');
  CSS.highlights.delete('ws-here');
  const ranges = finds.reduce((l, f) => {
    const r = domRange(f);
    return r ? l.concat(r) : l;
  }, []);
  if (ranges.length) CSS.highlights.set('ws-find', new Highlight(...ranges));
  const here = finds[findAt] && domRange(finds[findAt]);
  if (here) CSS.highlights.set('ws-here', new Highlight(here));
}

function search() {
  const q = $('#fText').value.toLowerCase();
  const draft = loadDraft(writing.b);
  finds = !q
    ? []
    : writing.paras.reduce((l, p, i) => {
        if (draft.gone[i] || p.fixed) return l;
        const text = textOf(p, i, draft).toLowerCase();
        for (let at = text.indexOf(q); at >= 0; at = text.indexOf(q, at + q.length)) l.push({ i, at, len: q.length });
        return l;
      }, []);
  findAt = Math.min(Math.max(findAt, 0), finds.length - 1);
  drawFinds();
}

function drawFinds() {
  $('#fCount').textContent = $('#fText').value ? (finds.length ? `${findAt + 1} / ${finds.length}` : '0') : '';
  lightUp();
}

// Jumps to the next (1) or previous (-1) one and scrolls it to the middle
function findGo(step) {
  if (!finds.length) return;
  findAt = (findAt + step + finds.length) % finds.length;
  drawFinds();
  const r = domRange(finds[findAt]);
  if (!r) return;
  const box = $('#wDoc').getBoundingClientRect();
  $('#wDoc').scrollTop += r.getBoundingClientRect().top - box.top - box.height / 2;
}

// The runs of a paragraph with `len` letters at `at` replaced: the new words take the look of the ones replaced
function spliceRuns(runs, at, len, text) {
  if (!runs.length) return text ? [{ t: text }] : [];
  let pos = 0;
  let done = false;
  return runs.reduce((out, r, n) => {
    const s = pos;
    pos += r.t.length;
    const cut = (x) => Math.min(Math.max(x - s, 0), r.t.length);
    addRun(out, r.t.slice(0, cut(at)), r);
    if (!done && (at < pos || n === runs.length - 1)) {
      addRun(out, text, r);
      done = true;
    }
    addRun(out, r.t.slice(cut(at + len)), r);
    return out;
  }, []);
}

// Replaces some finds (from the last to the first, so the places of the others stay right)
function replace(list) {
  const draft = loadDraft(writing.b);
  [...list].sort((a, b) => b.i - a.i || b.at - a.at).forEach((f) => {
    const p = writing.paras[f.i];
    const runs = spliceRuns(draft.edits[f.i] || p.runs, f.at, f.len, $('#fWith').value);
    if (sameRuns(runs, p.runs)) delete draft.edits[f.i];
    else draft.edits[f.i] = runs;
  });
  keepDraft(draft);
  drawDoc();
  drawCount();
  search();
}

$('#wFindBtn').onclick = () => {
  $('#wFind').hidden = !$('#wFind').hidden;
  $('#wFindBtn').classList.toggle('on', !$('#wFind').hidden);
  if ($('#wFind').hidden) return ($('#fText').value = '', search());
  $('#fText').focus();
};
$('#fText').oninput = () => {
  findAt = 0;
  search();
  findGo(0);
};
$('#fText').onkeydown = (e) => e.key === 'Enter' && findGo(e.shiftKey ? -1 : 1);
$('#wFind').addEventListener('click', (e) => {
  const step = e.target.closest('[data-go]')?.dataset.go;
  if (step) findGo(+step);
});
$('#fOne').onclick = () => {
  if (!finds[findAt]) return;
  replace([finds[findAt]]);
  findGo(0);
};
$('#fAll').onclick = () => {
  const n = finds.length;
  if (!n) return;
  replace(finds);
  toast(`${num(n)} replaced`);
};

// Typing in the Doc or opening it again: the finds follow
on('drawn', () => !$('#wFind').hidden && search());
$('#wDoc').addEventListener('input', () => !$('#wFind').hidden && search());
$('#dlgWrite').addEventListener('close', () => {
  $('#fText').value = '';
  $('#wFind').hidden = true;
  $('#wFindBtn').classList.remove('on');
  search();
});
