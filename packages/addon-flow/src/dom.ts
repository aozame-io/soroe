/** Makes elements. */
type Child = Node | string | undefined;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Record<string, string>,
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  Object.entries(attributes).forEach(([name, value]) => {
    el.setAttribute(name, value);
  });
  el.append(...children.filter((c) => c !== undefined));
  return el;
}

export function svg(
  tag: string,
  attributes: Record<string, string>,
  ...children: Node[]
): SVGElement {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attributes).forEach(([name, value]) => {
    el.setAttribute(name, value);
  });
  el.append(...children);
  return el;
}
