/**
 * Writes the args of the Controls panel to the story's file, for "Update story" and "Create new
 * story" (./saveBar.tsx), as in Storybook. Dev server only.
 */
import { STORY_PREPARED } from '../../../coreEvents';
import { isRecord } from '../../../guards';
import type { Args } from '../../../types';
import { isChanged } from '../../controls/controls';
import { t } from '../../i18n';
import type { App } from '../app';
import { listen } from '../registry';
import { refEntryOf } from '../sidebar/refs';
import { config, state } from '../state';
import { notify, panelTabs } from '../ui';

const ENDPOINT = '/__soroe/save-story';
/** How long the messages stay, and how long the canvas may take to show the saved file (Storybook's values). */
const MESSAGE_MS = 8000;
const RENDER_MS = 3000;

/** The preview sends markers for what cannot leave it (`client/serialize.ts`), and cuts long lists. */
function isWritable(value: unknown): boolean {
  if (Array.isArray(value)) return value.length < 100 && value.every((v) => isWritable(v));
  if (value instanceof RegExp || value === '[Circular]' || value === '[…]') return false;
  if (!isRecord(value) || value instanceof Date) return true;
  if ('__fn' in value || '__element' in value || '__event' in value) return false;
  const values = Object.values(value);
  return values.length < 100 && values.every((v) => isWritable(v));
}

/** `Date`s travel as `{ __date }`, so that the server writes `new Date(…)`. */
function encode(value: unknown): unknown {
  if (value instanceof Date)
    return Number.isNaN(value.getTime()) ? null : { __date: value.toISOString() };
  if (Array.isArray(value)) return value.map((v) => encode(v));
  return isRecord(value)
    ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, encode(v)]))
    : value;
}

const encodeArgs = (args: [string, unknown][]): Args =>
  Object.fromEntries(args.map(([k, v]) => [k, encode(v)]));

type Saved = { sourceStoryName: string; newStoryName: string; newStoryId: string };

async function request(app: App, name?: string): Promise<Saved> {
  const csfId = state.selectedId;
  const args = Object.entries(state.args).filter(([, v]) => v !== undefined);
  const changed = args.filter(([k, v]) => isChanged(v, state.initialArgs[k]));
  const lost = changed.find(([, v]) => !isWritable(v));
  if (lost !== undefined)
    throw new Error(
      t('Cannot save arg "{name}": its value cannot be written as code.', { name: lost[0] }),
    );
  const unchanged = args.filter(([k, v]) => !isChanged(v, state.initialArgs[k]) && isWritable(v));
  const body = { csfId, args: encodeArgs(changed), name };
  const shown = nextPrepared(csfId);
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(
        name === undefined ? body : { ...body, unchanged: encodeArgs(unchanged) },
      ),
    });
    const answer: unknown = await res.json().catch(() => undefined);
    const payload = isRecord(answer) ? answer['payload'] : undefined;
    if (!isRecord(payload)) {
      const reported = isRecord(answer) ? answer['error'] : undefined;
      throw new Error(typeof reported === 'string' ? reported : `HTTP ${res.status}`);
    }
    // The file is hot-reloaded first: resetting the args earlier would flash the old values
    await shown.done;
    if (state.selectedId === csfId) app.post({ type: 'resetArgs' });
    return {
      sourceStoryName: String(payload['sourceStoryName']),
      newStoryName: String(payload['newStoryName']),
      newStoryId: String(payload['newStoryId']),
    };
  } finally {
    shown.stop();
  }
}

/** Resolves when the preview prepares the story again, or after a while. */
function nextPrepared(id: string | undefined): { done: Promise<void>; stop: () => void } {
  const { promise, resolve } = Promise.withResolvers<undefined>();
  const off = listen(STORY_PREPARED, (data) => {
    if (isRecord(data) && data['id'] === id) resolve(undefined);
  });
  const timer = setTimeout(() => resolve(undefined), RENDER_MS);
  return {
    done: promise,
    stop: () => {
      off();
      clearTimeout(timer);
    },
  };
}

/** Saves the changed args in the story, and says how it went. */
export async function updateStory(app: App): Promise<void> {
  try {
    const { sourceStoryName } = await request(app);
    notify(t('Story saved — Updated story {name}.', { name: sourceStoryName }), MESSAGE_MS);
  } catch (error) {
    notify(t('Failed to save story — {error}', { error: messageOf(error) }), MESSAGE_MS);
  }
}

export const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** Selects a story once the index has it. */
async function selectWhenIndexed(app: App, id: string): Promise<void> {
  // oxlint-disable-next-line no-restricted-syntax -- index が届くのを順に待つ
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (id in state.index.entries) {
      app.select(id);
      return;
    }
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });
  }
}

/** Adds a story with the args to the file, says so and opens it. Throws when the server refuses. */
export async function createStory(app: App, name: string, onCreated: () => void): Promise<void> {
  const saved = await request(app, name);
  onCreated();
  // The dialog gives the focus back to its button, which is gone if the canvas showed the saved file first
  if (document.activeElement === document.body) focusPanelTab();
  notify(
    t('Story created — Added story {name} based on {source}.', {
      name: saved.newStoryName,
      source: saved.sourceStoryName,
    }),
    MESSAGE_MS,
  );
  await selectWhenIndexed(app, saved.newStoryId);
}

/** Puts the focus on the open tab of the panel: the place that stays when the save bar goes away. */
export function focusPanelTab(): void {
  panelTabs.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
}

/** What is typed, as an export name: `my story` → `MyStory` (same rule as Storybook). */
export function toExportName(typed: string): string {
  const name = typed
    .replace(/^[^a-z]/iu, '')
    .replaceAll(/[^a-z0-9-_ ]/giu, '')
    .replaceAll(/[-_ ]+[a-z0-9]/giu, (match) => match.toUpperCase().replaceAll(/[-_ ]/gu, ''));
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** Whether the selected story has changed args that can be saved. */
export function canSave(): boolean {
  const { selectedId: id, parameters } = state;
  if (!config.dev || id === undefined || refEntryOf(id) !== undefined) return false;
  const entry = state.index.entries[id];
  if (entry?.type !== 'story' || entry.subtype === 'test') return false;
  const options = parameters['controls'];
  if (isRecord(options) && options['disableSaveFromUI'] === true) return false;
  if (!Object.values(state.argTypes).some((at) => at.control !== undefined && at.control !== false))
    return false;
  const keys = new Set([...Object.keys(state.args), ...Object.keys(state.initialArgs)]);
  return [...keys].some((k) => isChanged(state.args[k], state.initialArgs[k]));
}
