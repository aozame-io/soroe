/** Reading values of Nuxt's own API, whose types soroe does not have. */
import { isRecord } from '../../../shared/guards';

export type Loose = Record<string, unknown>;

export const record = (value: unknown): Loose => (isRecord(value) ? value : {});
export const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
export const text = (value: unknown): string => (typeof value === 'string' ? value : '');

/** What the user should know although Nuxt loaded; ./project.ts logs it. */
export const warnings: string[] = [];

export async function importFrom(spec: string, from: string): Promise<Loose> {
  const mod: unknown = await import(await Bun.resolve(spec, from));
  return record(mod);
}

export function call(target: Loose, name: string, args: unknown[]): unknown {
  const fn = target[name];
  if (typeof fn !== 'function') throw new Error(`this version of Nuxt has no ${name}()`);
  return Reflect.apply(fn, target, args);
}
