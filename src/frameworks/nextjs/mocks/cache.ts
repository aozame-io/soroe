/** `next/cache`: revalidation calls go to the Actions panel; caching wrappers return the function as-is. */
import { action } from '../../shared';

export const revalidatePath = action<[path: string, type?: string]>('nextCache.revalidatePath');
export const revalidateTag = action<[tag: string, profile?: unknown]>('nextCache.revalidateTag');
export const updateTag = action<[tag: string]>('nextCache.updateTag');
export const refresh = action<[]>('nextCache.refresh');

export function unstable_cache<F>(fn: F): F {
  return fn;
}

export function unstable_noStore(): void {
  // Nothing to do in the catalog.
}
export function cacheLife(_profile: unknown): void {
  // Nothing to do in the catalog.
}
export function cacheTag(..._tags: string[]): void {
  // Nothing to do in the catalog.
}
