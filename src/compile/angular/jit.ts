/**
 * What Angular's own tooling does to a component's source before the JIT compiler can use it:
 *
 * - `size = input('s')`, `output()`, `model()`, `viewChild()` and the like get the decorator that
 *   says so (`@Input({ isSignal: true, … })`). At run time nothing else tells Angular that a field
 *   is an input; the same thing `@angular/compiler-cli`'s JIT transform adds for tests.
 * - `templateUrl` / `styleUrl` / `styleUrls` become `template` / `styles` holding imports, which
 *   the bundler plugin resolves to the files' text;
 * - the constructor's types are listed for dependency injection (ctorParameters.ts).
 *
 * Works on the text, with no TypeScript program: the file is compiled by Bun afterwards.
 */
import { blank, closing } from '../docgen/blank';
import { classMembers, type Raw } from '../docgen/classSource';
import { splitAtCommas } from '../docgen/types';
import { ctorWriter } from './ctorParameters';

/** The module name a resource import gets; the plugin resolves it (plugins/angular.ts). */
export const RESOURCE = 'soroe-angular-resource:';

type Edit = { at: number; end: number; text: string };
type Call = { fn: string; args: string[]; typeArgs: string };

const SIGNAL_CALL =
  /^(?<fn>input|model|output|outputFromObservable|viewChild|viewChildren|contentChild|contentChildren)(?<req>\.required)?\s*(?=[<(])/u;

const QUERIES: Readonly<Record<string, string>> = {
  viewChild: 'ViewChild',
  viewChildren: 'ViewChildren',
  contentChild: 'ContentChild',
  contentChildren: 'ContentChildren',
};

const OWN_DECORATORS = new Set(['Input', 'Output', ...Object.values(QUERIES)]);

/** Index of the `>` closing the `<` at `open` in blanked code (`=>` is not one). */
function angleEnd(code: string, open: number): number {
  let depth = 0;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over brackets
  for (let i = open; i < code.length; i += 1) {
    const c = code[i];
    if (c === '(' || c === '{' || c === '[') i = closing(code, i);
    else if (c === '<') depth += 1;
    else if (c === '>' && code[i - 1] !== '=') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return code.length;
}

/** `input<T>('a', { alias: 'b' })` → its function and its arguments as written. */
export function signalCall(value: string | undefined): (Call & { required: boolean }) | undefined {
  const text = value?.trim() ?? '';
  const head = SIGNAL_CALL.exec(text);
  if (head?.groups === undefined) return undefined;
  const { code } = blank(text);
  let open = head[0].length;
  let typeArgs = '';
  if (code[open] === '<') {
    const end = angleEnd(code, open);
    typeArgs = text.slice(open + 1, end).trim();
    open = end + 1;
    // oxlint-disable-next-line no-restricted-syntax -- moves on to the next sign that is not a space
    while (/\s/u.test(code[open] ?? '')) open += 1;
  }
  if (code[open] !== '(') return undefined;
  const end = closing(code, open);
  // nothing may follow the call: `input(1).something` is not an input
  if (code.slice(end + 1).trim() !== '') return undefined;
  return {
    fn: head.groups['fn'] ?? '',
    required: head.groups['req'] !== undefined,
    args: splitAtCommas(text.slice(open + 1, end)),
    typeArgs,
  };
}

/** `alias` of an options object as written (`{ alias: 'b' }`), if it is a plain string. */
export function aliasOf(options: string | undefined): string | undefined {
  if (options === undefined || !options.trim().startsWith('{')) return undefined;
  return /(?:^|[{,\s])alias\s*:\s*(?<q>['"`])(?<name>[^'"`$\\]*)\k<q>/u.exec(options)?.groups?.[
    'name'
  ];
}

/** The name a signal input, output or model is bound by in a template. */
export function bindingName(member: Raw, call: Call & { required: boolean }): string {
  const options =
    call.fn === 'output'
      ? call.args[0]
      : call.fn === 'outputFromObservable' || !call.required
        ? call.args[1]
        : call.args[0];
  return aliasOf(options) ?? member.name;
}

/** The decorators Angular's JIT transform writes for a member, as source text. */
function decoratorsFor(member: Raw, used: Set<string>): string {
  if (member.params !== undefined || member.modifiers.has('static')) return '';
  if (member.decorators.some((d) => OWN_DECORATORS.has(d.name.replace(/^.*\./u, '')))) return '';
  const call = signalCall(member.value);
  if (call === undefined) return '';
  const mark = (name: string): string => {
    used.add(name);
    return `@ɵsoroe${name}`;
  };
  const query = QUERIES[call.fn];
  if (query !== undefined) {
    const [predicate, options] = call.args;
    if (predicate === undefined) return '';
    const rest = options === undefined ? '' : `...(${options}), `;
    return `${mark(query)}(${predicate}, { ${rest}isSignal: true }) `;
  }
  const alias = JSON.stringify(bindingName(member, call));
  if (call.fn === 'output' || call.fn === 'outputFromObservable')
    return `${mark('Output')}(${alias}) `;
  const input = `${mark('Input')}({ isSignal: true, alias: ${alias}, required: ${String(call.required)} }) `;
  if (call.fn === 'input') return input;
  return `${input}${mark('Output')}(${JSON.stringify(`${bindingName(member, call)}Change`)}) `;
}

export type AngularClass = {
  name: string;
  /** `Component`, `Directive`, `Pipe`, `Injectable` or `NgModule`. */
  kind: string;
  /** Where the decorator's argument list starts and ends (inside the parentheses). */
  meta: [number, number];
  /** Where the class body starts and ends (inside the braces). */
  body: [number, number];
  /** Start of the statement: its doc comment ends before it. */
  at: number;
  heritage: string;
};

const CLASS_DECORATOR = /@(?<kind>Component|Directive|Pipe|Injectable|NgModule)\s*\(/gu;

/** The Angular classes of a file: each decorator with the class it sits on. */
export function angularClasses(src: string, code = blank(src).code): AngularClass[] {
  const out: AngularClass[] = [];
  [...code.matchAll(CLASS_DECORATOR)].forEach((m) => {
    const open = m.index + m[0].length - 1;
    const close = closing(code, open);
    // other decorators and modifiers may stand between this one and `class`
    const head =
      /^(?:\s|@[\w$.]+(?:\s*\([^]*?\))?|export\b|default\b|abstract\b)*class\s+(?<name>[\w$]+)/u.exec(
        code.slice(close + 1),
      );
    if (head === null) return;
    let brace = close + 1 + head[0].length;
    // the class's own type parameters (`class A<T extends object>`) are not what it extends
    if (code[brace] === '<') brace = angleEnd(code, brace) + 1;
    const start = brace;
    // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over brackets
    while (brace < code.length && code[brace] !== '{') {
      if (code[brace] === '(') brace = closing(code, brace);
      else if (code[brace] === '<') brace = angleEnd(code, brace);
      brace += 1;
    }
    if (brace >= code.length) return;
    const heritage = /\bextends\b(?<h>[\s\S]*?)(?:\bimplements\b[\s\S]*)?$/u.exec(
      code.slice(start, brace),
    );
    const before = code.slice(0, m.index).trimEnd();
    const exported = /\bexport(?:\s+default)?$/u.exec(before);
    out.push({
      name: head.groups?.['name'] ?? '',
      kind: m.groups?.['kind'] ?? '',
      meta: [open + 1, close],
      body: [brace + 1, closing(code, brace)],
      at: exported?.index ?? m.index,
      heritage: heritage?.groups?.['h'] ?? '',
    });
  });
  return out;
}

/** The string literal at `at` (`'./a.html'`), and where it ends. */
function literalAt(src: string, at: number): { text: string; end: number } | undefined {
  const m = /^(?<q>['"`])(?<text>[^'"`$\\\n]*)\k<q>/u.exec(src.slice(at, at + 1000));
  return m?.groups === undefined
    ? undefined
    : { text: m.groups['text'] ?? '', end: at + m[0].length };
}

/** `templateUrl` / `styleUrl` / `styleUrls` of a decorator's metadata, as imports of the files. */
function resourceEdits(
  src: string,
  code: string,
  [from, to]: [number, number],
  resources: string[],
): Edit[] {
  const edits: Edit[] = [];
  const name = (file: string, kind: string): string => {
    resources.push(`${kind}:${file}`);
    return `ɵsoroeResource${String(resources.length - 1)}`;
  };
  const key = /(?<![\w$.])(?<key>templateUrl|styleUrls?)\s*:\s*/gu;
  [...code.slice(from, to).matchAll(key)].forEach((m) => {
    const at = from + m.index;
    const value = at + m[0].length;
    const kind = m.groups?.['key'] ?? '';
    if (code[value] === '[') {
      const end = closing(code, value);
      const files: string[] = [];
      // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps to the end of each literal it reads
      for (let i = value + 1; i < end; i += 1) {
        const one = literalAt(src, i);
        if (one === undefined) continue;
        files.push(one.text);
        i = one.end;
      }
      edits.push({
        at,
        end: end + 1,
        text: `styles: [${files.map((f) => name(f, 'style')).join(', ')}]`,
      });
      return;
    }
    const one = literalAt(src, value);
    if (one === undefined) return;
    edits.push({
      at,
      end: one.end,
      text:
        kind === 'templateUrl'
          ? `template: ${name(one.text, 'template')}`
          : `styles: [${name(one.text, 'style')}]`,
    });
  });
  return edits;
}

export type JitSource = {
  code: string;
  classes: AngularClass[];
  /** `template:./a.html`, `style:./a.scss`: the files the code now imports. */
  resources: string[];
};

/**
 * `src` ready for Angular's JIT compiler. The added imports go last, on one line, so that the
 * line numbers of the file stay as they are.
 */
export function jitSource(
  src: string,
  specifier: (resource: string) => string = (resource) => RESOURCE + resource,
): JitSource {
  const { code } = blank(src);
  const classes = angularClasses(src, code);
  const edits: Edit[] = [];
  const used = new Set<string>();
  const resources: string[] = [];
  const ctors = ctorWriter(src, code);
  classes.forEach((cls) => {
    const [from, to] = cls.body;
    const ctor = ctors.write(from, to);
    if (ctor !== '') edits.push({ at: from, end: from, text: ` ${ctor}` });
    if (cls.kind === 'Component') edits.push(...resourceEdits(src, code, cls.meta, resources));
    if (cls.kind !== 'Component' && cls.kind !== 'Directive') return;
    classMembers(src, code, from, to).forEach((member) => {
      const text = decoratorsFor(member, used);
      if (text !== '') edits.push({ at: member.at, end: member.at, text });
    });
  });
  if (edits.length === 0) return { code: src, classes, resources };
  const out = edits
    .toSorted((a, b) => b.at - a.at)
    .reduce((text, edit) => text.slice(0, edit.at) + edit.text + text.slice(edit.end), src);
  const names = [...used].map((n) => `${n} as ɵsoroe${n}`).join(', ');
  const imports = [
    names === '' ? '' : `import { ${names} } from '@angular/core';`,
    ...ctors.imports(),
    ...resources.map(
      (r, i) => `import ɵsoroeResource${String(i)} from ${JSON.stringify(specifier(r))};`,
    ),
  ].join(' ');
  return { code: `${out}\n${imports}\n`, classes, resources };
}
