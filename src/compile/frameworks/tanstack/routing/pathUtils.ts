/** Paths of file routes (`/_layout/(group)/posts/$id`) as the URL has them. After Storybook's path-utils.ts. */
import { interpolatePath } from '@tanstack/react-router';

import { isRecord, stringOr } from '../../../../shared/guards';

function removeGroups(path: string): string {
  return path.replaceAll(/\([^/]+\)\/?/gu, '');
}

function removeLayoutSegments(routePath = '/'): string {
  return routePath
    .split('/')
    .filter((segment) => !segment.startsWith('_'))
    .join('/');
}

function removeUnderscores(path: string): string {
  return path.replaceAll(/^_|_$/giu, '').replaceAll(/\/_|_\//giu, '/');
}

/** `/_authed/(app)/posts_/$id` → `/posts/$id`. */
export function normalizeFileRoutePath(path: string): string {
  const plain = removeGroups(removeUnderscores(removeLayoutSegments(path)));
  return plain === '' ? '/' : plain;
}

const isPathlessSegment = (segment: string): boolean =>
  segment.startsWith('_') || (segment.startsWith('(') && segment.endsWith(')'));

/** True for the id of a layout or a group, which adds nothing to the URL. */
export function isPathlessFileRouteId(id: string): boolean {
  const last = id.split('/').findLast((segment) => segment !== '');
  return last !== undefined && isPathlessSegment(last);
}

/** The parsed form of a path that newer versions of the router take. */
const segmentsOf = (path: string): unknown[] =>
  path
    .split('/')
    .filter((part) => part !== '')
    .map((part) => {
      if (part === '$') return [2, '_splat', '/', undefined];
      return part.startsWith('$') ? [1, part.slice(1), '/', ''] : `/${part}`;
    });

/** `/users/$userId` with `{ userId: '42' }` → `/users/42`. */
export function interpolateStoryPath(path: string, params: Record<string, unknown>): string {
  // The router changed this function's arguments in 1.169: both forms are called by their length
  const args = interpolatePath.length >= 2 ? [path, segmentsOf(path), params] : [{ path, params }];
  const result: unknown = Reflect.apply(interpolatePath, undefined, args);
  return isRecord(result) ? stringOr(result['interpolatedPath'], path) : stringOr(result, path);
}
