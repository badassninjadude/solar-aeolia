// Tutorial. Part 1 is a five-step quick start (opens on a first visit); part 2 tours every section. Each step highlights
// one thing and says what it is for. It only shows text: it never clicks anything, changes a setting or touches a song.
// A section the tutorial opens (reveal) is put back the way it was when the step is left.
// Keyboard: Tab stays in the card, Left/Right arrows move, Escape closes. Phones: under 640 px wide the card sits at the bottom.
const SEEN = 'aeolian.tutorial.v1';

export function initTutorial({ parts, button, auto }) {
  let part = 1, i = 0, root = null, opener = null, undo = null, menu = false, fromPart2 = false;
  const seen = () => { try { return localStorage.getItem(SEEN) === '1'; } catch { return true; } };
  const markSeen = () => { try { localStorage.setItem(SEEN, '1'); } catch {} };
  const steps = () => parts[part].steps;

  function ensureRoot(from) {
    if (root) return;
    markSeen(); opener = from || document.activeElement;
    root = document.createElement('div'); root.className = 'tut';
    root.innerHTML = `<div class="tut-block"></div><div class="tut-ring"></div>
      <div class="tut-card" role="dialog" aria-modal="true" aria-labelledby="tut-title" aria-describedby="tut-text">
        <div class="tut-step dim" aria-live="polite"></div><div class="tut-bar" aria-hidden="true"><i></i></div>
        <h3 id="tut-title"></h3><p id="tut-text"></p><p class="tut-extra dim" hidden></p><div class="tut-btns"></div></div>`;
    document.body.append(root);
    root.onclick = (e) => { const a = e.target.dataset && e.target.dataset.a; if (a) act(a); };
    document.addEventListener('keydown', onKey, true);
    addEventListener('resize', place); addEventListener('scroll', place, true);
  }
  function close() {
    if (!root) return;
    if (undo) { undo(); undo = null; }
    root.remove(); root = null; document.body.style.paddingBottom = '';
    document.removeEventListener('keydown', onKey, true);
    removeEventListener('resize', place); removeEventListener('scroll', place, true);
    if (opener && opener.focus) opener.focus();
  }
  function act(a) {
    if (a === 'skip') close();
    else if (a === 'back') { if (!i && part === 2 && !fromPart2) go2(); else go(i - 1); }
    else if (a === 'next') go(i + 1);
    else if (a === 'part1') start(1, 0);
    else if (a === 'part2') start(2, 0);
    else if (a === 'done') close();
  }
  function go2() { part = 1; fromPart2 = false; go(parts[1].steps.length - 1); }
  function onKey(e) {
    if (!root) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    const inField = e.target.closest && e.target.closest('input,select,textarea');
    if (!menu && e.key === 'ArrowRight' && !inField) { e.preventDefault(); const last = i === steps().length - 1; if (!last) go(i + 1); }
    else if (!menu && e.key === 'ArrowLeft' && !inField) { e.preventDefault(); if (i > 0 || (part === 2 && !fromPart2)) act('back'); }
    else if (e.key === 'Tab') {
      const bs = [...root.querySelectorAll('.tut-card button:not([disabled])')]; if (!bs.length) return;
      const k = bs.indexOf(document.activeElement);
      if (e.shiftKey && k <= 0) { e.preventDefault(); bs[bs.length - 1].focus(); }
      else if (!e.shiftKey && (k === bs.length - 1 || k < 0)) { e.preventDefault(); bs[0].focus(); }
    }
  }
  const btn = (a, label, cls, disabled) => `<button type="button" data-a="${a}"${cls ? ` class="${cls}"` : ''}${disabled ? ' disabled' : ''}>${label}</button>`;
  function render({ stepText, title, text, extra, pct, buttons }) {
    root.querySelector('.tut-step').textContent = stepText;
    root.querySelector('.tut-bar i').style.width = pct + '%';
    root.querySelector('h3').textContent = title; root.querySelector('#tut-text').textContent = text;
    const ex = root.querySelector('.tut-extra'); ex.hidden = !extra; ex.textContent = extra || '';
    root.querySelector('.tut-btns').innerHTML = buttons;
  }
  // The chooser the Tutorial button opens: pick a part.
  function chooser(from) {
    ensureRoot(from); if (undo) { undo(); undo = null; } menu = true;
    render({ stepText: 'Tutorial', title: 'Where would you like to start?', text: 'The quick start takes five steps. The tour looks at every section of the page.', pct: 0,
      buttons: btn('skip', 'Close') + '<span></span>' + btn('part1', 'Quick start (5 steps)') + btn('part2', 'Tour the sections (8 steps)', 'primary') });
    place(null); root.querySelector('[data-a=part2]').focus({ preventScroll: true });
  }
  // fromPart2 is true only when part 2 was begun from the chooser, so Back stops at its first step.
  function start(p, n, from) { ensureRoot(from); fromPart2 = p === 2 && menu; part = p; go(n); }
  function go(n) {
    menu = false;
    const list = steps();
    if (n >= list.length) { if (part === 1) return; close(); return; }
    i = Math.max(0, n);
    if (undo) { undo(); undo = null; }
    const s = list[i], last = i === list.length - 1;
    let buttons = btn('skip', 'Skip') + '<span></span>';
    buttons += btn('back', 'Back', '', i === 0 && (part === 1 || fromPart2));
    if (!last) buttons += btn('next', 'Next', 'primary');
    else if (part === 1) buttons += btn('done', 'Done') + btn('part2', 'Tour the sections', 'primary');
    else buttons += btn('done', 'Done', 'primary');
    render({ stepText: `${parts[part].name} · Step ${i + 1} of ${list.length}`, title: s.title, text: s.text, extra: s.extra, pct: Math.round(((i + 1) / list.length) * 100), buttons });
    if (s.reveal) undo = s.reveal();
    const t = s.target();
    place(t); // sizes the bottom padding on phones so the page can scroll the section above the card
    if (t && t.scrollIntoView) {
      const tall = t.getBoundingClientRect().height > innerHeight * 0.45;
      t.scrollIntoView({ block: tall ? 'start' : 'center', behavior: 'auto' });
      if (tall) scrollBy(0, -16);
    }
    place(t);
    (root.querySelector('.primary') || root.querySelector('button')).focus({ preventScroll: true });
  }
  function place(t) {
    if (!root) return;
    const ring = root.querySelector('.tut-ring'), card = root.querySelector('.tut-card');
    if (t === undefined) t = menu ? null : steps()[i].target();
    const vw = innerWidth, vh = innerHeight;
    let r = t && t.getBoundingClientRect();
    if (!r || (!r.width && !r.height)) { ring.style.display = 'none'; r = null; } else {
      // clip to the visible part so a tall section still shows a ring
      const top = Math.max(r.top, 4), bottom = Math.min(r.bottom, vh - 4), p = 6;
      r = { left: r.left, right: r.right, top, bottom, width: r.width, height: Math.max(bottom - top, 0), tall: r.height > vh * 0.45 };
      ring.style.display = 'block';
      Object.assign(ring.style, { left: r.left - p + 'px', top: top - p + 'px', width: r.width + 2 * p + 'px', height: r.height + 2 * p + 'px' });
    }
    if (vw < 640) { card.style.cssText = ''; card.classList.add('sheet'); document.body.style.paddingBottom = card.offsetHeight + 24 + 'px'; return; }
    document.body.style.paddingBottom = '';
    card.classList.remove('sheet');
    const cw = Math.min(360, vw - 24), ch = card.offsetHeight;
    let top, left;
    if (!r) { top = vh / 2 - ch / 2; left = (vw - cw) / 2; }
    else if (r.tall) { top = vh - ch - 16; left = (r.left + r.right) / 2 < vw / 2 ? vw - cw - 16 : 16; } // beside a big section: the far bottom corner
    else { top = r.bottom + 14; if (top + ch > vh - 12) top = r.top - ch - 14; left = Math.min(Math.max(12, r.left), vw - cw - 12); }
    card.style.cssText = `width:${cw}px;left:${left}px;top:${Math.max(12, top)}px`;
  }
  button.onclick = () => { if (!root) chooser(button); };
  if (auto && !seen()) setTimeout(() => { if (!root) start(1, 0, document.activeElement); }, 400);
  return { close };
}
