/**
 * Reads the XML of Office files. Its own small reader and not the browser's `DOMParser`, for three
 * reasons: a sheet can be tens of megabytes, which must not become a tree of nodes first; reading can
 * pause, so the page stays alive; and there are no entities a file could define, so none that grow
 * without end. A file with a DOCTYPE is refused, as Office never writes one.
 *
 * Names come without their prefix: `w:p` is `p`, and `r:id` is `id`.
 */
import { invalid, OfficeError } from './errors';

export type Attrs = Readonly<Record<string, string | undefined>>;

export type XmlHandlers = {
  open: (name: string, attrs: Attrs) => void;
  close: (name: string) => void;
  text?: (text: string) => void;
};

/** Deeper than any real document nests its tables. Past it, reading the tree would run out of stack. */
const DEEPEST = 400;
/** A tree takes many times the memory of its text. The text of the Bible is 5 million letters. */
const LARGEST_TREE = 60_000_000;

const NAMED: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

function entity(whole: string, name: string): string {
  if (!name.startsWith('#')) return NAMED[name] ?? whole;
  const code = /^#x/iu.test(name)
    ? Number.parseInt(name.slice(2), 16)
    : Number.parseInt(name.slice(1), 10);
  return code > 0 && code <= 0x10_ff_ff ? String.fromCodePoint(code) : '';
}

const unescape = (text: string): string =>
  text.includes('&') ? text.replaceAll(/&(#?\w{1,32});/gu, entity) : text;

const local = (name: string): string => name.slice(name.indexOf(':') + 1);

const ATTRIBUTE = /\s*([^\s=/>"']+)\s*=\s*(?:"([^"]*)"|'([^']*)')/uy;
const TAG_END = /\s*(\/?)>/uy;
const TAG_NAME = /[^\s/>]+/uy;

export type Scanner = {
  /** Reads on until the end (`true`), or until `enough` says so (`false`): then call it again. */
  run: (enough?: () => boolean) => boolean;
};

/** Goes through an XML text from its start to its end, and tells what it meets. */
export function scanner(xml: string, on: XmlHandlers): Scanner {
  let at = 0;
  const path: string[] = [];

  const take = (pattern: RegExp): RegExpExecArray | null => {
    pattern.lastIndex = at;
    const found = pattern.exec(xml);
    if (found !== null) at = pattern.lastIndex;
    return found;
  };
  const past = (end: string, from: number): number => {
    const found = xml.indexOf(end, from);
    if (found === -1) throw invalid('the XML is cut off');
    return found + end.length;
  };
  const closed = (name: string): void => {
    if (path.pop() !== name) throw invalid(`</${name}> closes nothing`);
    on.close(local(name));
  };
  const opened = (): void => {
    const name = take(TAG_NAME)?.[0];
    if (name === undefined) throw invalid('a tag without a name');
    const attrs: Record<string, string> = {};
    for (let found = take(ATTRIBUTE); found !== null; found = take(ATTRIBUTE)) {
      const [, key = '', double, single = ''] = found;
      // `xmlns:r` would hide an attribute named `r`
      if (!key.startsWith('xmlns')) attrs[local(key)] = unescape(double ?? single);
    }
    const end = take(TAG_END);
    if (end === null) throw invalid(`<${name}> does not end`);
    path.push(name);
    if (path.length > DEEPEST) throw invalid('the XML is nested too deep');
    on.open(local(name), attrs);
    if (end[1] === '/') closed(name);
  };
  /** What begins with `<!` or `<?`. */
  const special = (): void => {
    if (xml.startsWith('<!--', at)) at = past('-->', at + 4);
    else if (xml.startsWith('<![CDATA[', at)) {
      const from = at + 9;
      at = past(']]>', from);
      on.text?.(xml.slice(from, at - 3));
    } else if (xml.startsWith('<?', at)) at = past('?>', at + 2);
    else throw invalid('a DOCTYPE, which Office does not write');
  };

  const step = (): void => {
    const tag = xml.indexOf('<', at);
    if (tag !== at) {
      const text = xml.slice(at, tag === -1 ? xml.length : tag);
      if (path.length > 0) on.text?.(unescape(text));
      at += text.length;
      if (tag === -1) return;
    }
    const next = xml[at + 1];
    if (next === '!' || next === '?') special();
    else if (next === '/') {
      const from = at + 2;
      at = past('>', from);
      closed(xml.slice(from, at - 1).trimEnd());
    } else {
      at += 1;
      opened();
    }
  };

  return {
    run(enough) {
      for (let steps = 1; at < xml.length; steps += 1) {
        step();
        if (steps % 2000 === 0 && enough?.() === true) return false;
      }
      if (path.length > 0) throw invalid('the XML is cut off');
      return true;
    },
  };
}

const pause = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve);
  });

/** Reads a large part to its end, a piece at a time, so that the page stays alive meanwhile. */
export async function scanCalmly(
  xml: string,
  on: XmlHandlers,
  signal: AbortSignal | undefined,
): Promise<void> {
  const reader = scanner(xml, on);
  for (;;) {
    const until = performance.now() + 12;
    if (reader.run(() => performance.now() > until)) return;
    // oxlint-disable-next-line no-await-in-loop -- lets the page draw between two pieces
    await pause();
    signal?.throwIfAborted();
  }
}

export type XmlNode = { name: string; attrs: Attrs; children: (XmlNode | string)[] };

/** A small part as a tree. */
export function parseXml(xml: string): XmlNode {
  if (xml.length > LARGEST_TREE) throw new OfficeError('large', `a part of ${xml.length} letters`);
  const root: XmlNode = { name: '', attrs: {}, children: [] };
  const path = [root];
  scanner(xml, {
    open(name, attrs) {
      const node: XmlNode = { name, attrs, children: [] };
      path.at(-1)?.children.push(node);
      path.push(node);
    },
    close() {
      path.pop();
    },
    text(text) {
      path.at(-1)?.children.push(text);
    },
  }).run();
  const [first] = elements(root);
  if (first === undefined) throw invalid('an empty part');
  return first;
}

export const elements = (node: XmlNode | undefined, name?: string): XmlNode[] =>
  (node?.children ?? []).filter(
    (child): child is XmlNode =>
      typeof child !== 'string' && (name === undefined || child.name === name),
  );

/** The first element of this name inside, and inside that the next name. */
export function inside(node: XmlNode | undefined, ...names: string[]): XmlNode | undefined {
  let found = node;
  for (const name of names)
    found = found?.children.find(
      (child): child is XmlNode => typeof child !== 'string' && child.name === name,
    );
  return found;
}

/** All elements of this name, however deep. */
export function* deep(node: XmlNode, name: string): Generator<XmlNode> {
  for (const child of elements(node)) {
    if (child.name === name) yield child;
    yield* deep(child, name);
  }
}

export const textOf = (node: XmlNode): string =>
  node.children.map((child) => (typeof child === 'string' ? child : textOf(child))).join('');

/** `<b/>` and `<b val="1"/>` say yes, `<b val="0"/>` says no, and nothing says nothing. */
export function flag(node: XmlNode | undefined, name: string): boolean | undefined {
  const found = inside(node, name);
  if (found === undefined) return undefined;
  return !['0', 'false', 'off', 'none'].includes(found.attrs['val'] ?? '1');
}

/** A number of an attribute, or nothing where there is none or it is no number. */
export function numberOf(text: string | undefined): number | undefined {
  if (text === undefined || text.trim() === '') return undefined;
  const number = Number(text);
  return Number.isFinite(number) ? number : undefined;
}
