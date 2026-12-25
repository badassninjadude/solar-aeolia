// Collapsible sections. A section is a heading button plus a body; what the person leaves open is remembered
// in this browser (localStorage key aeolian.ui.v1). This only changes what is shown: no setting or song is touched.
const KEY = 'aeolian.ui.v1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
let saved = read();
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };

// box: the section element. head: the element holding the title (a legend or h2); its text becomes a button.
// bodyNodes: the elements to hide when closed. Returns {open(persist), isOpen}.
export function makeFold({ box, head, bodyNodes, id, defaultOpen, onOpen }) {
  const body = document.createElement('div'); body.className = 'fbody'; body.id = 'fold-' + id;
  bodyNodes.forEach((n) => body.append(n));
  head.after(body);
  const title = head.textContent;
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'fold';
  btn.setAttribute('aria-controls', body.id);
  head.textContent = ''; head.append(btn);
  const set = (open, persist) => {
    box.classList.toggle('folded', !open);
    body.hidden = !open; btn.setAttribute('aria-expanded', String(open));
    btn.textContent = (open ? '▾ ' : '▸ ') + title;
    btn.title = open ? `Hide ${title}` : `Show ${title}`;
    if (persist) { saved[id] = open; write(); }
    if (open && onOpen) onOpen();
  };
  btn.onclick = () => set(body.hidden, true);
  set(id in saved ? !!saved[id] : defaultOpen, false);
  // setOpen changes only what is shown (not remembered): the tutorial uses it to show a section and put it back.
  return { box, open: () => { if (body.hidden) set(true, false); }, isOpen: () => !body.hidden, setOpen: (o) => set(o, false) };
}
