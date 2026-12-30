/**
 * Docgen for Vue single-file components with `<script setup lang="ts">`: the props from
 * `defineProps<…>()` (the same type reader as for JSX components, so literal unions keep their
 * values), defaults from `withDefaults` or a destructured `defineProps`, and the events from
 * `defineEmits`. Runtime-declared props (`defineProps({ … })`, the options API) are read from the
 * component at runtime instead (renderers/vue.ts).
 */
import { matching, splitMembers, squash, stripComments } from '../../shared/docgen/source';
import { destructuredDefaults } from './react';
import { propsOfType, type DocgenInfo } from './types';
import { exposedOf, modelsOf, slotsOf } from './vueMacros';

/** The type argument of `name<…>(` in `src`, if there is one. */
function typeArg(src: string, name: string): { type: string; end: number } | undefined {
  const at = new RegExp(String.raw`\b${name}\s*<`, 'u').exec(src);
  if (at === null) return undefined;
  const open = at.index + at[0].length - 1;
  const close = matching(src, open);
  return { type: src.slice(open + 1, close), end: close + 1 };
}

/** `{ a: 1, b: 'x' }` → defaults by key (the second argument of `withDefaults`). */
function objectDefaults(body: string): Map<string, string> {
  const out = new Map<string, string>();
  splitMembers(body).forEach(({ part }) => {
    const m = /^\s*(?<q>['"]?)(?<name>[\w$-]+)\k<q>\s*:(?<value>[\s\S]+)$/u.exec(
      stripComments(part),
    );
    if (m?.groups !== undefined) out.set(m.groups['name'] ?? '', squash(m.groups['value'] ?? ''));
  });
  return out;
}

function defaultsOf(src: string, propsEnd: number): Map<string, string> {
  // withDefaults(defineProps<…>(), { … })
  const rest = src.slice(propsEnd);
  const call = /^\s*\(\s*\)\s*,\s*\{/u.exec(rest);
  if (call !== null && /withDefaults\s*\(\s*defineProps\s*</u.test(src)) {
    const open = propsEnd + call[0].length - 1;
    return objectDefaults(src.slice(open + 1, matching(src, open)));
  }
  // const { a = 1 } = defineProps<…>()  (Vue 3.5 props destructure)
  const destructure = /(?:const|let)\s*\{(?<pattern>[^}]*)\}\s*=\s*defineProps\s*</u.exec(src);
  return destructure?.groups === undefined
    ? new Map<string, string>()
    : destructuredDefaults(destructure.groups['pattern'] ?? '');
}

function eventsOf(src: string): Record<string, { description: string }> {
  const names = new Set<string>();
  const typed = typeArg(src, 'defineEmits');
  if (typed === undefined) {
    const list = /defineEmits\s*\(\s*\[(?<list>[^\]]*)\]/u.exec(src)?.groups?.['list'] ?? '';
    [...list.matchAll(/['"](?<name>[^'"]+)['"]/gu)].forEach((m) => {
      names.add(m.groups?.['name'] ?? '');
    });
  } else {
    const t = typed.type.trim();
    // { click: [id: string] }  or  { (e: 'click', id: string): void }
    [...t.matchAll(/\(\s*\w+\s*:\s*['"](?<name>[^'"]+)['"]/gu)].forEach((m) => {
      names.add(m.groups?.['name'] ?? '');
    });
    if (t.startsWith('{')) {
      splitMembers(t.slice(1, matching(t, 0))).forEach(({ part }) => {
        const m = /^\s*(?<q>['"]?)(?<name>[\w$:-]+)\k<q>\s*\??\s*:/u.exec(stripComments(part));
        if (m?.groups !== undefined) names.add(m.groups['name'] ?? '');
      });
    }
  }
  return Object.fromEntries(
    [...names].filter((n) => n !== '').map((n) => [n, { description: '' }]),
  );
}

/** `undefined` for an empty list, so that the docgen stays as small as before. */
const some = <T>(list: Record<string, T>): Record<string, T> | undefined =>
  Object.keys(list).length === 0 ? undefined : list;

/** Docgen for a `<script setup>` block (its content, the .vue file's path, and its template). */
export function vueDocgen(
  scriptSetup: string,
  path: string,
  name: string,
  template = '',
): DocgenInfo | undefined {
  const props = typeArg(scriptSetup, 'defineProps');
  const models = modelsOf(scriptSetup, path);
  const events = eventsOf(scriptSetup);
  const slots = some(slotsOf(scriptSetup, path, template));
  const exposed = some(exposedOf(scriptSetup));
  const found = props === undefined ? {} : propsOfType(props.type, scriptSetup, path);
  if (props !== undefined) {
    defaultsOf(scriptSetup, props.end).forEach((value, k) => {
      const prop = found[k];
      if (prop !== undefined) found[k] = { ...prop, defaultValue: { value } };
    });
  }
  // `defineModel` is a prop and the event that updates it
  const modelEvents: typeof events = {};
  models.forEach((model, k) => {
    found[k] = model;
    modelEvents[`update:${k}`] = { description: '' };
  });
  const all = { ...modelEvents, ...events };
  const empty = props === undefined && models.size === 0 && Object.keys(events).length === 0;
  if (empty && slots === undefined && exposed === undefined) return undefined;
  return {
    displayName: name,
    description: '',
    props: found,
    events: all,
    ...(slots === undefined ? {} : { slots }),
    ...(exposed === undefined ? {} : { exposed }),
  };
}
