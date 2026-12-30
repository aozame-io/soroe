/**
 * The template a story without one gets: the component's element with the args that are inputs
 * and outputs bound (`<app-button [label]="label" (pressed)="pressed($event)">`). Ported from
 * `@storybook/angular` (ComputesTemplateFromComponent, argsToTemplate), so the same story gives
 * the same markup and the same snippet in the docs.
 */
import { numbersSource } from '../../shared/csf/numbersSource';
import { className, componentMetadata, inputsOutputs } from './analyze';

export type Props = Record<string, unknown>;

const isIdentifier = (name: string): boolean => /^[a-zA-Z_$][a-zA-Z0-9_$]*$/u.test(name);

/** `name`, or `this['na-me']` where dot notation can't reach it. */
export const formatPropInTemplate = (name: string): string =>
  isIdentifier(name) ? name : `this['${name}']`;

function bound(component: unknown, props: Props): { inputs: string[]; outputs: string[] } {
  const all = inputsOutputs(component);
  const named = (list: { templateName: string }[]): string[] =>
    list.filter((b) => b.templateName in props).map((b) => b.templateName);
  return { inputs: named(all.inputs), outputs: named(all.outputs) };
}

/** The args that are neither inputs nor outputs of `component`: set on its instance. */
export function otherProps(component: unknown, props: Props): string[] {
  const { inputs, outputs } = bound(component, props);
  return Object.keys(props).filter((k) => !inputs.includes(k) && !outputs.includes(k));
}

// https://www.w3.org/TR/2011/WD-html-markup-20110113/syntax.html#syntax-elements
const VOID = new Set(
  'area base br col command embed hr img input keygen link meta param source track wbr'.split(' '),
);

/** An element for a component's selector: `button[app-x].big` → `<button app-x class="big">`. */
function buildTemplate(selector: string, inner: string, inputs: string, outputs: string): string {
  // Functions, not replacement text: an inner template may hold `$1` or `$'`
  const element = (_: string, name: string, rest: string): string =>
    VOID.has(name)
      ? `<${name}${rest}${inputs}${outputs} />`
      : `<${name}${rest}${inputs}${outputs}>${inner}</${name}>`;
  return (selector.split(',')[0] ?? '')
    .replace(/(^.*?)(?=,)/u, '$1')
    .replace(/(^\..+)/u, 'div$1')
    .replace(/(^\[.+?\])/u, 'div$1')
    .replace(/([\w[\]]+)(\s*,[\w\s\-[\],]+)+/u, '$1')
    .replace(/#([\w-]+)/u, ' id="$1"')
    .replace(/((\.[\w-]+)+)/u, (_, c: string) => ` class="${c.split('.').join(' ').trim()}"`)
    .replaceAll(/(\[.+?\])/gu, (_, a: string) => ` ${a.slice(1, -1)}`)
    .replace(/(\S+)(.*)/u, element);
}

const list = (parts: string[]): string => (parts.length === 0 ? '' : ` ${parts.join(' ')}`);

const outputBindings = (names: string[]): string =>
  list(names.map((o) => `(${o})="${formatPropInTemplate(o)}($event)"`));

/** The template that renders `component` with the inputs and outputs present in `props`. */
export function computesTemplateFromComponent(
  component: unknown,
  props: Props = {},
  innerTemplate = '',
): string {
  const metadata = componentMetadata(component);
  if (metadata === undefined)
    throw new Error(`${className(component)} is not an Angular component`);
  // A component without a selector is put on the page through the wrapper's `storyComponent`
  if (metadata.selector === undefined || metadata.selector === '')
    return `<ng-container *ngComponentOutlet="storyComponent"></ng-container>`;
  const { inputs, outputs } = bound(component, props);
  return buildTemplate(
    metadata.selector,
    innerTemplate,
    list(inputs.map((i) => `[${i}]="${formatPropInTemplate(i)}"`)),
    outputBindings(outputs),
  );
}

function circularSafe(value: unknown): string {
  const seen = new Set<unknown>();
  return JSON.stringify(value, (_key, v: unknown) => {
    if (typeof v !== 'object' || v === null) return v;
    if (seen.has(v)) return '[Circular]';
    seen.add(v);
    return v;
  });
}

/** A value that is neither an object nor a function, as written in a template. */
function plain(value: unknown): string {
  if (typeof value === 'symbol') return value.description ?? '';
  if (typeof value === 'bigint') return value.toString();
  return value === undefined ? 'undefined' : JSON.stringify(value);
}

function inputSource(name: string, value: unknown): string {
  if (typeof value === 'string') return `[${name}]="'${value}'"`;
  if (typeof value === 'function') return `[${name}]="${value.name}"`;
  if (typeof value !== 'object' || value === null) return `[${name}]="${plain(value)}"`;
  const text = (numbersSource(value) ?? circularSafe(value))
    .replaceAll("'", '\u2019')
    .replaceAll(String.raw`\"`, '\u201D')
    .replaceAll(/"(?<key>[^-"]+)":/gu, '$<key>: ')
    .replaceAll('"', "'")
    .replaceAll('\u2019', String.raw`\'`)
    .replaceAll('\u201D', String.raw`\'`)
    .split(',')
    .join(', ');
  return `[${name}]="${text}"`;
}

/** The snippet the docs show for a story without a template: the values written out. */
export function computesTemplateSourceFromComponent(
  component: unknown,
  props: Props = {},
): string | undefined {
  const metadata = componentMetadata(component);
  if (metadata === undefined) return undefined;
  if (metadata.selector === undefined || metadata.selector === '')
    return `<ng-container *ngComponentOutlet="${className(component)}"></ng-container>`;
  const { inputs, outputs } = bound(component, props);
  return buildTemplate(
    metadata.selector,
    '',
    list(inputs.map((i) => inputSource(i, props[i]))),
    outputBindings(outputs),
  );
}

export type ArgsToTemplateOptions<T> = {
  /** Only these args (wins over `exclude`). Undefined values are still left out. */
  include?: T[];
  /** Every arg but these. */
  exclude?: T[];
};

/**
 * Storybook's `argsToTemplate`: the args as bindings for a template, without the undefined ones
 * (a bound `undefined` would replace the input's default).
 * `<app-button ${argsToTemplate(args)}></app-button>`.
 */
export function argsToTemplate<A extends Record<string, unknown>>(
  args: A,
  options: ArgsToTemplateOptions<keyof A> = {},
): string {
  const include = options.include === undefined ? undefined : new Set<keyof A>(options.include);
  const exclude = options.exclude === undefined ? undefined : new Set<keyof A>(options.exclude);
  return Object.entries(args)
    .filter(([key, value]) => {
      if (value === undefined) return false;
      if (include !== undefined) return include.has(key);
      return exclude?.has(key) !== true;
    })
    .map(([key, value]) =>
      typeof value === 'function'
        ? `(${key})="${formatPropInTemplate(key)}($event)"`
        : `[${key}]="${formatPropInTemplate(key)}"`,
    )
    .join(' ');
}
