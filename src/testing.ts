/**
 * Small helpers for `play` functions (a dependency-free subset of what Storybook's test package offers).
 * Everything works with real DOM events, so React / hono / vanilla components all react as they would to a user.
 */

/** Runs one interaction; the preview installs one so the Interactions panel can list and pause them. */
export type Instrument = <T>(label: string, fn: () => Promise<T>) => Promise<T>;

// On globalThis so that every copy of this module (stories vs. the preview runtime) shares it.
const INSTRUMENT = Symbol.for('web-catalog/instrument');
type Holder = { [INSTRUMENT]?: Instrument | undefined };

/** Installs `fn` as the interaction hook and returns the previous one. */
export function setInstrument(fn: Instrument | undefined): Instrument | undefined {
  const holder: Holder & typeof globalThis = globalThis;
  const previous = holder[INSTRUMENT];
  holder[INSTRUMENT] = fn;
  return previous;
}

function interaction<T>(label: string, fn: () => Promise<T>): Promise<T> {
  const holder: Holder & typeof globalThis = globalThis;
  const hook = holder[INSTRUMENT];
  return hook === undefined ? fn() : hook(label, fn);
}

async function delay(ms: number): Promise<void> {
  await new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export const sleep = async (ms: number): Promise<void> => {
  await interaction(`sleep(${String(ms)})`, () => delay(ms));
};

/** `<input#email.field>`: how an element is shown in the Interactions panel. */
function describe(el: Element): string {
  const id = el.id === '' ? '' : `#${el.id}`;
  const cls = [...el.classList].map((c) => `.${c}`).join('');
  return `<${el.tagName.toLowerCase()}${id}${cls}>`;
}

type ElementClass<E extends Element> = abstract new (...args: never[]) => E;

/** Returns the first element matching `selector` (checked against `ctor`, HTMLElement by default), or throws. */
export function find(root: ParentNode, selector: string): HTMLElement;
export function find<E extends Element>(
  root: ParentNode,
  selector: string,
  ctor: ElementClass<E>,
): E;
export function find(
  root: ParentNode,
  selector: string,
  ctor: ElementClass<Element> = HTMLElement,
): Element {
  const el = root.querySelector(selector);
  if (el === null) throw new Error(`No element matches "${selector}"`);
  const tag = el.tagName.toLowerCase();
  if (el instanceof ctor) return el;
  throw new TypeError(`"${selector}" is a <${tag}>, not a ${ctor.name}`);
}

export type WaitForOptions = { timeout?: number; interval?: number };

/** Retries `assertion` until it stops throwing (or the timeout passes, then rethrows the last error). */
export function waitFor<T>(
  assertion: () => T | Promise<T>,
  options: WaitForOptions = {},
): Promise<T> {
  return interaction('waitFor()', () => retry(assertion, options));
}

async function retry<T>(assertion: () => T | Promise<T>, options: WaitForOptions): Promise<T> {
  const { timeout = 1000, interval = 20 } = options;
  const deadline = performance.now() + timeout;
  for (;;) {
    try {
      // Sequential by design: each attempt must see the DOM after the previous one.
      // oxlint-disable-next-line no-await-in-loop -- 前回の試行のあとで DOM がどうなったかを見るため、順番に待つ
      return await assertion();
    } catch (error) {
      if (performance.now() >= deadline) throw error;
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await delay(interval);
    }
  }
}

type Typeable = HTMLInputElement | HTMLTextAreaElement;

/**
 * Types `text` one character at a time. Uses the native value setter so that
 * frameworks which track the input's value (React) see every change.
 */
export async function type(
  input: Typeable,
  text: string,
  options: { delay?: number } = {},
): Promise<void> {
  await interaction(`type(${describe(input)}, ${JSON.stringify(text)})`, () =>
    typeText(input, text, options.delay ?? 0),
  );
}

async function typeText(input: Typeable, text: string, ms: number): Promise<void> {
  const proto =
    input instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  input.focus();
  for (const ch of text) {
    const next = input.value + ch;
    if (descriptor?.set === undefined) input.value = next;
    else descriptor.set.call(input, next);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    // oxlint-disable-next-line no-await-in-loop -- 1 文字ずつ入力する操作なので順番に待つ
    await delay(ms);
  }
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Throws with `message` unless `condition` holds. */
export function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
