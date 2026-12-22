/**
 * The web APIs and built-in objects a source file uses, read from its syntax tree. Only what a name
 * says for certain: `new CloseWatcher()`, `document.startViewTransition`, `Promise.try`. The type of
 * other values is not known here (`element.showPopover()`), so nothing is said about them.
 *
 * Syntax is left out: the project's build target decides what is left of it in the browser.
 */
import { parse } from 'acorn';

import type { ApiUse, Entry } from './shared';

type AstNode = Record<string, unknown> & { type: string; start: number; end: number };

const isNode = (v: unknown): v is AstNode =>
  typeof v === 'object' && v !== null && 'type' in v && typeof v.type === 'string';

/** Global objects whose own names are not those of their interfaces. */
const INTERFACES: Readonly<Record<string, string>> = {
  caches: 'CacheStorage',
  cookieStore: 'CookieStore',
  crypto: 'Crypto',
  'crypto.subtle': 'SubtleCrypto',
  customElements: 'CustomElementRegistry',
  document: 'Document',
  'document.fonts': 'FontFaceSet',
  history: 'History',
  indexedDB: 'IDBFactory',
  location: 'Location',
  navigation: 'Navigation',
  navigator: 'Navigator',
  'navigator.clipboard': 'Clipboard',
  'navigator.credentials': 'CredentialsContainer',
  'navigator.locks': 'LockManager',
  'navigator.mediaDevices': 'MediaDevices',
  'navigator.serviceWorker': 'ServiceWorkerContainer',
  performance: 'Performance',
  scheduler: 'Scheduler',
  screen: 'Screen',
};
const GLOBAL_OBJECTS = new Set(['globalThis', 'window', 'self']);

const nodes = (value: unknown): AstNode[] => (Array.isArray(value) ? value.filter(isNode) : []);

function children(node: AstNode): AstNode[] {
  return Object.values(node).flatMap((value) => (isNode(value) ? [value] : nodes(value)));
}

function walk(node: AstNode, visit: (node: AstNode, parent: AstNode | undefined) => void): void {
  const stack: [AstNode, AstNode | undefined][] = [[node, undefined]];
  for (let next = stack.pop(); next !== undefined; next = stack.pop()) {
    const [current, parent] = next;
    visit(current, parent);
    for (const child of children(current).toReversed()) stack.push([child, current]);
  }
}

const nameOf = (node: unknown): string | undefined =>
  isNode(node) && node.type === 'Identifier' && typeof node['name'] === 'string'
    ? node['name']
    : undefined;

/** `a.b`, `a?.b`, and `a['b']`: the name after the dot. */
function propertyOf(node: AstNode): string | undefined {
  if (node.type !== 'MemberExpression') return undefined;
  const { property } = node;
  if (node['computed'] !== true) return nameOf(property);
  return isNode(property) && typeof property['value'] === 'string' ? property['value'] : undefined;
}

/** The names a pattern declares: `{ a, b: [c] }`. */
function declared(pattern: unknown): string[] {
  if (!isNode(pattern)) return [];
  const name = nameOf(pattern);
  if (name !== undefined) return [name];
  if (pattern.type === 'Property') return declared(pattern['value']);
  if (pattern.type === 'AssignmentPattern') return declared(pattern['left']);
  return children(pattern).flatMap(declared);
}

const FUNCTION = /^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/u;

/** Every name the file declares anywhere. A global of the same name is then taken for the file's own. */
function localNames(program: AstNode): Set<string> {
  const names = new Set<string>();
  walk(program, (node) => {
    const patterns: unknown[] = [];
    if (node.type === 'VariableDeclarator' || node.type.startsWith('Class'))
      patterns.push(node['id']);
    else if (FUNCTION.test(node.type)) patterns.push(node['id'], ...nodes(node['params']));
    else if (node.type.startsWith('Import')) patterns.push(node['local']);
    else if (node.type === 'CatchClause') patterns.push(node['param']);
    for (const name of patterns.flatMap(declared)) names.add(name);
  });
  return names;
}

/** Names the code asks for before using them: `'x' in y`, `typeof x`, `x?.()`, `if (a.x)`, `x && …`. */
function testedNames(program: AstNode): Set<string> {
  const names = new Set<string>();
  const add = (node: unknown): void => {
    if (!isNode(node)) return;
    if (node.type === 'ChainExpression') add(node['expression']);
    else if (node.type === 'LogicalExpression' || node.type === 'BinaryExpression') {
      add(node['left']);
      add(node['right']);
    } else if (node.type === 'UnaryExpression') add(node['argument']);
    else {
      const name = nameOf(node) ?? propertyOf(node);
      if (name !== undefined) names.add(name);
    }
  };
  walk(program, (node) => {
    const { left } = node;
    if (node.type === 'IfStatement' || node.type === 'ConditionalExpression') add(node['test']);
    else if (node.type === 'LogicalExpression') add(left);
    else if (node.type === 'UnaryExpression' && node['operator'] === 'typeof') add(node);
    else if (node.type === 'BinaryExpression' && node['operator'] === 'in') {
      if (isNode(left) && typeof left['value'] === 'string') names.add(left['value']);
    } else if (node['optional'] === true) add(node['callee'] ?? node['object']);
  });
  return names;
}

/** Whether an identifier node stands for a value here, not for a property, key or label. */
function isReference(node: AstNode, parent: AstNode | undefined): boolean {
  if (parent === undefined) return false;
  if (parent.type === 'MemberExpression')
    return parent['object'] === node || parent['computed'] === true;
  if (/^(?:Property|MethodDefinition|PropertyDefinition)$/u.test(parent.type))
    return parent['value'] === node;
  return !/^(?:Export|Import|Labeled|Break|Continue)/u.test(parent.type);
}

const MAX_CODE = 80;

export function scanScript(code: string, keys: Readonly<Record<string, Entry>>): ApiUse[] {
  const program: unknown = parse(code, {
    ecmaVersion: 'latest',
    sourceType: 'module',
    allowHashBang: true,
  });
  if (!isNode(program)) return [];
  const locals = localNames(program);
  const tested = testedNames(program);
  const uses = new Map<string, ApiUse>();

  /** `document.fonts` for `window.document.fonts`; undefined when it does not start at a global. */
  const path = (node: unknown): string | undefined => {
    if (!isNode(node)) return undefined;
    if (node.type === 'ChainExpression') return path(node['expression']);
    const name = nameOf(node);
    if (name !== undefined) return locals.has(name) ? undefined : name;
    const property = propertyOf(node);
    const base = property === undefined ? undefined : path(node['object']);
    if (property === undefined || base === undefined) return undefined;
    return GLOBAL_OBJECTS.has(base) ? property : `${base}.${property}`;
  };
  /** The compat keys a member may have, most telling first. */
  const memberKeys = (object: unknown, member: string): string[] => {
    const made =
      isNode(object) && object.type === 'NewExpression' ? path(object['callee']) : undefined;
    if (made !== undefined)
      return [`api.${made}.${member}`, `javascript.builtins.${made}.${member}`];
    if (isNode(object) && object.type === 'ArrayExpression')
      return [`javascript.builtins.Array.${member}`];
    const base = path(object);
    if (base === undefined) return [];
    if (GLOBAL_OBJECTS.has(base)) return [];
    const known = INTERFACES[base];
    if (known !== undefined) return [`api.${known}.${member}`];
    const [type, prototype] = base.split('.');
    if (prototype === 'prototype')
      return [`api.${type}.${member}`, `javascript.builtins.${type}.${member}`];
    return [`api.${base}.${member}_static`, `javascript.builtins.${base}.${member}`];
  };

  const add = (candidates: string[], node: AstNode, names: string[], isNew: boolean): void => {
    const key = candidates.find((k) => keys[k] !== undefined);
    if (key === undefined) return;
    const text = code.slice(node.start, node.end).replaceAll(/\s+/gu, ' ');
    const short = text.length > MAX_CODE ? `${text.slice(0, MAX_CODE)}…` : text;
    uses.set(
      key,
      uses.get(key) ?? [key, isNew ? `new ${short}()` : short, names.some((n) => tested.has(n))],
    );
  };

  walk(program, (node, parent) => {
    const isNew = parent?.type === 'NewExpression' && parent['callee'] === node;
    const own = nameOf(node);
    const property = propertyOf(node);
    if (own !== undefined && !isReference(node, parent)) return;
    const global = path(node);
    if (global !== undefined && !global.includes('.') && !GLOBAL_OBJECTS.has(global)) {
      add(
        [`api.${global}`, `api.Window.${global}`, `javascript.builtins.${global}`],
        node,
        [global],
        isNew,
      );
    }
    if (property !== undefined) {
      const base = path(node['object']);
      add(
        memberKeys(node['object'], property),
        node,
        [property, ...(base === undefined ? [] : [base])],
        isNew,
      );
    }
  });
  return [...uses.values()];
}
