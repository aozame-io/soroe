/**
 * What `server` and `build` of the Vite config mean for the catalog. Storybook's Vite builder runs
 * Vite inside its own server, where `server.proxy` and `server.headers` apply and the port, the host
 * and HTTPS do not: the catalog has those of its own (the app's port is taken by the app).
 */
import { isRecord, stringOr } from '../../shared/guards';
import { log } from '../../shared/log';
import type { ProxyRule } from './devProxy';
import type { ViteProject } from './types';

const record = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});

/** Options of http-proxy that need its own objects, which do not exist here. */
const UNSUPPORTED = ['configure', 'bypass', 'selfHandleResponse', 'agent', 'forward'];

function toRule(context: string, value: unknown): ProxyRule | undefined {
  const options = typeof value === 'string' ? { target: value } : record(value);
  const target = options['target'] instanceof URL ? options['target'].href : options['target'];
  if (typeof target !== 'string') {
    log.warn(`server.proxy[${JSON.stringify(context)}] has no target URL: left out`);
    return undefined;
  }
  const unsupported = UNSUPPORTED.filter((name) => options[name] !== undefined);
  if (unsupported.length > 0)
    log.warn(
      `server.proxy[${JSON.stringify(context)}]: ${unsupported.join(', ')} needs Vite's own proxy and is ignored`,
    );
  const expression = context.startsWith('^') ? new RegExp(context, 'u') : undefined;
  const { rewrite } = options;
  return {
    // As in Vite: a key that starts with ^ is an expression, any other the start of the path
    matches: (path) => expression?.test(path) ?? path.startsWith(context),
    target,
    changeOrigin: options['changeOrigin'] === true,
    rewrite: (path) => {
      const rewritten: unknown =
        typeof rewrite === 'function' ? Reflect.apply(rewrite, undefined, [path]) : path;
      return stringOr(rewritten, path);
    },
    headers: headersOf(options['headers']),
    secure: options['secure'] !== false,
    ws: options['ws'] === true || /^wss?:/u.test(target),
  };
}

function headersOf(value: unknown): Record<string, string> {
  return Object.fromEntries(
    Object.entries(record(value)).flatMap(([name, header]): [string, string][] => {
      if (Array.isArray(header)) return [[name, header.map(String).join(', ')]];
      return typeof header === 'string' || typeof header === 'number'
        ? [[name, String(header)]]
        : [];
    }),
  );
}

/** `server.proxy` as rules for the dev server, in the order of the config. */
export function proxyRules(vite: ViteProject | undefined): ProxyRule[] {
  const { proxy } = record(vite?.resolved['server']);
  return Object.entries(record(proxy)).flatMap(([context, value]) => toRule(context, value) ?? []);
}

/** `server.headers`: sent with the dev server's pages and static files. */
export const serverHeaders = (vite: ViteProject | undefined): Record<string, string> =>
  headersOf(record(vite?.resolved['server'])['headers']);

/** `build.sourcemap` and `build.minify` for `soroe build`; nothing where the config says nothing. */
export function buildOptions(
  vite: ViteProject | undefined,
): Pick<Bun.BuildConfig, 'sourcemap' | 'minify'> {
  if (vite === undefined) return {};
  const { sourcemap } = record(vite.resolved['build']);
  const maps: Record<string, 'linked' | 'inline' | 'external' | undefined> = {
    true: 'linked',
    inline: 'inline',
    hidden: 'external',
  };
  const kind = maps[String(sourcemap)];
  return {
    ...(kind === undefined ? {} : { sourcemap: kind }),
    ...(vite.minify ? {} : { minify: false }),
  };
}
