/**
 * A story's `moduleMetadata`, sorted into what the story's root component gets and what the
 * application gets. Follows `@storybook/angular`'s PropertyExtractor.
 */
// oxlint-disable-next-line import/no-unassigned-import -- @angular/common は読み込まれた時に JIT コンパイラーを使う。先に登録する
import '@angular/compiler';
import { CommonModule } from '@angular/common';
import { importProvidersFrom, type Provider } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { isRecord } from '../../shared/guards';
import { isDeclarable, isDeclared, isStandalone } from './analyze';
import type { NgModuleMetadata } from './types';

export type ModuleParts = {
  declarations: unknown[];
  imports: unknown[];
  providers: Provider[];
  /** Providers for `bootstrapApplication`, taken out of modules that only an application may import. */
  applicationProviders: unknown[];
};

const unique = <T>(list: readonly T[]): T[] => [...new Set(list)].filter(Boolean);

const flat = (list: unknown): unknown[] =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 入れ子の深さは決まっていない
  Array.isArray(list) ? (list.flat(Infinity as 1) as unknown[]) : [];

/** A module's compiled lists (`ɵmod.imports`), which may be given as a function. */
function listed(module: unknown, key: 'imports' | 'exports'): unknown[] {
  const def: unknown =
    typeof module === 'function' ? (Reflect.get(module, 'ɵmod') as unknown) : undefined;
  const value: unknown = isRecord(def) ? def[key] : undefined;
  return flat(typeof value === 'function' ? Reflect.apply(value, undefined, []) : value);
}

/** True for `BrowserModule` and for modules that bring it along (`BrowserAnimationsModule`…). */
function hasBrowserModule(item: unknown, seen = new Set<unknown>()): boolean {
  const module: unknown = isRecord(item) && 'ngModule' in item ? item['ngModule'] : item;
  if (module === BrowserModule) return true;
  if (typeof module !== 'function' || seen.has(module)) return false;
  seen.add(module);
  return [...listed(module, 'imports'), ...listed(module, 'exports')].some((m) =>
    hasBrowserModule(m, seen),
  );
}

const WARNED = new Set<unknown>();

/**
 * `BrowserModule` may be imported by an application only, and `bootstrapApplication` brings it
 * already. Storybook drops it and turns the animation modules into their providers; here any
 * module that brings `BrowserModule` gives its providers to the application instead.
 */
function restricted(item: unknown): unknown[] | undefined {
  if (!hasBrowserModule(item)) return undefined;
  const module: unknown = isRecord(item) && 'ngModule' in item ? item['ngModule'] : item;
  if (!WARNED.has(module)) {
    WARNED.add(module);
    const name = typeof module === 'function' ? module.name : 'A module';
    console.warn(
      module === BrowserModule
        ? 'moduleMetadata: "BrowserModule" is not needed in `imports` (bootstrapApplication() already provides it). Remove it to silence this warning.'
        : `moduleMetadata: "${name}" brings BrowserModule, which only an application may import. Its providers were given to the application instead; use the applicationConfig decorator for it (e.g. provideAnimations()).`,
    );
  }
  if (module === BrowserModule) return [];
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- NgModule かどうかは Angular が確かめる
  return [importProvidersFrom(item as never)];
}

/** The parts of `metadata` for a story of `component`. */
export function moduleParts(
  metadata: NgModuleMetadata | undefined,
  component: unknown,
): ModuleParts {
  const applicationProviders: unknown[] = [];
  const kept = unique(flat(metadata?.imports)).filter((item) => {
    const providers = restricted(item);
    if (providers === undefined) return true;
    applicationProviders.unshift(...providers);
    return false;
  });
  const parts: ModuleParts = {
    declarations: unique(flat(metadata?.declarations)),
    imports: unique([CommonModule, ...kept]),
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 利用者が書いた providers をそのまま渡す
    providers: unique(flat(metadata?.providers)) as Provider[],
    applicationProviders: unique(flat(applicationProviders)),
  };
  if (parts.imports.some((m) => isRecord(m) && 'ngModule' in m))
    console.warn(
      'moduleMetadata: `imports` holds a ModuleWithProviders (a `Module.forRoot()` call). Its providers are for the application: pass it through the applicationConfig decorator, as `importProvidersFrom(Module.forRoot())`.',
    );
  if (component !== undefined && component !== null) {
    if (isStandalone(component)) parts.imports.push(component);
    else if (isDeclarable(component) && !isDeclared(component, parts.declarations, parts.imports))
      parts.declarations.push(component);
  }
  return parts;
}
