// "My presets": save the current settings under your own name, edit them, export and import them as JSON files.
// Stored in this browser (localStorage). A preset is never overwritten: a name already taken gets -2, -3 and so on.
import { sanitizePreset } from '../engine/presets.js';

const STORE = 'aeolian.presets.v1';
const read = () => { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch { return {}; } };
const write = (o) => { try { localStorage.setItem(STORE, JSON.stringify(o)); } catch {} };

export function initUserPresets({ host, current, apply, say }) {
  let saved = read();
  const box = document.createElement('div'); box.className = 'row mypresets'; box.style.gridColumn = '1 / -1';
  box.innerHTML = `<label>My presets</label><select></select>
    <span class="btns"><button type="button" data-a="apply">Use</button> <button type="button" data-a="save">Save current…</button> <button type="button" data-a="edit">Edit…</button> <button type="button" data-a="export">Export</button> <button type="button" data-a="import">Import…</button></span>
    <input type="file" accept=".json,application/json" hidden>
    <div class="note desc" style="grid-column:1/-1"></div>`;
  const sel = box.querySelector('select'), file = box.querySelector('input'), note = box.querySelector('.desc');
  const dlg = document.createElement('dialog');
  dlg.innerHTML = '<form method="dialog"><p>Edit the preset as JSON. The name, description, style and the values can all be changed. A new name makes a new preset; the same name saves your edit.</p><textarea rows="18" cols="64" spellcheck="false"></textarea><p><button value="ok">Save edit</button> <button value="cancel">Cancel</button></p></form>';
  const ta = dlg.querySelector('textarea');
  document.body.append(dlg);

  const fresh = (name) => { let n = name, i = 2; while (saved[n]) n = `${name}-${i++}`; return n; };
  function refill(pick) {
    sel.innerHTML = '';
    const names = Object.keys(saved);
    if (!names.length) sel.add(new Option('(none saved yet)', ''));
    for (const n of names) sel.add(new Option(n, n));
    if (pick && saved[pick]) sel.value = pick;
    note.textContent = saved[sel.value] ? (saved[sel.value].desc || 'Your own preset.') : 'Save the current settings under a name, then use, edit or export them. Exported files also work on the command line: node cli.js --preset my-preset.json';
  }
  sel.onchange = () => refill(sel.value);
  const download = (name, text) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const safeFile = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'preset';

  box.onclick = (e) => {
    const a = e.target.dataset && e.target.dataset.a; if (!a) return;
    const p = saved[sel.value];
    if (a === 'save') {
      const asked = prompt('Name for this preset:', ''); if (!asked || !asked.trim()) return;
      const name = fresh(asked.trim().slice(0, 60));
      const desc = prompt('Short description (optional):', '') || '';
      const { values, style } = current();
      saved[name] = sanitizePreset({ kind: 'solar-aeolia-preset', name, desc, style, values });
      write(saved); refill(name); say(name === asked.trim() ? `Saved preset "${name}".` : `"${asked.trim()}" was taken, so this one is saved as "${name}".`);
    } else if (a === 'apply') { if (p) { apply(p); say(`Using preset "${sel.value}".`); } }
    else if (a === 'edit') {
      if (!p) return;
      ta.value = JSON.stringify(p, null, 2); dlg.dataset.was = sel.value; dlg.showModal();
    } else if (a === 'export') { if (p) download(`solar-aeolia-preset-${safeFile(p.name)}.json`, JSON.stringify(p, null, 2) + '\n'); }
    else if (a === 'import') file.click();
  };
  dlg.addEventListener('close', () => {
    if (dlg.returnValue !== 'ok') return;
    try {
      const q = sanitizePreset(JSON.parse(ta.value));
      const was = dlg.dataset.was;
      if (q.name !== was) q.name = fresh(q.name); // a new name never replaces another preset
      saved[q.name] = q; write(saved); refill(q.name); say(`Saved preset "${q.name}".`);
    } catch (err) { say('That edit was not saved: ' + err.message); }
  });
  file.onchange = async () => {
    const f = file.files[0]; if (!f) return;
    try {
      const q = sanitizePreset(JSON.parse(await f.text()));
      q.name = fresh(q.name);
      saved[q.name] = q; write(saved); refill(q.name); say(`Imported preset "${q.name}".`);
    } catch (err) { say('Could not import that file: ' + err.message); }
    file.value = '';
  };
  refill();
  return box;
}
