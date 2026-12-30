/**
 * What a Vue `<script setup>` declares besides props and emits, the way Storybook's Vue docgen
 * (vue-component-meta) lists it: `defineModel` (a prop and its `update:` event), the slots
 * (`defineSlots<…>()` and the `<slot>` tags of the template) and what `defineExpose` exposes.
 */
import { matching, splitMembers, squash, stripComments } from '../../shared/docgen/source';
import { typeOf } from './enums';
import { propsOfType, type DocgenProp } from './types';

type Described = Record<string, { description: string }>;

/** The text between the parentheses of the call that opens at `open`, split at top-level commas. */
function callArgs(src: string, open: number): string[] {
  return splitMembers(src.slice(open + 1, matching(src, open)))
    .map(({ part }) => part.trim())
    .filter((part) => part !== '');
}

/** `default: 'm'` of an options object (`{ default: 'm', required: true }`). */
function option(options: string | undefined, key: string): string | undefined {
  if (options === undefined) return undefined;
  const value = splitMembers(options.slice(1, matching(options, 0)))
    .map(({ part }) => /^\s*(?<name>\w+)\s*:(?<value>[\s\S]+)$/u.exec(stripComments(part))?.groups)
    .find((groups) => groups?.['name'] === key)?.['value'];
  return value === undefined ? undefined : squash(value);
}

const RUNTIME_TYPES: Record<string, string> = {
  String: 'string',
  Number: 'number',
  Boolean: 'boolean',
  Array: 'unknown[]',
  Object: 'object',
};

/** Every `defineModel` of the script: the prop's name and what the docs say about it. */
export function modelsOf(src: string, path: string): Map<string, DocgenProp> {
  const out = new Map<string, DocgenProp>();
  [...src.matchAll(/\bdefineModel\s*(?=[<(])/gu)].forEach((m) => {
    let at = m.index + m[0].length;
    let type: string | undefined;
    if (src[at] === '<') {
      const close = matching(src, at);
      type = src.slice(at + 1, close);
      at = close + 1 + (/^\s*/u.exec(src.slice(close + 1))?.[0].length ?? 0);
    }
    if (src[at] === '(') {
      const args = callArgs(src, at);
      const named = /^(?<q>['"])(?<name>[^'"]+)\k<q>$/u.exec(args[0] ?? '')?.groups?.['name'];
      const options = args.find((a) => a.startsWith('{'));
      const runtime = RUNTIME_TYPES[option(options, 'type') ?? ''];
      const value = option(options, 'default');
      out.set(named ?? 'modelValue', {
        required: option(options, 'required') === 'true',
        description: '',
        type: typeOf(type ?? runtime ?? 'unknown', { path, src, depth: 0 }),
        ...(value === undefined ? {} : { defaultValue: { value } }),
      });
    }
  });
  return out;
}

/** The slots: those of `defineSlots<…>()` with their comments, then the template's `<slot>` tags. */
export function slotsOf(src: string, path: string, template = ''): Described {
  const out: Described = {};
  const typed = /\bdefineSlots\s*</u.exec(src);
  if (typed !== null) {
    const open = typed.index + typed[0].length - 1;
    const type = src.slice(open + 1, matching(src, open));
    Object.entries(propsOfType(type, src, path)).forEach(([name, prop]) => {
      out[name] = { description: prop.description };
    });
  }
  [...template.matchAll(/<slot\b(?<attrs>[^>]*)>/gu)].forEach((m) => {
    const attrs = m.groups?.['attrs'] ?? '';
    // A name bound at runtime (`:name="x"`) can't be listed
    if (!/(?:^|\s)(?::|v-bind:)name\s*=/u.test(attrs)) {
      const name = /(?:^|\s)name\s*=\s*["'](?<name>[^"']+)["']/u.exec(attrs)?.groups?.['name'];
      out[name ?? 'default'] ??= { description: '' };
    }
  });
  return out;
}

/** The names `defineExpose({ … })` exposes. */
export function exposedOf(src: string): Described {
  const call = /\bdefineExpose\s*\(\s*\{/u.exec(src);
  if (call === null) return {};
  const open = call.index + call[0].length - 1;
  const out: Described = {};
  splitMembers(src.slice(open + 1, matching(src, open))).forEach(({ part }) => {
    const text = stripComments(part).trim();
    const name = /^(?:async\s+)?(?<q>['"]?)(?<name>[\w$]+)\k<q>\s*(?:[:(,]|$)/u.exec(text);
    if (name?.groups !== undefined && !text.startsWith('...'))
      out[name.groups['name'] ?? ''] = { description: '' };
  });
  return out;
}
