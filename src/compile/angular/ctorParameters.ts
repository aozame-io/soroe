/**
 * What a class's constructor asks for, written the way Angular's own tooling writes it for the JIT
 * compiler: `static ctorParameters = () => [{ type: Greeter }, …]`. TypeScript's
 * `emitDecoratorMetadata` would name every type of every decorated member as a value, and a type
 * that is only an interface then stops the bundler ("No matching export"). Angular's CLI turns it
 * off for the same reason.
 */
import { splitMembers, splitTop } from '../../shared/docgen/source';
import { blank, closing } from '../docgen/blank';
import { classMembers } from '../docgen/classSource';

/** An import by the name it has in the file. */
type Imported = { spec: string; name: string };

const IMPORT = /(?<![\w$.])import\s+(?<clause>[\w$*{][^"'();=]*?)\s*\bfrom\s*(?=")/gu;

/** The names a file imports as values, or as what may be one. */
export function importsOf(src: string, code: string): Map<string, Imported> {
  const found = new Map<string, Imported>();
  [...code.matchAll(IMPORT)].forEach((m) => {
    const clause = m.groups?.['clause'] ?? '';
    // `import type { A }`; `import type from './type'` has nothing after the word
    if (/^type\s+[\w$*{]/u.test(clause)) return;
    const open = m.index + m[0].length;
    const spec = src.slice(open + 1, code.indexOf('"', open + 1));
    const [, own, named] = /^(?<own>[^{]*)(?:\{(?<named>[^}]*)\})?/u.exec(clause) ?? [];
    (own ?? '')
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part !== '')
      .forEach((part) => {
        const space = /^\*\s*as\s+(?<name>[\w$]+)$/u.exec(part)?.groups?.['name'];
        found.set(space ?? part, { spec, name: space === undefined ? 'default' : '*' });
      });
    (named ?? '').split(',').forEach((part) => {
      const item = /^\s*(?<name>[\w$]+)(?:\s+as\s+(?<local>[\w$]+))?\s*$/u.exec(part)?.groups;
      const name = item?.['name'];
      if (name !== undefined) found.set(item?.['local'] ?? name, { spec, name });
    });
  });
  return found;
}

type Param = { decorators: { name: string; args: string }[]; type: string | undefined };

/** One parameter as written: `@Optional() private readonly a: Greeter | null = null`. */
function paramOf(src: string, code: string): Param {
  const decorators: Param['decorators'] = [];
  let at = code.search(/\S/u);
  // oxlint-disable-next-line no-restricted-syntax -- a parser: reads decorators as long as there are any
  while (code[at] === '@') {
    const name = /^@[\w$.]+/u.exec(code.slice(at))?.[0] ?? '@';
    at += name.length;
    let args = '';
    if (code[at] === '(') {
      const end = closing(code, at);
      args = src.slice(at + 1, end);
      at = end + 1;
    }
    decorators.push({ name: name.slice(1), args });
    at += Math.max(0, code.slice(at).search(/\S/u));
  }
  const type = /^[\w$\s]+\??\s*:(?<type>[^]*)$/u.exec(code.slice(at))?.groups?.['type'];
  return { decorators, type: type?.replace(/(?<![=!<>])=(?!>)[^]*$/u, '') };
}

/** Types with no class behind them. */
const NOT_CLASSES =
  /^(?:any|unknown|never|void|object|string|number|boolean|bigint|symbol|null|undefined|this|true|false)$/u;

/** The class a parameter's type names (`Greeter<T> | null` → `Greeter`), if it names one. */
function className(type: string | undefined): string | undefined {
  const parts = splitTop(type ?? '', '|').filter((p) => p !== 'null' && p !== 'undefined');
  const [only = ''] = parts.length === 1 ? parts : [];
  const name = /^(?<name>[\w$]+(?:\s*\.\s*[\w$]+)*)\s*(?:<[^]*>)?$/u.exec(only)?.groups?.['name'];
  return name === undefined || NOT_CLASSES.test(name) ? undefined : name.replaceAll(/\s/gu, '');
}

/** Writes the `ctorParameters` of a file's classes, and the imports they need. */
export type CtorWriter = {
  /** What goes to the start of the class body between `from` and `to`, or an empty text. */
  write: (from: number, to: number) => string;
  /** Imports of the modules the types come from. */
  imports: () => string[];
};

export function ctorWriter(src: string, code: string): CtorWriter {
  let imported: Map<string, Imported> | undefined;
  const modules = new Map<string, string>();
  /**
   * The class as an expression. An imported one is read from the module as a whole: that is
   * `undefined` for a name that is only a type, where a named import of it is an error.
   */
  const valueOf = (name: string): string => {
    imported ??= importsOf(src, code);
    const [root = '', ...rest] = name.split('.');
    const from = imported.get(root);
    if (from === undefined) {
      const guard = rest.length > 0 ? `typeof ${root} === 'undefined' || ` : '';
      return `${guard}typeof ${name} === 'undefined' ? undefined : ${name}`;
    }
    if (from.name === '*') return name;
    const space = modules.get(from.spec) ?? `ɵsoroeTypes${String(modules.size)}`;
    modules.set(from.spec, space);
    return [space, from.name, ...rest].join('.');
  };
  const paramText = ({ decorators, type }: Param): string => {
    // the decorator names what is injected; the type beside it is often an interface
    const named = decorators.some((d) => /(?:^|\.)(?:Inject|Attribute)$/u.test(d.name));
    const cls = named ? undefined : className(type);
    const list = decorators.map((d) => `{ type: ${d.name}, args: [${d.args}] }`);
    return `{ type: ${cls === undefined ? 'undefined' : valueOf(cls)}, decorators: [${list.join(', ')}] }`;
  };
  return {
    write: (from, to) => {
      const members = classMembers(src, code, from, to);
      if (members.some((m) => m.name === 'ctorParameters')) return '';
      // overloads have no body
      const params = members.find((m) => m.name === 'constructor' && m.body !== undefined)?.params;
      if (params === undefined) return '';
      const text = blank(params).code.replaceAll('\n', ' ');
      const all = splitMembers(text).map(({ part, at }) =>
        paramText(paramOf(params.slice(at, at + part.length), part)),
      );
      return all.length === 0 ? '' : `static ctorParameters = () => [${all.join(', ')}]; `;
    },
    imports: () =>
      [...modules].map(([spec, space]) => `import * as ${space} from ${JSON.stringify(spec)};`),
  };
}
