/** 部品の props の型を、項目に開く（props.ts が使う）。読むのは props に使う書き方だけで、型の計算はしない */
import type { Node } from 'oxc-parser';

import { find, type Declared, type Source } from './sources';

/** 型の書き方と、それが書いてあるファイル。`given`: 型引数（`Item`）に渡されたもの */
export type Written = { node: Node; source: Source; given?: Map<string, Written> };
/** 型の 1 つの項目。`also`: `A & B` や `A | B` の両方にあるときの、2 つ目からの書き方 */
export type Member = { optional: boolean; node: Node; source: Source; also?: Member[] };
export type Members = Map<string, Member>;

/** 型の名前（`ButtonTone`）。`A.B` のような名前は、パッケージのものなので読まない */
export const nameOf = (node: Node): string | undefined =>
  node.type === 'TSTypeReference' && node.typeName.type === 'Identifier'
    ? node.typeName.name
    : undefined;

export const argumentsOf = (node: Node): Node[] =>
  node.type === 'TSTypeReference' ? (node.typeArguments?.params ?? []) : [];

/** 名前の付いた型の宣言。パッケージの型（`ReactNode`）には無い */
export function declaredOf({ node, source }: Written): Declared | undefined {
  const name = nameOf(node);
  return name === undefined ? undefined : find(name, source);
}

/** 別の名前の付いた型の、もとの書き方 */
export function aliased(written: Written): Written | undefined {
  const declared = declaredOf(written);
  if (declared?.node.type !== 'TSTypeAliasDeclaration') return undefined;
  const { typeAnnotation, typeParameters } = declared.node;
  const { source } = declared;
  const given = new Map(
    typeParameters?.params.flatMap(({ name, default: fallback }, i): [string, Written][] => {
      const argument = argumentsOf(written.node)[i];
      if (argument !== undefined) return [[name.name, { ...written, node: argument }]];
      return fallback === null ? [] : [[name.name, { node: fallback, source }]];
    }),
  );
  return { node: typeAnnotation, source, given };
}

/** `'a' | 'b'` の中の名前 */
function keysOf(written: Written | undefined): string[] {
  const { node } = written ?? {};
  if (written === undefined || node === undefined) return [];
  if (node.type === 'TSUnionType')
    return node.types.flatMap((n) => keysOf({ ...written, node: n }));
  if (node.type === 'TSLiteralType')
    return node.literal.type === 'Literal' ? [String(node.literal.value)] : [];
  if (node.type === 'TSTypeOperator' && node.operator === 'keyof')
    return [...membersOf({ ...written, node: node.typeAnnotation }).keys()];
  const alias = aliased(written);
  return alias === undefined ? [] : keysOf(alias);
}

/** 2 つの型に同じ名前であった項目を、1 つにする */
const joined = (first: Member, second: Member, optional: boolean): Member => ({
  ...first,
  optional,
  also: [...(first.also ?? []), second, ...(second.also ?? [])],
});

/** `A & B`: どちらかの項目。両方にあれば、どちらでも省けるときだけ省ける */
function both(all: Members[]): Members {
  const found: Members = new Map();
  all.forEach((members) => {
    members.forEach((member, name) => {
      const first = found.get(name);
      found.set(
        name,
        first === undefined ? member : joined(first, member, first.optional && member.optional),
      );
    });
  });
  return found;
}

/** `A | B`: どれにもある項目。1 つでも省ければ省ける */
function common([first = new Map(), ...rest]: Members[]): Members {
  const found: Members = new Map();
  first.forEach((member, name) => {
    const others = rest.flatMap((members) => members.get(name) ?? []);
    if (others.length < rest.length) return;
    found.set(
      name,
      others.reduce((one, other) => joined(one, other, one.optional || other.optional), member),
    );
  });
  return found;
}

function withOptional(members: Members, optional: boolean): Members {
  const found: Members = new Map();
  members.forEach((member, name) => {
    found.set(name, { ...member, optional });
  });
  return found;
}

function literalMembers(nodes: readonly Node[], source: Source): Members {
  return new Map(
    nodes.flatMap((node): [string, Member][] => {
      if (node.type !== 'TSPropertySignature' && node.type !== 'TSMethodSignature') return [];
      const { key } = node;
      const name =
        key.type === 'Identifier'
          ? key.name
          : key.type === 'Literal'
            ? String(key.value)
            : undefined;
      return name === undefined ? [] : [[name, { optional: node.optional, node, source }]];
    }),
  );
}

/** 名前で書いた型の項目 */
function referredMembers(written: Written): Members {
  const { node, source, given } = written;
  const name = nameOf(node) ?? '';
  const passed = given?.get(name);
  if (passed !== undefined) return membersOf(passed);
  const [one, two] = argumentsOf(node);
  const first = one === undefined ? undefined : { ...written, node: one };
  const second = two === undefined ? undefined : { ...written, node: two };
  if (first !== undefined && find(name, source) === undefined) {
    const members = membersOf(first);
    const keys = new Set(keysOf(second));
    if (name === 'Omit') return new Map([...members].filter(([key]) => !keys.has(key)));
    if (name === 'Pick') return new Map([...members].filter(([key]) => keys.has(key)));
    if (name === 'Partial') return withOptional(members, true);
    if (name === 'Required') return withOptional(members, false);
    return name === 'Readonly' ? members : new Map();
  }
  const declared = declaredOf(written);
  if (declared?.node.type === 'TSInterfaceDeclaration') return declaredMembers(declared);
  const alias = aliased(written);
  return alias === undefined ? new Map() : membersOf(alias);
}

/** 型の項目のうち、部品のソースに書いてあるもの */
export function membersOf(written: Written): Members {
  const { node, source } = written;
  const parts = (nodes: readonly Node[]): Members[] =>
    nodes.map((part) => membersOf({ ...written, node: part }));
  if (node.type === 'TSTypeLiteral') return literalMembers(node.members, source);
  if (node.type === 'TSIntersectionType') return both(parts(node.types));
  if (node.type === 'TSUnionType') return common(parts(node.types));
  if (node.type === 'TSParenthesizedType')
    return membersOf({ ...written, node: node.typeAnnotation });
  if (node.type === 'TSTypeReference') return referredMembers(written);
  // `Props extends unknown ? Omit<Props, 'size'> : never`: 候補ごとに分けるための書き方
  if (node.type === 'TSConditionalType') return membersOf({ ...written, node: node.trueType });
  // `{ [Key in keyof Words]?: … }`
  if (node.type === 'TSMappedType' && node.constraint.type === 'TSTypeOperator') {
    const members = membersOf({ ...written, node: node.constraint.typeAnnotation });
    return node.optional === false ? members : withOptional(members, true);
  }
  return new Map();
}

/** 宣言の項目 */
function declaredMembers({ node, source }: Declared): Members {
  if (node.type === 'TSTypeAliasDeclaration')
    return membersOf({ node: node.typeAnnotation, source });
  if (node.type !== 'TSInterfaceDeclaration') return new Map();
  const inherited = node.extends.flatMap(({ expression }) => {
    const parent = expression.type === 'Identifier' ? find(expression.name, source) : undefined;
    return parent === undefined ? [] : [...declaredMembers(parent)];
  });
  return new Map([...inherited, ...literalMembers(node.body.body, source)]);
}
