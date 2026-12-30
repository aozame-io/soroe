/**
 * What Angular knows about a class at run time: its decorators and its inputs and outputs. Follows
 * `@storybook/angular`'s NgComponentAnalyzer and NgModulesAnalyzer, so that stories written for it
 * get the same template.
 */
import {
  Component,
  Directive,
  Input,
  NgModule,
  Output,
  Pipe,
  type Type,
  ɵgetComponentDef as getComponentDef,
  ɵReflectionCapabilities as ReflectionCapabilities,
} from '@angular/core';

import { isRecord, stringOr } from '../../shared/guards';

const reflection = new ReflectionCapabilities();

type Binding = { propName: string; templateName: string };
export type InputsOutputs = { inputs: Binding[]; outputs: Binding[] };

type AnyClass = Type<unknown>;
/** Angular's reflection takes any function for a class; what is not one has no decorators. */
const isClass = (v: unknown): v is AnyClass => typeof v === 'function';

/** The decorators on a class, from the top of its hierarchy down. */
const annotations = (type: unknown): unknown[] =>
  isClass(type) ? (reflection.annotations(type) as unknown[]) : [];

/** The class's own `@Component(...)` (the lowest in its hierarchy). */
export function componentMetadata(type: unknown): Component | undefined {
  return annotations(type)
    .toReversed()
    .find((d): d is Component => d instanceof Component);
}

export const isComponent = (type: unknown): boolean =>
  annotations(type).some((d) => d instanceof Component);

export const isDeclarable = (type: unknown): boolean =>
  annotations(type).some(
    (d) => d instanceof Component || d instanceof Directive || d instanceof Pipe,
  );

/** Standalone unless the lowest `@Component` / `@Directive` says otherwise (the default since Angular 19). */
export function isStandalone(type: unknown): boolean {
  const own = annotations(type)
    .toReversed()
    .find((d): d is Directive => d instanceof Component || d instanceof Directive);
  return own !== undefined && (own.standalone ?? true);
}

function ngModuleOf(item: unknown): NgModule | undefined {
  const target = isRecord(item) && 'ngModule' in item ? item['ngModule'] : item;
  return annotations(target).find((d): d is NgModule => d instanceof NgModule);
}

const flat = (list: unknown): unknown[] =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 入れ子の深さは決まっていない
  Array.isArray(list) ? (list.flat(Infinity as 1) as unknown[]) : [];

/** True if `type` is declared by `declarations`, or by a module among `imports` (looked into in turn). */
export function isDeclared(type: unknown, declarations: unknown, imports: unknown): boolean {
  if (flat(declarations).includes(type)) return true;
  return flat(imports).some((item) => {
    const module = ngModuleOf(item);
    return module !== undefined && isDeclared(type, module.declarations, module.imports);
  });
}

const has = (list: Binding[], { propName, templateName }: Binding): boolean =>
  list.some((e) => e.propName === propName || e.templateName === templateName);

/** The `[inner, outer, …]` pairs or `{ inner: outer }` map of a host directive: the outer names. */
function hostNames(bindings: unknown): string[] {
  if (Array.isArray(bindings))
    return bindings.filter((b, i): b is string => i % 2 === 1 && typeof b === 'string');
  return isRecord(bindings)
    ? Object.values(bindings).filter((b): b is string => typeof b === 'string')
    : [];
}

/** What the compiled definition (`ɵcmp`) lists: signal inputs, inherited ones and host directives'. */
function compiled(type: AnyClass, base: InputsOutputs): InputsOutputs {
  const result: InputsOutputs = { inputs: [...base.inputs], outputs: [...base.outputs] };
  let def: unknown;
  try {
    def = getComponentDef(type);
  } catch {
    return result;
  }
  if (!isRecord(def)) return result;
  (['inputs', 'outputs'] as const).forEach((bucket) => {
    const map = isRecord(def[bucket]) ? def[bucket] : {};
    Object.entries(map).forEach(([templateName, raw]) => {
      const first: unknown = Array.isArray(raw) ? raw[0] : raw;
      const binding = { propName: stringOr(first, templateName), templateName };
      if (!has(result[bucket], binding)) result[bucket].push(binding);
    });
  });
  const hosts: unknown = def['hostDirectives'];
  const configs = (Array.isArray(hosts) ? hosts : []).flatMap((entry: unknown): unknown[] =>
    typeof entry === 'function' ? flat(Reflect.apply(entry, undefined, [])) : [entry],
  );
  configs.forEach((config) => {
    if (!isRecord(config)) return;
    (['inputs', 'outputs'] as const).forEach((bucket) => {
      hostNames(config[bucket]).forEach((templateName) => {
        if (!result[bucket].some((e) => e.templateName === templateName))
          result[bucket].push({ propName: templateName, templateName });
      });
    });
  });
  return result;
}

/** The inputs and outputs of a component: from `@Component({ inputs })`, its members' decorators, and its definition. */
export function inputsOutputs(type: unknown): InputsOutputs {
  const result: InputsOutputs = { inputs: [], outputs: [] };
  if (!isClass(type)) return result;
  const metadata = componentMetadata(type);
  (metadata?.inputs ?? []).forEach((input) => {
    result.inputs.push(
      typeof input === 'string'
        ? { propName: input, templateName: input }
        : { propName: input.name, templateName: input.alias ?? input.name },
    );
  });
  (metadata?.outputs ?? []).forEach((output) => {
    result.outputs.push({ propName: output, templateName: output });
  });
  Object.entries(reflection.propMetadata(type)).forEach(([propName, decorators]) => {
    const found: unknown = (decorators as unknown[]).find(
      (d) => d instanceof Input || d instanceof Output,
    );
    if (!isRecord(found)) return;
    const bucket = found instanceof Input ? result.inputs : result.outputs;
    const templateName = stringOr(found['bindingPropertyName'], stringOr(found['alias'], propName));
    const kept = bucket.filter((e) => e.templateName !== propName);
    bucket.splice(0, bucket.length, ...kept, { propName, templateName });
  });
  return compiled(type, result);
}

/** A class's name, for messages. */
export const className = (type: unknown): string =>
  isClass(type) && type.name !== '' ? type.name : 'The component';
