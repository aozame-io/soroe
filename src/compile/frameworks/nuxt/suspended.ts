/** Stories of Nuxt components, which may `await useFetch(...)` at the top of `<script setup>`. */
import { h, isVNode, Suspense, type Component } from 'vue';

import { isRecord } from '../../../shared/guards';
import type { RenderResult } from '../../../shared/types';

const isComponent = (v: unknown): v is Component => typeof v === 'function' || isRecord(v);

/** Puts what the story returned (a VNode or a component) inside `<Suspense>`. */
export function suspended(result: RenderResult): RenderResult {
  if (isVNode(result)) return h(Suspense, null, { default: () => result });
  if (isComponent(result)) return h(Suspense, null, { default: () => h(result) });
  return result;
}
