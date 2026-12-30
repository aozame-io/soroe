/** Docgen of a component without runes: its `export let` props, events and slots. */
import { describeType, matching, skipTrivia, squash } from '../../shared/docgen/source';
import { escapeRe } from './declarations';
import { jsDoc } from './jsDoc';
import {
  braced,
  defaultText,
  fromType,
  inferred,
  resolved,
  type Source,
  type SvelteMember,
  type SvelteProp,
} from './svelteSource';
import { propsWithTags, type DocgenType } from './types';

/** Index where the expression or type starting at `i` ends: a top-level `;`, `stop` or line end. */
function endOf(src: string, i: number, stop: string): number {
  let j = i;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over brackets, strings and comments
  while (j < src.length) {
    const skipped = skipTrivia(src, j);
    if (skipped !== j) {
      j = skipped;
      continue;
    }
    const c = src[j] ?? '';
    if (c === '(' || c === '[' || c === '{' || (stop === '=' && c === '<')) {
      j = matching(src, j) + 1;
      continue;
    }
    if (c === ';' || (c === stop && src[j + 1] !== '>')) return j;
    if (c === '\n' && src.slice(i, j).trim() !== '') {
      const goesOn =
        /(?:[=|&?:+,(<]|=>)\s*$/u.test(src.slice(i, j)) ||
        /^\s*(?:[|&?:.+]|=>)/u.test(src.slice(j));
      if (!goesOn) return j;
    }
    j += 1;
  }
  return j;
}

const EXPORT =
  /(?:^|[\n;}])\s*(?<all>export\s+(?:(?<kind>let|const|var)\s+(?<name>[\w$]+)|(?:async\s+)?function\s+(?<fn>[\w$]+)\s*))/gu;

/** The `export let` props of a component without runes (and what else it exports). */
export function legacyProps(source: Source, path: string): SvelteProp[] {
  const { instance, script } = source;
  const out = new Map<string, SvelteProp>();
  const own = /\b(?:interface|type)\s+\$\$Props\b/u.test(script)
    ? propsWithTags('$$Props', script, path)
    : undefined;
  if (own !== undefined)
    fromType(own, script, path).forEach((p, k) => {
      out.set(k, p);
    });
  const renamed = new Map(
    [...instance.matchAll(/\bexport\s*\{(?<list>[^}]*)\}/gu)].flatMap((m) =>
      (m.groups?.['list'] ?? '').split(',').flatMap((item): [string, string][] => {
        const [local = '', name = local] = item.split(/\s+as\s+/u).map((x) => x.trim());
        return local === '' ? [] : [[local, name]];
      }),
    ),
  );
  const add = (name: string, at: number, end: number, fixed: boolean): void => {
    let next = end;
    const doc = jsDoc(instance, at);
    let type: DocgenType | undefined;
    const js = braced(doc.tags['type']?.[0] ?? '')?.type;
    const annotated = /^\s*:/u.exec(instance.slice(next));
    if (annotated !== null) {
      const start = next + annotated[0].length;
      next = endOf(instance, start, '=');
      type = describeType(instance.slice(start, next));
    } else if (js !== undefined) type = describeType(js);
    const eq = /^\s*=(?!=)/u.exec(instance.slice(next));
    const start = next + (eq?.[0].length ?? 0);
    const value = eq === null ? undefined : instance.slice(start, endOf(instance, start, ';'));
    type ??=
      fixed && value !== undefined && /^\s*(?:\d[\w.]*|(?<q>['"])[^'"]*\k<q>)\s*$/u.test(value)
        ? describeType(value)
        : inferred(value);
    const known = out.get(name);
    out.set(name, {
      name,
      description: known?.description ?? doc.description,
      tags: known?.tags ?? doc.tags,
      optional: known?.optional === true || value !== undefined,
      type:
        known?.type ??
        (type === undefined ? undefined : resolved(type, { path, src: script, depth: 0 })),
      defaultValue: value === undefined ? doc.tags['default']?.[0] : defaultText(value, script),
    });
  };
  [...instance.matchAll(EXPORT)].forEach((m) => {
    const at = m.index + m[0].length - (m.groups?.['all'] ?? '').length;
    const end = m.index + m[0].length;
    const { name, fn, kind } = m.groups ?? {};
    if (name !== undefined) add(name, at, end, kind === 'const');
    else if (fn !== undefined) {
      const open = instance.indexOf('(', end);
      const close = matching(instance, open);
      const result = /^\s*:(?<r>[^{]+)/u.exec(instance.slice(close + 1))?.groups?.['r'];
      const doc = jsDoc(instance, at);
      out.set(fn, {
        name: fn,
        description: doc.description,
        tags: doc.tags,
        optional: true,
        type: describeType(`${squash(instance.slice(open, close + 1))} => ${result ?? 'void'}`),
      });
    }
  });
  renamed.forEach((name, local) => {
    const decl = new RegExp(
      String.raw`(?:^|[\n;}])\s*(?<all>let\s+${escapeRe(local)})\b`,
      'u',
    ).exec(instance);
    if (decl === null) return;
    const end = decl.index + decl[0].length;
    add(name, end - (decl.groups?.['all'] ?? '').length, end, false);
  });
  return [...out.values()];
}

const DOM_EVENTS: [RegExp, string][] = [
  [/^(?:click|auxclick|contextmenu|(?:got|lost)?pointer\w*)$/u, 'PointerEvent'],
  [/^(?:dblclick|mouse\w+)$/u, 'MouseEvent'],
  [/^key\w+$/u, 'KeyboardEvent'],
  [/^(?:focus|blur|focusin|focusout)$/u, 'FocusEvent'],
  [/^drag\w*$|^drop$/u, 'DragEvent'],
  [/^touch\w+$/u, 'TouchEvent'],
  [/^(?:beforeinput|input)$/u, 'InputEvent'],
  [/^submit$/u, 'SubmitEvent'],
  [/^wheel$/u, 'WheelEvent'],
];

/** The elements of the markup with their attributes' text. */
function elements(markup: string): { tag: string; attrs: string }[] {
  const out: { tag: string; attrs: string }[] = [];
  [...markup.matchAll(/<(?<tag>[A-Za-z][\w.:-]*)/gu)].forEach((m) => {
    const start = m.index + m[0].length;
    let i = start;
    // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over `{…}` and strings
    while (i < markup.length && markup[i] !== '>') {
      const c = markup[i];
      if (c === '{') i = matching(markup, i);
      else if (c === '"' || c === "'") i = skipTrivia(markup, i) - 1;
      i += 1;
    }
    out.push({ tag: m.groups?.['tag'] ?? '', attrs: markup.slice(start, i) });
  });
  return out;
}

/** The events a component without runes forwards (`on:click`) or dispatches. */
export function legacyEvents(source: Source, path: string): SvelteMember[] {
  const out = new Map<string, SvelteMember>();
  elements(source.markup).forEach(({ tag, attrs }) => {
    [...attrs.matchAll(/(?:^|\s)on:(?<name>[\w-]+)(?:\|\w+)*(?=[\s/]|$)/gu)].forEach((m) => {
      const name = m.groups?.['name'] ?? '';
      const type = /^[a-z][^.]*$/u.test(tag)
        ? (DOM_EVENTS.find(([re]) => re.test(name))?.[1] ?? 'Event')
        : 'CustomEvent<any>';
      if (!out.has(name)) out.set(name, { name, description: '', type });
    });
  });
  const create =
    /(?:const|let)\s+(?<fn>[\w$]+)\s*(?::[^=]+)?=\s*createEventDispatcher\s*(?<typed><)?/u.exec(
      source.instance,
    );
  const fn = create?.groups?.['fn'];
  if (create === null || fn === undefined) return [...out.values()];
  const open = create.index + create[0].length - 1;
  const typed =
    create.groups?.['typed'] === undefined
      ? undefined
      : propsWithTags(
          source.instance.slice(open + 1, matching(source.instance, open)),
          source.script,
          path,
        );
  typed?.forEach((p, name) => {
    out.set(name, {
      name,
      description: p.description,
      type: `CustomEvent<${p.type.raw ?? p.type.name}>`,
    });
  });
  if (typed === undefined) {
    const calls = new RegExp(
      String.raw`(?<![\w$.])${escapeRe(fn)}\(\s*(?<q>['"])(?<name>[^'"]+)\k<q>`,
      'gu',
    );
    [...`${source.instance}\n${source.markup}`.matchAll(calls)].forEach((m) => {
      const name = m.groups?.['name'] ?? '';
      if (!out.has(name)) out.set(name, { name, description: '', type: 'CustomEvent<any>' });
    });
  }
  return [...out.values()];
}

/** The `<slot>`s of a component without runes, with the props each passes. */
export function legacySlots(source: Source, props: SvelteProp[]): SvelteMember[] {
  const out = new Map<string, SvelteMember>();
  elements(source.markup).forEach(({ tag, attrs }) => {
    if (tag !== 'slot') return;
    const name = /(?:^|\s)name\s*=\s*["']?(?<n>[\w-]+)/u.exec(attrs)?.groups?.['n'] ?? 'default';
    const passed = [
      ...attrs.matchAll(
        /(?:^|\s)(?:(?<key>[\w$-]+)\s*=\s*(?:\{(?<value>[^}]*)\}|["'])|\{(?<short>[\w$]+)\})/gu,
      ),
    ].flatMap((m): [string, string][] => {
      const { key, value, short } = m.groups ?? {};
      const id = key ?? short ?? '';
      if (id === 'name' || id === 'slot') return [];
      if (key !== undefined && value === undefined) return [[id, 'string']];
      const from = props.find((p) => p.name === (value ?? short)?.trim())?.type;
      return [[id, from === undefined ? 'any' : (from.raw ?? from.name)]];
    });
    if (out.has(name)) return;
    out.set(name, {
      name,
      description: passed.map(([k]) => `\`${k}\``).join(' '),
      type: passed.length === 0 ? '{}' : `{ ${passed.map(([k, t]) => `${k}: ${t};`).join(' ')} }`,
    });
  });
  return [...out.values()];
}
