/** What a page looks like, as a text to compare: made of its elements, without a picture. */

/** Differ between two loads of the same page, or say nothing about the look. */
const IGNORED =
  /^(?:id|for|name|value|checked|nonce|aria-(?:labelledby|describedby|controls|owns|activedescendant|details|errormessage))$/u;
const SKIPPED = 'script, style, link, template, noscript';

export type Look = {
  /** The elements and texts. */
  page: string;
  /** What the fields hold. */
  fields: string;
};

const isElement = (node: Node): node is Element => node.nodeType === 1;

export function lookOf({ body }: Document): Look {
  const page: string[] = [];
  const fields: string[] = [];
  const read = (node: Node): void => {
    if (node.nodeType === 3) {
      const text = node.textContent?.trim() ?? '';
      if (text !== '') page.push(text);
      return;
    }
    if (!isElement(node) || node.matches(SKIPPED)) return;
    const attributes = [...node.attributes]
      .filter(({ name }) => !IGNORED.test(name))
      .map(({ name, value }) => `${name}=${value}`)
      .toSorted();
    page.push(`<${node.localName} ${attributes.join(' ')}>`);
    // By name: the elements are of the window of the iframe, not of this one
    if (['input', 'select', 'textarea'].includes(node.localName)) {
      fields.push(String(Reflect.get(node, 'value')), String(Reflect.get(node, 'checked')));
    }
    [...(node.shadowRoot?.childNodes ?? []), ...node.childNodes].forEach((child) => {
      read(child);
    });
    page.push('</>');
  };
  read(body);
  return { page: page.join('\n'), fields: fields.join('\n') };
}
