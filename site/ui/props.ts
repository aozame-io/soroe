/**
 * Soroe UI のガイド（docs/ui/）に出す props の表。部品のソース（下の PACKAGES）の型・既定値・コメントから作るので、
 * ページには `<!-- props: Button IconButton -->` とだけ書く。GitHub ではただのコメントなので見えない。
 * 説明の訳は packages/ui-catalog/texts/ の propsJa.ts・propsZh.ts にあり、無いものは英語のまま出る。
 *
 * 型は、ソースに書いてあるとおりにたどる（sources.ts・members.ts）。
 */
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

import type { Node } from 'oxc-parser';

import {
  aliased,
  argumentsOf,
  declaredOf,
  membersOf,
  nameOf,
  type Member,
  type Written,
} from './members';
import { commentOf, exportsOf, read, textOf, type Declared } from './sources';

/** 部品のあるパッケージ。それぞれの types.ts が、出しているものの入口（別の入口があるものは ENTRIES に足す） */
const PACKAGES = [
  'ui',
  'charts',
  'maps',
  'markdown',
  'pdf',
  'model',
  'code',
  'office',
  'street-map',
  'diagram',
].map((name) => resolve(import.meta.dirname, '../../packages', name));

/** types.ts のほかに、パッケージが出している入口（@soroe/markdown/<fw>/rich） */
const ENTRIES = ['types.ts', 'typesRich.ts'];

export type Prop = {
  name: string;
  type: string;
  required: boolean;
  fallback: string | undefined;
  description: string;
};
export type Described = {
  name: string;
  props: Prop[];
  /** `button`: それに加えて、HTML のこの要素の属性を全部受ける */
  element: string | undefined;
};

const oneLine = (text: string): string => text.replaceAll(/\s+/gu, ' ').trim();

const typeOf = ({ node }: Member): Node | undefined =>
  node.type === 'TSPropertySignature' ? node.typeAnnotation?.typeAnnotation : undefined;

/** コメントの改行は、ソースの幅で折っただけのもの。props に無ければ、その型（`ButtonTone` など）のもの */
function describe(member: Member): string {
  const { also = [] } = member;
  const comments = [member, ...also].map(({ node, source }) => oneLine(commentOf(node, source)));
  const own = [...new Set(comments)].join(' ').trim();
  const type = typeOf(member);
  if (own !== '' || type === undefined) return own;
  const declared = declaredOf({ node: type, source: member.source });
  return declared === undefined ? '' : oneLine(commentOf(declared.node, declared.source));
}

const isChoice = (node: Node): boolean =>
  node.type === 'TSUnionType' && node.types.every((part) => part.type === 'TSLiteralType');

/** ソースに書いてある型。候補の名前（`ButtonTone`）と、出していない型の名前（`IconRef`）は、読む人が引けないので開く */
function typeText(member: Member, isExported: (name: string) => boolean): string {
  const node = typeOf(member);
  if (node === undefined) return oneLine(textOf(member.node, member.source));
  const written = { node, source: member.source };
  const alias = aliased(written);
  const isOpened =
    alias !== undefined && (isChoice(alias.node) || !isExported(textOf(node, member.source)));
  const shown = isOpened ? alias : written;
  const text = oneLine(
    textOf(shown.node, shown.source).replaceAll(/\/\*\*[\s\S]*?\*\//gu, ''),
  ).replace(/^\| /u, '');
  // 省ける props では、undefined を渡せるのは言うまでもない
  return member.optional ? text.replace(/ \| undefined$/u, '') : text;
}

/** 型の書き方をたどって、最初の `ComponentProps<'button'>` の要素を探す */
function elementOf(written: Written, seen = new Set<Node>()): string | undefined {
  const { node, source } = written;
  if (seen.has(node)) return undefined;
  seen.add(node);
  const first = (nodes: readonly Node[]): string | undefined =>
    nodes
      .values()
      .map((part) => elementOf({ ...written, node: part }, seen))
      .find((element) => element !== undefined);
  if (node.type === 'TSIntersectionType' || node.type === 'TSUnionType') return first(node.types);
  if (node.type === 'TSParenthesizedType') return first([node.typeAnnotation]);
  if (node.type !== 'TSTypeReference') return undefined;
  const [argument] = argumentsOf(node);
  if (nameOf(node) === 'ComponentProps' && argument !== undefined)
    return textOf(argument, source).replaceAll(/['"]/gu, '');
  const alias = aliased(written);
  return (alias === undefined ? undefined : elementOf(alias, seen)) ?? first(argumentsOf(node));
}

/** 最初の引数。`options = {}` なら `options` */
const firstOf = ([first]: readonly Node[]): Node | undefined =>
  first?.type === 'AssignmentPattern' ? first.left : first;

/** 表に出す既定値。空の文字列や関数は、省いたときの動きを説明の文で言う */
const LITERAL = /^(?:true|false|-?[\d.]+|'.+')$/u;

/** `{ tone = 'neutral' }` の既定値。関数の頭か、最初の `const { … } = props` に書いてある */
function fallbacks({ node, source }: Declared): Map<string, string> {
  const found = new Map<string, string>();
  if (node.type !== 'FunctionDeclaration') return found;
  const note = (pattern: Node | undefined): void => {
    if (pattern?.type !== 'ObjectPattern') return;
    pattern.properties.forEach((property) => {
      if (property.type !== 'Property' || property.value.type !== 'AssignmentPattern') return;
      const text = textOf(property.value.right, source);
      if (LITERAL.test(text)) found.set(textOf(property.key, source), text);
    });
  };
  note(firstOf(node.params));
  node.body?.body.forEach((statement) => {
    if (statement.type !== 'VariableDeclaration') return;
    statement.declarations.forEach(({ id, init }) => {
      if (init !== null && ['props', 'rest'].includes(textOf(init, source))) note(id);
    });
  });
  return found;
}

/** 部品（関数）の最初の引数の型か、型そのもの */
function writtenOf({ node, source }: Declared): Written | undefined {
  if (node.type === 'TSTypeAliasDeclaration') return { node: node.typeAnnotation, source };
  if (node.type !== 'FunctionDeclaration' && node.type !== 'TSDeclareFunction') return undefined;
  const first = firstOf(node.params);
  const type = first !== undefined && 'typeAnnotation' in first ? first.typeAnnotation : undefined;
  return type?.type === 'TSTypeAnnotation' ? { node: type.typeAnnotation, source } : undefined;
}

/** 表の行。要るものが先 */
function rowsOf(declared: Declared, isExported: (name: string) => boolean): Prop[] {
  const written = writtenOf(declared);
  if (written === undefined) return [];
  const defaults = fallbacks(declared);
  return [...membersOf(written)]
    .map(([name, member]) => ({
      name,
      type: typeText(member, isExported),
      required: !member.optional,
      fallback: defaults.get(name),
      description: describe(member),
    }))
    .toSorted((a, b) => Number(b.required) - Number(a.required));
}

/** 出している部品と型を、名前で引けるようにする。React の型で読む */
export function describeUi(): Map<string, Described> {
  const entries = PACKAGES.flatMap((dir) => ENTRIES.map((file) => join(dir, file))).filter((file) =>
    // oxlint-disable-next-line node/no-sync -- VitePress の Markdown の変換は同期
    existsSync(file),
  );
  const all = new Map<string, Declared>();
  entries.forEach((entry) => {
    exportsOf(read(entry)).forEach((declared, name) => {
      all.set(name, declared);
    });
  });
  const described = new Map<string, Described>();
  all.forEach((declared, name) => {
    const written = writtenOf(declared);
    described.set(name, {
      name,
      props: rowsOf(declared, (type) => all.has(type)),
      element: written === undefined ? undefined : elementOf(written),
    });
  });
  return described;
}
