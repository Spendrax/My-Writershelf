'use strict';
// READ ALOUD AND DICTATION — in "Open and write" (10-write.js):
//   • 🔊 reads your book out loud from the paragraph you tapped (or the top), lighting up the one being read;
//     hearing it catches mistakes the eye skips. Tap ⏹ to stop.
//   • 🎤 writes what you say into the paragraph you're changing, until you tap it again.
// Both use the phone's own voice and speech recognition (nothing is sent by this app), in the app's language.

$('#wTools').insertAdjacentHTML(
  'beforeend',
  '<button type="button" id="wRead" aria-label="Read aloud">🔊</button><button type="button" id="wMic" aria-label="Dictate">🎤</button>',
);

/* ---------- Read aloud ---------- */

let reading = false;

function stopReading() {
  reading = false;
  speechSynthesis.cancel();
  $$('#wDoc p.reading').forEach((p) => p.classList.remove('reading'));
  $('#wRead').textContent = '🔊';
  $('#wRead').classList.remove('on');
}

// Reads one paragraph, then the next, until the end or ⏹
function readFrom(p) {
  if (!reading || !p) return stopReading();
  const text = p.innerText.trim();
  if (!text || p.classList.contains('fixed')) return readFrom(p.nextElementSibling);
  $$('#wDoc p.reading').forEach((q) => q.classList.remove('reading'));
  p.classList.add('reading');
  p.scrollIntoView({ block: 'center', behavior: 'smooth' });
  const say = new SpeechSynthesisUtterance(text);
  say.lang = document.documentElement.lang || 'en';
  say.onend = () => readFrom(p.nextElementSibling);
  say.onerror = () => stopReading();
  speechSynthesis.speak(say);
}

$('#wRead').onclick = () => {
  if (!window.speechSynthesis) return toast('This phone can’t read aloud');
  if (reading) return stopReading();
  reading = true;
  $('#wRead').textContent = '⏹';
  $('#wRead').classList.add('on');
  readFrom(editingP?.isConnected ? editingP : $('#wDoc p[data-i]'));
};

/* ---------- Dictation ---------- */

let listening = null; // the speech recognition at work

function stopListening() {
  listening?.stop();
  listening = null;
  $('#wMic').classList.remove('on');
}

$('#wMic').onclick = () => {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) return toast('This browser can’t take dictation');
  if (listening) return stopListening();
  if (!editingP?.isContentEditable) return toast('Tap a paragraph first, then select words');
  const p = editingP;
  listening = new Recognition();
  listening.lang = document.documentElement.lang || 'en';
  listening.continuous = true;
  listening.onresult = (e) => {
    const said = [...e.results].slice(e.resultIndex).reduce((t, r) => (r.isFinal ? t + r[0].transcript : t), '').trim();
    if (!said || !p.isConnected) return;
    // where the cursor was in the paragraph (or its end)
    const sel = getSelection();
    const at = sel.rangeCount && p.contains(sel.anchorNode) ? sel.getRangeAt(0).cloneRange() : null;
    editable(p);
    sel.removeAllRanges();
    if (at) sel.addRange(at);
    else {
      sel.selectAllChildren(p);
      sel.collapseToEnd();
    }
    const before = p.innerText.replace(/\s+$/, '');
    // a space before, unless it starts the paragraph
    document.execCommand('insertText', false, (before && !/\s$/.test(getSelection().anchorNode?.textContent?.slice(0, getSelection().anchorOffset) || '') ? ' ' : '') + said);
  };
  listening.onend = () => listening && stopListening();
  listening.onerror = (e) => {
    if (e.error === 'not-allowed') toast('Allow the microphone to dictate');
    stopListening();
  };
  listening.start();
  $('#wMic').classList.add('on');
};

$('#dlgWrite').addEventListener('close', () => {
  stopReading();
  stopListening();
});
