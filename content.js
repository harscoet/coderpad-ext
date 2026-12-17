// A single floating button living in <body>, outside Monaco's DOM.
// It is positioned over the hovered editor, so nothing is injected into Monaco.
const btn = document.createElement('button');
btn.className = 'cpx-btn';
btn.type = 'button';
btn.textContent = 'Copier';
// Keep events away from the editor and don't steal its focus
['mousedown', 'mouseup', 'pointerdown', 'pointerup'].forEach((t) =>
  btn.addEventListener(t, (e) => { e.stopPropagation(); if (t === 'mousedown') e.preventDefault(); })
);

let current = null; // hovered top-level Monaco editor element

function topEditor(target) {
  let ed = target instanceof Element ? target.closest('.monaco-editor') : null;
  while (ed && ed.parentElement?.closest('.monaco-editor')) ed = ed.parentElement.closest('.monaco-editor');
  return ed && ed.querySelector('.view-lines') ? ed : null;
}

function place() {
  if (!current || !current.isConnected) return hide();
  const r = current.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return hide();
  if (!btn.isConnected) document.body.appendChild(btn);
  btn.style.top = Math.max(r.top, 0) + 6 + 'px';
  btn.style.right = Math.max(window.innerWidth - r.right, 0) + 6 + 'px';
  btn.classList.add('cpx-show');
}

function hide() {
  current = null;
  btn.classList.remove('cpx-show');
}

document.addEventListener('mouseover', (e) => {
  if (e.target === btn) return;
  const ed = topEditor(e.target);
  if (ed) { current = ed; place(); } else if (current) hide();
}, true);
window.addEventListener('scroll', place, true);
window.addEventListener('resize', place);

function getMonacoText(ed) {
  return new Promise((resolve) => {
    const id = String(Date.now());
    const done = (text) => { ed.removeAttribute('data-cpx-idx'); resolve(text); };
    const t = setTimeout(() => done(null), 500);
    window.addEventListener('cpx-editor-text', (e) => { clearTimeout(t); done(e.detail); }, { once: true });
    ed.setAttribute('data-cpx-idx', id);
    window.dispatchEvent(new CustomEvent('cpx-get-editor', { detail: id }));
  });
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  btn.textContent = 'Copié ✓';
  btn.classList.add('cpx-ok');
  setTimeout(() => { btn.textContent = 'Copier'; btn.classList.remove('cpx-ok'); }, 1200);
}

btn.addEventListener('click', async (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (!current) return;
  const text = await getMonacoText(current);
  if (text != null) copy(text);
});
