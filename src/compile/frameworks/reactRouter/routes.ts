/**
 * Which files of a React Router project are route modules: those that `app/routes.ts` lists, and
 * `app/root.tsx`. The folder is `appDirectory` of react-router.config.ts.
 */
// oxlint-disable node/no-sync -- 変換のたびに 1 回、ファイルの時刻を見るだけ
import { existsSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

import { isRecord, stringOr } from '../../../shared/guards';
import { log } from '../../../shared/log';

const EXTENSIONS = ['ts', 'js', 'mts', 'mjs', 'tsx', 'jsx'];

const find = (dir: string, name: string): string | undefined =>
  EXTENSIONS.map((e) => join(dir, `${name}.${e}`)).find((file) => existsSync(file));

async function defaultOf(file: string, stamp: number): Promise<unknown> {
  const mod: unknown = await import(`${file}?t=${String(stamp)}`);
  return isRecord(mod) ? await mod['default'] : undefined;
}

/** `appDirectory` of react-router.config.*; React Router's default is `app`. */
export async function appDirectory(root: string): Promise<string> {
  const file = find(root, 'react-router.config');
  const config = file === undefined ? undefined : await defaultOf(file, 0).catch(() => undefined);
  return resolve(root, stringOr(isRecord(config) ? config['appDirectory'] : undefined, 'app'));
}

function filesOf(routes: unknown, app: string): string[] {
  if (!Array.isArray(routes)) return [];
  return routes.flatMap((route: unknown): string[] => {
    if (!isRecord(route)) return [];
    const file = stringOr(route['file']);
    return [
      ...(file === undefined ? [] : [resolve(app, file)]),
      ...filesOf(route['children'], app),
    ];
  });
}

/** The files that the routes file names; undefined when it cannot be read. */
async function listed(file: string, stamp: number, dir: string): Promise<Set<string> | undefined> {
  try {
    return new Set(filesOf(await defaultOf(file, stamp), dir));
  } catch (error) {
    log.warn(
      `react-router: cannot read ${file} (${String(error)}); taking the files of ${join(dir, 'routes')} as the routes`,
    );
    return undefined;
  }
}

export type RouteFiles = (file: string) => Promise<boolean>;

/** Answers whether a file is a route module. `routes.ts` is read again when it changed. */
export function routeFiles(root: string): RouteFiles {
  let known: { stamp: number; files: Promise<Set<string> | undefined> } | undefined;
  const app = appDirectory(root);
  const read = async (): Promise<Set<string> | undefined> => {
    const dir = await app;
    const file = find(dir, 'routes');
    if (file === undefined) return undefined;
    const stamp = statSync(file).mtimeMs;
    if (known?.stamp !== stamp) {
      // `flatRoutes()` of @react-router/fs-routes asks for the folder this way
      Reflect.set(globalThis, '__reactRouterAppDirectory', dir);
      known = {
        stamp,
        files: listed(file, stamp, dir),
      };
    }
    return known.files;
  };
  return async (file) => {
    const dir = await app;
    if (!file.startsWith(dir + sep)) return false;
    if (/^root\.[cm]?[jt]sx?$/u.test(file.slice(dir.length + 1))) return true;
    const files = await read();
    return files === undefined ? file.startsWith(join(dir, 'routes') + sep) : files.has(file);
  };
}
