// Runs in the page's world: finds the Monaco instance to read the full content (not just rendered lines).
const isEditor = (o) => o && typeof o.getModel === 'function' && typeof o.getSelection === 'function';

function fromFiber(fiber) {
  const seen = new Set();
  const stack = [fiber];
  let n = 0;
  while (stack.length && n++ < 5000) {
    const f = stack.pop();
    if (!f || seen.has(f)) continue;
    seen.add(f);
    const cands = [f.stateNode?.editor, f.memoizedProps?.editor, f.stateNode];
    for (let s = f.memoizedState; s && typeof s === 'object'; s = s.next) {
      cands.push(s.memoizedState, s.memoizedState?.current);
      if (!('next' in s)) break;
    }
    for (const c of cands) if (isEditor(c)) return c;
    stack.push(f.child, f.sibling);
  }
  return null;
}

function findEditor(el) {
  // 1) Global API, if exposed
  try {
    const eds = window.monaco?.editor?.getEditors?.() ?? [];
    const hit = eds.find((e) => e.getContainerDomNode?.()?.contains(el) || el.contains(e.getContainerDomNode?.()));
    if (hit) return hit;
  } catch {}
  // 2) React internals: walk up the element's ancestors
  for (let node = el; node; node = node.parentElement) {
    const key = Object.keys(node).find((k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$'));
    if (!key) continue;
    const ed = fromFiber(node[key]);
    if (ed) return ed;
  }
  return null;
}

window.addEventListener('cpx-get-editor', (e) => {
  let text = null;
  try {
    const el = document.querySelector(`[data-cpx-idx="${CSS.escape(String(e.detail))}"]`);
    const ed = el && findEditor(el);
    text = ed?.getModel?.()?.getValue?.() ?? null;
  } catch {}
  window.dispatchEvent(new CustomEvent('cpx-editor-text', { detail: text }));
});
