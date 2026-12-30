/**
 * `next/cache` for the catalog, and `@soroe/soroe/nextjs/cache.mock` (Storybook's
 * `@storybook/nextjs-vite/cache.mock`): every export is a named spy, so a story can assert on it
 * (`expect(revalidatePath).toHaveBeenCalledWith('/')`). Calls show in the Actions panel.
 */
import { action } from '../../shared';

type Callback = (...args: never[]) => Promise<unknown>;

const name = (n: string): string => `next/cache::${n}`;

// As of Next.js 14.2
export const revalidatePath = action<[path: string, type?: 'layout' | 'page']>(
  name('revalidatePath'),
);
export const revalidateTag = action<[tag: string, profile?: unknown]>(name('revalidateTag'));
export const updateTag = action<[tag: string]>(name('updateTag'));
export const unstable_cache = action(
  name('unstable_cache'),
  <F extends Callback>(func: F): F => func,
);
export const unstable_noStore = action<[]>(name('unstable_noStore'));
export const refresh = action<[]>(name('refresh'));

// As of Next.js 15
export const cacheLife = action<[profile: unknown]>(name('cacheLife'));
export const cacheTag = action<string[]>(name('cacheTag'));
/** @alias The same spy as `cacheLife` (its name before Next.js 15.4). */
export const unstable_cacheLife = cacheLife;
/** @alias The same spy as `cacheTag` (its name before Next.js 15.4). */
export const unstable_cacheTag = cacheTag;

// As of Next.js 16.3 / 16.4
const resolvedIO = Object.assign(Promise.resolve(undefined), {
  status: 'fulfilled' as const,
  value: undefined,
});
export const io = action(name('io'), () => resolvedIO);
export const navigation = action(name('navigation'), async (): Promise<void> => {
  // Nothing to wait for in the catalog
});
export const prefetch = action(name('prefetch'), async (): Promise<void> => {
  // Nothing to wait for in the catalog
});

export default {
  unstable_cache,
  revalidateTag,
  revalidatePath,
  updateTag,
  refresh,
  io,
  navigation,
  prefetch,
  unstable_noStore,
  cacheLife,
  cacheTag,
  unstable_cacheLife,
  unstable_cacheTag,
};
