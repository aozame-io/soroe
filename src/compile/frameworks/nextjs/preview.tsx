/** @jsxRuntime automatic */
/** @jsxImportSource react */
/**
 * The Next.js framework's preview annotations (loaded through ./preset.ts before the project's
 * addons and preview, as Storybook's framework annotations are), after Storybook's
 * `@storybook/nextjs-vite` (src/preview.tsx, src/routing/decorator.tsx):
 *
 * - a loader sets up the story's router before its `beforeEach`: the App Router
 *   (`next/navigation`) with `parameters.nextjs.appDirectory`, else the Pages Router
 *   (`next/router`); `headers()` and `cookies()` start empty;
 * - with `appDirectory`, a `redirect()` thrown while rendering goes to the router's `push` /
 *   `replace`, as Next.js's `RedirectBoundary` does;
 * - Next.js's own control-flow errors are not logged, as in Next.js.
 */
import { Component, type ReactNode } from 'react';

import { isRecord } from '../../../shared/guards';
import type { Decorator, HookContext } from '../../../shared/types';
import { clearAsyncComponents } from './asyncComponents';
import { resetHeaders } from './mocks/headers';
import {
  createNavigation,
  getRouter,
  isNextRouterError,
  unmountNavigation,
} from './mocks/navigation';
import { createRouter, unmountRouter } from './mocks/router';

function nextjsParameters(parameters: Record<string, unknown>): Record<string, unknown> {
  const value = parameters['nextjs'];
  return isRecord(value) ? value : {};
}

function record(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

const filter = { installed: false };

/** Next.js keeps its control-flow errors out of the console (next/src/client/app-index.tsx). */
function filterNextErrors(): void {
  if (filter.installed) return;
  filter.installed = true;
  const consoleError = console.error;
  console.error = (...args: unknown[]): void => {
    if (!isNextRouterError(args[0])) consoleError.apply(console, args);
  };
  globalThis.addEventListener('error', (event: ErrorEvent) => {
    if (isNextRouterError(event.error)) event.preventDefault();
  });
}

export const loaders = [
  ({ globals, parameters }: HookContext): void => {
    filterNextErrors();
    const { appDirectory, router, navigation } = nextjsParameters(parameters);
    resetHeaders();
    clearAsyncComponents();
    if (appDirectory === true) {
      unmountRouter();
      createNavigation(record(router), record(navigation));
    } else {
      unmountNavigation();
      createRouter({ locale: globals['locale'], ...record(router) });
    }
  },
];

type Redirect = { url: string; type: 'push' | 'replace' };

/** `NEXT_REDIRECT;<type>;<url>;<status>;` → the redirect, for other errors `undefined`. */
function redirectOf(error: unknown): Redirect | undefined {
  if (!isNextRouterError(error)) return undefined;
  const [code, type, ...rest] = error.digest.split(';');
  if (code !== 'NEXT_REDIRECT') return undefined;
  const url = rest.slice(0, -2).join(';');
  return { url, type: type === 'replace' ? 'replace' : 'push' };
}

type BoundaryProps = { children: ReactNode };

/** Next.js's `RedirectBoundary`: catches `redirect()` and navigates the (mocked) router instead. */
class RedirectBoundary extends Component<BoundaryProps, { redirect: Redirect | undefined }> {
  override state: { redirect: Redirect | undefined } = { redirect: undefined };

  static getDerivedStateFromError(error: unknown): { redirect: Redirect } {
    const redirect = redirectOf(error);
    if (redirect === undefined) throw error;
    return { redirect };
  }

  override componentDidCatch(error: unknown): void {
    const redirect = redirectOf(error);
    if (redirect !== undefined) getRouter()[redirect.type](redirect.url);
  }

  override render(): ReactNode {
    return this.state.redirect === undefined ? this.props.children : null;
  }
}

export const decorators: Decorator[] = [
  (Story, { parameters }) =>
    nextjsParameters(parameters)['appDirectory'] === true ? (
      <RedirectBoundary>
        <Story />
      </RedirectBoundary>
    ) : (
      <Story />
    ),
];
