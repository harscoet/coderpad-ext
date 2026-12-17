// A single floating button living in <body>, outside Monaco's DOM.
// It is positioned over the hovered editor, so nothing is injected into Monaco.
const btn = document.createElement('button');
btn.className = 'cpx-btn';
btn.type = 'button';
btn.title = 'Copy';
btn.setAttribute('aria-label', 'Copy');
const ICON_COPY = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
const ICON_OK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
btn.innerHTML = ICON_COPY;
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
  btn.style.right = Math.max(window.innerWidth - r.right, 0) + 24 + 'px';
  btn.classList.add('cpx-show');
}

function hide() {
  current = null;
  btn.classList.remove('cpx-show');
}

document.addEventListener('mouseover', (e) => {
  if (btn.contains(e.target)) return; // target may be the inner <svg>/<path>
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
  btn.innerHTML = ICON_OK;
  btn.classList.add('cpx-ok');
  setTimeout(() => { btn.innerHTML = ICON_COPY; btn.classList.remove('cpx-ok'); }, 1200);
}

btn.addEventListener('click', async (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (!current) return;
  const text = await getMonacoText(current);
  if (text != null) copy(text);
});
