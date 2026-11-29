'use strict';
// THE PAGE — how "Open and write" (10-write.js) looks to you while you write:
//   • A− / A+: smaller or bigger text (only on this phone; the Doc doesn't change)
//   • ◐: a light paper page or the dark attic page (dark colours from the Doc only show on the light page)
//   • ⛶ focus mode: the whole screen for your writing, nothing else, and the line you're typing stays in
//     the middle of the screen, like on a typewriter
// Both choices are kept in set.page.

set.page = { z: 1, paper: false, ...set.page };

function drawPage() {
  $('#wDoc').style.setProperty('--wz', set.page.z);
  $('#wDoc').classList.toggle('paper', set.page.paper);
  $('#wPaper').classList.toggle('on', set.page.paper);
}
drawPage();

$('#wView').addEventListener('click', (e) => {
  const z = e.target.closest('[data-z]')?.dataset.z;
  if (!z) return;
  set.page.z = Math.round(Math.min(1.6, Math.max(0.8, set.page.z + +z)) * 10) / 10;
  saveSet();
  drawPage();
});

$('#wPaper').onclick = () => {
  set.page.paper = !set.page.paper;
  saveSet();
  drawPage();
  if (writing?.paras.length) drawDoc(); // the Doc's colours, shown or not
};

/* ---------- Focus mode ---------- */

function focusMode(on) {
  $('#dlgWrite').classList.toggle('focus', on);
  $('#wFocus').classList.toggle('on', on);
  // full screen too where the phone allows it (an installed app may already be)
  if (on) document.documentElement.requestFullscreen?.().catch(() => {});
  else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (on) toMiddle();
}
$('#wFocus').onclick = () => focusMode(!$('#dlgWrite').classList.contains('focus'));
$('#dlgWrite').addEventListener('close', () => $('#dlgWrite').classList.contains('focus') && focusMode(false));

// The line you're typing goes to the middle of the screen
function toMiddle() {
  if (!$('#dlgWrite').classList.contains('focus')) return;
  const sel = getSelection();
  const inDoc = sel.rangeCount && $('#wDoc').contains(sel.anchorNode);
  const rect = inDoc ? sel.getRangeAt(0).getClientRects()[0] || editingP?.getBoundingClientRect() : null;
  if (!rect) return;
  const box = $('#wDoc').getBoundingClientRect();
  $('#wDoc').scrollTop += rect.top - box.top - box.height / 2;
}
$('#wDoc').addEventListener('input', () => requestAnimationFrame(toMiddle));
