const SKIP = 'data-cpx';

async function copy(text, btn) {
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
  const old = btn.textContent;
  btn.textContent = 'Copié ✓';
  btn.classList.add('cpx-ok');
  setTimeout(() => { btn.textContent = old; btn.classList.remove('cpx-ok'); }, 1200);
}

function addButton(host, getText) {
  if (host.hasAttribute(SKIP)) return;
  host.setAttribute(SKIP, '1');
  host.classList.add('cpx-wrap');
  const btn = document.createElement('button');
  btn.className = 'cpx-btn';
  btn.type = 'button';
  btn.textContent = 'Copier';
  btn.addEventListener('mousedown', (e) => e.preventDefault()); // don't steal focus from the editor
  btn.addEventListener('click', async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const text = await getText();
    if (text != null) copy(text, btn);
  });
  host.appendChild(btn);
}

function getMonacoText(i) {
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(null), 500);
    window.addEventListener('cpx-editor-text', (e) => { clearTimeout(t); resolve(e.detail); }, { once: true });
    window.dispatchEvent(new CustomEvent('cpx-get-editor', { detail: i }));
  });
}

function scan() {
  const editors = [...document.querySelectorAll('.monaco-editor')].filter(
    (ed) => !ed.parentElement.closest('.monaco-editor') && ed.querySelector('.view-lines')
  );
  editors.forEach((ed, i) => {
    if (ed.closest('.monaco-hover')) return;
    ed.setAttribute('data-cpx-idx', i);
    addButton(ed, () => getMonacoText(i));
  });
}

let timer;
new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(scan, 300); })
  .observe(document.documentElement, { childList: true, subtree: true });
scan();
