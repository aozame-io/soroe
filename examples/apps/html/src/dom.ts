// A tiny DOM helper: h('div', { class: 'x', onclick }, ...children). Plain DOM, no framework.
type Attrs = Record<string, unknown>;
type Child = Node | string | number | null | undefined | false | Child[];

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function')
      el.addEventListener(k.slice(2), (e) => {
        Reflect.apply(v, el, [e]);
      });
    else if (k in el && !k.includes('-') && k !== 'role') Reflect.set(el, k, v);
    else el.setAttribute(k, v === true ? '' : typeof v === 'string' ? v : JSON.stringify(v));
  }
  append(el, children);
  return el;
}

function append(el: Element, children: Child[]) {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else el.append(c instanceof Node ? c : String(c));
  }
}

let seq = 0;
export const uid = (p: string) => `${p}-${String((seq += 1))}`;
