/**
 * What the dev server does when files of the project change (./server.ts): the changed files are
 * gathered for a moment, then the config (when it changed), the manager (when its files changed)
 * and the story index are made anew, and the open pages are told.
 */
import { relative } from 'node:path';

import { buildIndex } from '../../compile/indexer/indexer';
import { refreshResources } from '../../compile/styles/angularResources';
import { refreshStyles } from '../../compile/styles/dev';
import { refreshVite } from '../../compile/vite';
import { proxyRules } from '../../compile/vite/serverOptions';
import { log } from '../../shared/log';
import { publishedIndex } from '../../shared/options/catalogFormat';
import { invalidateManager, writePreviewEntry } from '../build/builder';
import { VERSION } from '../build/version';
import { addonManagers } from '../config/addonEntries';
import { tellNotes } from '../config/configFile';
import type { ResolvedConfig } from '../config/resolvedConfig';
import type { DevManager } from './devPages';
import { logIndexUpdate, type openSockets } from './serverParts';

type Built = Awaited<ReturnType<typeof buildIndex>>;

/** What the dev server serves now. The routes read it on every request; a rebuild replaces its parts. */
export type DevState = {
  config: ResolvedConfig;
  index: Built['index'];
  indexJson: string;
  /** The story files of the preview entry. */
  files: Built['files'];
  indexErrors: Built['errors'];
  indexNotes: Built['notes'];
  /** The proxy rules of the project's Vite config. */
  rules: ReturnType<typeof proxyRules>;
  /** Set while files changed and the index is not rebuilt yet. */
  pending: PromiseWithResolvers<undefined> | undefined;
};

/** The parts of the dev server that a change reaches. */
type Parts = {
  /** Reads the config anew. */
  loadConfig: () => Promise<ResolvedConfig>;
  manager: Pick<DevManager, 'refresh' | 'rebuild'>;
  manifests: { invalidate: () => void };
  review: { filesChanged: () => void };
  changes: { schedule: () => void };
  tests: { filesChanged: (files: string[]) => Promise<unknown> };
  broadcast: ReturnType<typeof openSockets>['broadcast'];
};

/** How long changes are gathered before one rebuild (editors write a file in several steps). */
const GATHER_MS = 25;

export function rebuilder(state: DevState, parts: Parts) {
  const { manager, manifests, review, changes, tests, broadcast } = parts;
  let changed = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const waiters: (() => void)[] = [];

  /** The config file changed: everything that was made from the config is made anew. */
  const reloadConfig = async (): Promise<void> => {
    const before = JSON.stringify(state.config.mocks);
    state.config = await parts.loadConfig();
    tellNotes(state.config);
    state.rules = proxyRules(state.config.vite);
    if (JSON.stringify(state.config.mocks) !== before)
      log.warn('mocks changed: restart the dev server');
    manager.refresh(state.config);
    // The addon list may have changed: regenerate the preview entry so Bun hot-reloads it.
    await writePreviewEntry(state.config, state.files);
    log.info('config reloaded');
  };

  /** Builds the index anew and tells the open pages what changed. */
  const reindex = async (batch: string[]): Promise<void> => {
    const startedAt = performance.now();
    const res = await buildIndex(state.config);
    const nextJson = publishedIndex(res.index, VERSION);
    const indexChanged = nextJson !== state.indexJson;
    state.indexJson = nextJson;
    state.index = res.index;
    state.indexErrors = res.errors;
    // Only what is new: the rest was told when it was written
    tellNotes({ notes: res.notes.filter((text) => !state.indexNotes.includes(text)) });
    state.indexNotes = res.notes;
    if (res.files.join('\n') !== state.files.join('\n') || batch.some((f) => f.endsWith('.mdx'))) {
      state.files = res.files;
      // Bun's dev server watches the entry too, so new/removed story files hot-reload the preview.
      await writePreviewEntry(state.config, state.files);
    }
    if (state.indexErrors.length > 0) {
      log.error(state.indexErrors.join('\n'));
      broadcast({ type: 'error', errors: state.indexErrors });
      return;
    }
    const changedFiles = batch.map((f) => relative(state.config.root, f));
    if (indexChanged) logIndexUpdate(changedFiles, performance.now() - startedAt);
    broadcast({ type: 'index', indexChanged, files: changedFiles });
    void tests.filesChanged(batch);
  };

  const flush = async (): Promise<void> => {
    const batch = [...changed];
    manifests.invalidate();
    review.filesChanged();
    changes.schedule();
    changed = new Set();
    // CSS made from a changed file (a Sass partial, a component Tailwind read class names from)
    const made = [
      refreshStyles(state.config.root, batch),
      refreshResources(state.config.root, batch),
    ];
    await Promise.all([...made, refreshVite(state.config, batch)]);
    const managerFiles = new Set([
      state.config.manager,
      ...state.config.addons.flatMap((a) => a.managerEntries),
    ]);
    const managerKey = (): string =>
      [state.config.managerMode, ...addonManagers(state.config)].join('\0');
    const managerBefore = managerKey();
    if (state.config.configFile !== undefined && batch.includes(state.config.configFile))
      await reloadConfig();
    // The manager is not hot-reloaded: rebuild it and have the open pages reload.
    if (managerKey() !== managerBefore || batch.some((f) => managerFiles.has(f))) {
      invalidateManager();
      await manager.rebuild(state.config);
      broadcast({ type: 'reload' });
    }
    await reindex(batch);
  };

  const runFlush = async (): Promise<void> => {
    const rebuilt = state.pending;
    state.pending = undefined;
    try {
      await flush();
    } catch (error) {
      log.error(String(error));
    } finally {
      rebuilt?.resolve(undefined);
      waiters.splice(0).forEach((fn) => {
        fn();
      });
    }
  };

  return {
    /** A file of the project (absolute path) changed. */
    fileChanged(file: string): void {
      changed.add(file);
      // Index requests made from now on wait for this rebuild.
      state.pending ??= Promise.withResolvers<undefined>();
      clearTimeout(timer);
      timer = setTimeout(() => void runFlush(), GATHER_MS);
    },
    /** Resolves after the next rebuild finishes. */
    async next(): Promise<void> {
      const next = Promise.withResolvers<undefined>();
      waiters.push(() => next.resolve(undefined));
      await next.promise;
    },
    close(): void {
      clearTimeout(timer);
    },
  };
}
