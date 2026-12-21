// @ts-check
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { defineRule, findProperty, topLevelInit, unwrap } from '../utils.js';

/** @import { TSESTree } from '@typescript-eslint/types' */
/** @import { Node } from '../types' */

/**
 * The package an addon entry names: `web-catalog/addons/themes` -> `web-catalog`,
 * `@scope/addon-x/preset` -> `@scope/addon-x`. `undefined` for local files (`./addon`, `/abs`, `C:\`, `file:`).
 * @param {string} addon
 */
export function packageOf(addon) {
  if (/^(?:\.|\/|\\|[A-Za-z]:|file:)/u.test(addon)) return undefined;
  const parts = addon.split('/');
  return (addon.startsWith('@') ? parts.slice(0, 2) : parts.slice(0, 1)).join('/');
}

/**
 * The string literals of an `addons: [...]` array, including `{ name: '…' }` entries.
 * @param {TSESTree.ArrayExpression} array
 * @returns {{ name: string, node: Node }[]}
 */
function addonEntries(array) {
  return array.elements.flatMap((element) => {
    if (element?.type === 'Literal' && typeof element.value === 'string')
      return [{ name: element.value, node: element }];
    if (element?.type !== 'ObjectExpression') return [];
    const value = findProperty(element, 'name')?.value;
    return value?.type === 'Literal' && typeof value.value === 'string'
      ? [{ name: value.value, node: value }]
      : [];
  });
}

/**
 * `defineConfig({…})` or `{…}`.
 * @param {Node | null | undefined} node
 * @returns {TSESTree.ObjectExpression | null}
 */
function configObject(node) {
  if (node === null || node === undefined) return null;
  const inner = unwrap(node);
  if (inner.type === 'ObjectExpression') return inner;
  const [argument] = inner.type === 'CallExpression' ? inner.arguments : [];
  return argument === undefined ? null : configObject(argument);
}

export default defineRule(
  'no-uninstalled-addons',
  {
    type: 'problem',
    docs: {
      description:
        'This rule identifies web-catalog addons that are invalid because they are either not installed or contain a typo in their name.',
    },
    messages: {
      addonIsNotInstalled:
        'The {{ addonName }} is not installed in {{packageJsonPath}}. Did you forget to install it or is your package.json in a different location?',
    },
    schema: [
      {
        type: 'object',
        properties: {
          packageJsonLocation: { type: 'string' },
          ignore: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{ packageJsonLocation: '', ignore: [] }],
  },
  (context) => {
    const options = /** @type {{ packageJsonLocation?: string, ignore?: string[] }} */ (
      context.options[0] ?? {}
    );
    const ignore = new Set(options.ignore);
    const packageJsonPath = resolve(
      context.cwd ?? process.cwd(),
      options.packageJsonLocation === undefined || options.packageJsonLocation === ''
        ? 'package.json'
        : options.packageJsonLocation,
    );

    /** @returns {Set<string>} */
    const installed = () => {
      /** @typedef {{ dependencies?: Record<string, string>, devDependencies?: Record<string, string> }} Manifest */
      /** @type {Manifest} */
      let manifest;
      try {
        manifest = /** @type {Manifest} */ (JSON.parse(readFileSync(packageJsonPath, 'utf8')));
      } catch {
        throw new Error(
          `The path ${packageJsonPath} given to web-catalog/no-uninstalled-addons is not a package.json file. Set \`packageJsonLocation\` in the rule's options.`,
        );
      }
      return new Set([
        ...Object.keys(manifest.dependencies ?? {}),
        ...Object.keys(manifest.devDependencies ?? {}),
      ]);
    };

    /** @param {Node | null | undefined} value */
    const check = (value) => {
      if (value?.type !== 'ArrayExpression') return;
      const entries = addonEntries(value);
      if (entries.length === 0) return;
      const deps = installed();
      for (const { name, node } of entries) {
        const pkg = packageOf(name);
        if (pkg === undefined || deps.has(pkg) || ignore.has(name)) continue;
        context.report({
          node,
          messageId: 'addonIsNotInstalled',
          data: { addonName: name, packageJsonPath },
        });
      }
    };
    /** @param {TSESTree.ObjectExpression | null} object */
    const checkConfig = (object) => {
      if (object !== null) check(findProperty(object, 'addons')?.value);
    };

    return {
      // `export default defineConfig({ addons: [...] })`, `export default { … }`, `export default config`
      ExportDefaultDeclaration(node) {
        const { declaration } = node;
        const value =
          declaration.type === 'Identifier'
            ? topLevelInit(context.sourceCode.ast, declaration.name)
            : declaration;
        checkConfig(configObject(value));
      },
      // `module.exports = { addons: [...] }`
      AssignmentExpression(node) {
        checkConfig(configObject(node.right));
      },
      // `export const addons = [...]`
      ExportNamedDeclaration(node) {
        if (node.declaration?.type !== 'VariableDeclaration') return;
        for (const { id, init } of node.declaration.declarations) {
          if (id.type === 'Identifier' && id.name === 'addons') check(init);
        }
      },
    };
  },
);
