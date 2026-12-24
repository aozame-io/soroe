/**
 * Soroe UI のガイド（docs/ui/）に出す props の表。部品のソース（packages/ui/jsx・packages/charts/src・packages/maps/src・packages/markdown/src・packages/pdf/src・packages/model/src・packages/code/src・packages/office/src・packages/street-map/src・packages/diagram/src）の型・既定値・コメントから作るので、
 * ページには `<!-- props: Button IconButton -->` とだけ書く。GitHub ではただのコメントなので見えない。
 * 説明の訳は packages/ui-catalog/texts/ の propsJa.ts・propsZh.ts にあり、無いものは英語のまま出る。
 */
import { dirname, join, resolve } from 'node:path';

import ts from 'typescript';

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

/** コメントの改行は、ソースの幅で折っただけのもの。props に無ければ、その型（`ButtonTone` など）のもの */
function describe(symbol: ts.Symbol, checker: ts.TypeChecker): string {
  const own = symbol.getDocumentationComment(checker);
  const node = symbol.declarations?.find(isOwn);
  const type = node !== undefined && ts.isPropertySignature(node) ? node.type : undefined;
  const alias =
    type !== undefined && ts.isTypeReferenceNode(type) ? original(type, checker) : undefined;
  const isDescribed = alias?.declarations?.some(isOwn) === true;
  const shown = own.length === 0 && isDescribed ? alias.getDocumentationComment(checker) : own;
  return oneLine(ts.displayPartsToString(shown));
}

const isOwn = (node: ts.Node): boolean =>
  PACKAGES.some((dir) => resolve(node.getSourceFile().fileName).startsWith(`${dir}/`)) &&
  !node.getSourceFile().fileName.includes('node_modules');

/** 型の名前が指すもの。import した名前は、出している所までたどる */
function original(node: ts.TypeReferenceNode, checker: ts.TypeChecker): ts.Symbol | undefined {
  const symbol = checker.getSymbolAtLocation(node.typeName);
  return symbol !== undefined && (symbol.flags & ts.SymbolFlags.Alias) !== 0
    ? checker.getAliasedSymbol(symbol)
    : symbol;
}

/** 別の名前の付いた型の、もとの書き方 */
function aliased(node: ts.TypeReferenceNode, checker: ts.TypeChecker): ts.TypeNode | undefined {
  const declared = original(node, checker)?.declarations?.find(
    (d) => ts.isTypeAliasDeclaration(d) && isOwn(d),
  );
  return declared !== undefined && ts.isTypeAliasDeclaration(declared) ? declared.type : undefined;
}

const isChoice = (node: ts.TypeNode): boolean =>
  ts.isUnionTypeNode(node) && node.types.every((part) => ts.isLiteralTypeNode(part));

/** ソースに書いてある型。候補の名前（`ButtonTone`）と、出していない型の名前（`IconRef`）は、読む人が引けないので開く */
function typeText(
  symbol: ts.Symbol,
  checker: ts.TypeChecker,
  isExported: (name: string) => boolean,
): string {
  const declaration = symbol.declarations?.find(isOwn);
  const node =
    declaration !== undefined && ts.isPropertySignature(declaration) ? declaration.type : undefined;
  if (node === undefined) return checker.typeToString(checker.getTypeOfSymbol(symbol));
  const alias = ts.isTypeReferenceNode(node) ? aliased(node, checker) : undefined;
  const isOpened = alias !== undefined && (isChoice(alias) || !isExported(node.getText()));
  const written = (isOpened ? alias : node).getText();
  const text = written.includes('typeof ')
    ? checker.typeToString(checker.getTypeFromTypeNode(node))
    : oneLine(written.replaceAll(/\/\*\*[\s\S]*?\*\//gu, '')).replace(/^\| /u, '');
  const optional = (symbol.flags & ts.SymbolFlags.Optional) !== 0;
  // 省ける props では、undefined を渡せるのは言うまでもない
  return optional ? text.replace(/ \| undefined$/u, '') : text;
}

/** 型の書き方をたどって、最初の `ComponentProps<'button'>` の要素を探す */
function elementOf(
  node: ts.Node,
  checker: ts.TypeChecker,
  seen = new Set<ts.Node>(),
): string | undefined {
  if (seen.has(node)) return undefined;
  seen.add(node);
  let found: string | undefined;
  const visit = (child: ts.Node): void => {
    if (found !== undefined || ts.isTypeLiteralNode(child)) return;
    if (ts.isTypeReferenceNode(child)) {
      const [argument] = child.typeArguments ?? [];
      if (child.typeName.getText() === 'ComponentProps' && argument !== undefined) {
        found = argument.getText().replaceAll(/['"]/gu, '');
        return;
      }
      const type = aliased(child, checker);
      if (type !== undefined) found = elementOf(type, checker, seen);
    }
    if (found === undefined) ts.forEachChild(child, visit);
  };
  visit(node);
  return found;
}

/** 表に出す既定値。空の文字列や関数は、省いたときの動きを説明の文で言う */
const LITERAL = /^(?:true|false|-?[\d.]+|'.+')$/u;

/** `{ tone = 'neutral' }` の既定値。関数の頭か、最初の `const { … } = props` に書いてある */
function fallbacks(component: ts.FunctionDeclaration): Map<string, string> {
  const found = new Map<string, string>();
  const read = (pattern: ts.Node | undefined): void => {
    if (pattern === undefined || !ts.isObjectBindingPattern(pattern)) return;
    for (const { propertyName, name, initializer } of pattern.elements) {
      if (initializer !== undefined && LITERAL.test(initializer.getText())) {
        found.set((propertyName ?? name).getText(), initializer.getText());
      }
    }
  };
  read(component.parameters[0]?.name);
  for (const statement of component.body?.statements ?? []) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const { name, initializer } of statement.declarationList.declarations) {
      if (initializer !== undefined && ['props', 'rest'].includes(initializer.getText()))
        read(name);
    }
  }
  return found;
}

/** 出している部品と型を、名前で引けるようにする。React の型で読む */
export function describeUi(): Map<string, Described> {
  const entries = PACKAGES.flatMap((dir) => ENTRIES.map((file) => join(dir, file))).filter((file) =>
    ts.sys.fileExists(file),
  );
  const program = ts.createProgram(entries, {
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    customConditions: ['react'],
    types: [],
  });
  const checker = program.getTypeChecker();
  const all = entries.flatMap((entry) => {
    const source = program.getSourceFile(entry);
    const module = source === undefined ? undefined : checker.getSymbolAtLocation(source);
    if (module === undefined) throw new Error(`${dirname(entry)} を読めない`);
    return checker.getExportsOfModule(module);
  });

  const described = new Map<string, Described>();
  const names = new Set(all.map(({ name }) => name.replace(/<.*/u, '')));
  for (const exported of all) {
    const symbol =
      (exported.flags & ts.SymbolFlags.Alias) === 0 ? exported : checker.getAliasedSymbol(exported);
    const declaration = symbol.declarations?.[0];
    if (declaration === undefined) continue;
    let type: ts.TypeNode | undefined;
    let defaults = new Map<string, string>();
    if (ts.isFunctionDeclaration(declaration)) {
      type = declaration.parameters[0]?.type;
      defaults = fallbacks(declaration);
    } else if (ts.isTypeAliasDeclaration(declaration)) {
      ({ type } = declaration);
    }
    const props = (
      type === undefined ? [] : checker.getPropertiesOfType(checker.getTypeFromTypeNode(type))
    )
      .filter((prop) => prop.declarations?.some(isOwn) === true)
      .map((prop) => ({
        name: prop.name,
        type: typeText(prop, checker, (name) => names.has(name)),
        required: (prop.flags & ts.SymbolFlags.Optional) === 0,
        fallback: defaults.get(prop.name),
        description: describe(prop, checker),
      }))
      .toSorted((a, b) => Number(b.required) - Number(a.required));
    described.set(exported.name, {
      name: exported.name,
      props,
      element: type === undefined ? undefined : elementOf(type, checker),
    });
  }
  return described;
}
