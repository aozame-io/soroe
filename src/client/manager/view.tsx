/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** What Soroe's Preact screens share: icons, and nodes that were made without Preact. */
import { icon, type IconName, type IconSize } from '#ui';

const drawn = new Map<string, { class: string; svg: string }>();

/** An icon of the design system. */
export function Icon({ name, size = 'm' }: { name: IconName; size?: IconSize }) {
  const key = `${name} ${size}`;
  let it = drawn.get(key);
  if (it === undefined) {
    const el = icon(name, size);
    it = { class: el.getAttribute('class') ?? '', svg: el.innerHTML };
    drawn.set(key, it);
  }
  return (
    <svg
      class={it.class}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.3"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      // oxlint-disable-next-line react/no-danger -- デザインシステムのアイコンの中身（固定の文字列）
      dangerouslySetInnerHTML={{ __html: it.svg }}
    />
  );
}

/** A node made outside Preact, such as an addon's label, in an element of its own (without a box unless it has a class). */
export function Dom({ node, class: name }: { node: Node; class?: string | undefined }) {
  return (
    <span
      class={name}
      style={name === undefined ? 'display:contents' : undefined}
      ref={(el) => {
        if (el !== null && el.firstChild !== node) el.replaceChildren(node);
      }}
    />
  );
}
