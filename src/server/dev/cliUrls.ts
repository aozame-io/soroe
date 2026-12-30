/** The addresses the CLI prints and opens in the browser. */
import { log } from '../../shared/log';

/** Storybook's `--initial-path`: the manager's `?path=`. */
export function withInitialPath(url: string, path: string | undefined): string {
  if (path === undefined || path === '') return url;
  return `${url}?path=${path.startsWith('/') ? path : `/${path}`}`;
}

/** `--preview-only`: the canvas page with its story list, at `--initial-path` when it names a page. */
export function previewOnlyUrl(url: string, path?: string): string {
  const page = /^\/?(?<viewMode>story|docs)\/(?<id>.+)$/u.exec(path ?? '')?.groups;
  const params = new URLSearchParams(
    page === undefined ? {} : { id: page['id'] ?? '', viewMode: page['viewMode'] ?? 'story' },
  );
  params.set('navigator', 'true');
  return `${url}iframe.html?${params.toString()}`;
}

/** The page to open: the manager, or the canvas alone for a preview-only catalog. */
export const pageUrl = (url: string, path: string | undefined, previewOnly: boolean): string =>
  previewOnly ? previewOnlyUrl(url, path) : withInitialPath(url, path);

export function openBrowser(url: string): void {
  const commands: Partial<Record<NodeJS.Platform, string[]>> = {
    darwin: ['open', url],
    // not `cmd /c start`: cmd would read `&` in the address as the start of another command
    win32: ['rundll32', 'url.dll,FileProtocolHandler', url],
  };
  try {
    Bun.spawn(commands[process.platform] ?? ['xdg-open', url], {
      stdout: 'ignore',
      stderr: 'ignore',
    });
  } catch {
    log.warn(`could not open a browser; visit ${url}`);
  }
}
