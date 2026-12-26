/** 部品のソースを読んで、名前から宣言をたどる（members.ts・props.ts が使う） */
// oxlint-disable node/no-sync -- VitePress の Markdown の変換は同期で、読むのは 1 回だけ
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

import {
  parseSync,
  type Comment,
  type ExportNamedDeclaration,
  type Node,
  type Statement,
} from 'oxc-parser';

const PACKAGES = resolve(import.meta.dirname, '../../packages');

/** ほかのファイルの名前。`name` が無ければ、そのファイルの全部（`export * from`） */
type Link = { name?: string; from: string };
export type Source = {
  path: string;
  text: string;
  comments: readonly Comment[];
  /** 名前 → このファイルにある宣言 */
  declared: Map<string, Node>;
  /** このファイルの中での名前 → import した所 */
  imported: Map<string, Link>;
  /** 出している名前 → 宣言か、出し直した所 */
  exported: Map<string, string | Link>;
  /** `export * from` */
  whole: Link[];
};
export type Declared = { node: Node; source: Source };

const isText = (path: string): boolean => /\.tsx?$/u.test(path) && existsSync(path);
const withEnding = (path: string): string | undefined =>
  [path, `${path}.ts`, `${path}.tsx`, join(path, 'index.ts')].find(isText);

type Paths = Record<string, string | Record<string, string>>;

/** package.json の `imports`・`exports` に書いてある先。条件で分かれていれば、React のもの */
function targetOf(dir: string, field: 'imports' | 'exports', key: string): string | undefined {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- このリポジトリの package.json
  const own = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as Partial<
    Record<typeof field, Paths>
  >;
  const target = own[field]?.[key];
  return typeof target === 'object' ? (target['react'] ?? target['default']) : target;
}

/** import の先のファイル。このリポジトリに無いパッケージ（react など）と、TypeScript ではないファイルには無い */
function fileFrom(dir: string, specifier: string): string | undefined {
  if (specifier.startsWith('.')) return withEnding(resolve(dir, specifier));
  const [first = '', name = '', ...rest] = specifier.split('/');
  const own = join(PACKAGES, relative(PACKAGES, dir).split(sep)[0] ?? '');
  const [home, target] = first.startsWith('#')
    ? [own, targetOf(own, 'imports', specifier)]
    : first === '@soroe'
      ? [join(PACKAGES, name), targetOf(join(PACKAGES, name), 'exports', ['.', ...rest].join('/'))]
      : [own, undefined];
  return target === undefined ? undefined : fileFrom(home, target);
}

const fileOf = ({ from }: Link, { path }: Source): string | undefined =>
  fileFrom(dirname(path), from);

const nameIn = (node: Node): string =>
  node.type === 'Identifier' ? node.name : node.type === 'Literal' ? String(node.value) : '';

/** 宣言の文が付ける名前 */
function namesOf(node: Node): string[] {
  if (node.type === 'VariableDeclaration') return node.declarations.map(({ id }) => nameIn(id));
  if (
    node.type === 'FunctionDeclaration' ||
    node.type === 'ClassDeclaration' ||
    node.type === 'TSTypeAliasDeclaration' ||
    node.type === 'TSInterfaceDeclaration' ||
    node.type === 'TSDeclareFunction'
  )
    return node.id === null ? [] : [node.id.name];
  return [];
}

function noteExport(statement: ExportNamedDeclaration, { declared, exported }: Source): void {
  const { declaration, specifiers, source: from } = statement;
  if (declaration !== null)
    namesOf(declaration).forEach((name) => {
      declared.set(name, declaration);
      exported.set(name, name);
    });
  specifiers.forEach(({ local, exported: as }) => {
    const name = nameIn(local);
    exported.set(nameIn(as), from === null ? name : { name, from: from.value });
  });
}

function note(statement: Statement, source: Source): void {
  if (statement.type === 'ImportDeclaration') {
    const from = statement.source.value;
    statement.specifiers.forEach((one) => {
      if (one.type === 'ImportSpecifier')
        source.imported.set(one.local.name, { name: nameIn(one.imported), from });
    });
  } else if (statement.type === 'ExportAllDeclaration')
    source.whole.push({ from: statement.source.value });
  else if (statement.type === 'ExportNamedDeclaration') noteExport(statement, source);
  else
    namesOf(statement).forEach((name) => {
      source.declared.set(name, statement);
    });
}

const known = new Map<string, Source>();

export function read(path: string): Source {
  const before = known.get(path);
  if (before !== undefined) return before;
  const text = readFileSync(path, 'utf8');
  const { program, comments, errors } = parseSync(path, text);
  const [error] = errors;
  if (error !== undefined) throw new Error(`${path}: ${error.message}`);
  const source: Source = {
    path,
    text,
    comments,
    declared: new Map(),
    imported: new Map(),
    exported: new Map(),
    whole: [],
  };
  known.set(path, source);
  program.body.forEach((statement) => {
    note(statement, source);
  });
  return source;
}

/** `source` が `name` という名前で出しているもの */
function findExported(name: string, source: Source): Declared | undefined {
  const at = source.exported.get(name);
  if (typeof at === 'string') return find(at, source);
  if (at !== undefined) return follow(at, source);
  return source.whole
    .values()
    .map((link) => follow({ ...link, name }, source))
    .find((found) => found !== undefined);
}

function follow(link: Link, source: Source): Declared | undefined {
  const file = fileOf(link, source);
  return file === undefined ? undefined : findExported(link.name ?? '', read(file));
}

/** `source` の中で `name` が指す宣言。パッケージのもの（`ReactNode`）と、ふつうの型（`Omit`）には無い */
export function find(name: string, source: Source): Declared | undefined {
  const node = source.declared.get(name);
  if (node !== undefined) return { node, source };
  const link = source.imported.get(name);
  return link === undefined ? undefined : follow(link, source);
}

/** `source` が出しているもの全部。名前順は、書いてある順 */
export function exportsOf(source: Source): Map<string, Declared> {
  const all = new Map<string, Declared>();
  source.exported.forEach((_, name) => {
    const found = findExported(name, source);
    if (found !== undefined) all.set(name, found);
  });
  source.whole.forEach((link) => {
    const file = fileOf(link, source);
    if (file === undefined) return;
    exportsOf(read(file)).forEach((declared, name) => {
      if (!all.has(name)) all.set(name, declared);
    });
  });
  return all;
}

export const textOf = (node: Node, { text }: Source): string => text.slice(node.start, node.end);

/** すぐ前にある説明（`/** … *\/`）の文。タグ（`@default` など）の行からは読まない */
export function commentOf(node: Node, { comments, text }: Source): string {
  const comment = comments.findLast(
    ({ type, value, start, end }) =>
      type === 'Block' &&
      value.startsWith('*') &&
      start < node.start &&
      // 型の宣言の `export` は、宣言の外にある
      /^\s*(?:export\s+)?(?:\/\/.*\s*)*$/u.test(text.slice(end, node.start)),
  );
  return (comment?.value ?? '')
    .slice(1)
    .replaceAll(/^[ \t]*\*[ \t]?/gmu, '')
    .replace(/^\s*@\w[\s\S]*$/mu, '');
}
