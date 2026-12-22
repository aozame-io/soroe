/**
 * "Update story" and "Create new story" of the Controls panel (dev server only), as in Storybook:
 * a bar under the controls once an arg changed, which writes the args to the story's file.
 */
import './saveStory.css';
import { STORY_PREPARED } from '../../coreEvents';
import { isRecord } from '../../guards';
import type { Args } from '../../types';
import { t } from '../i18n';
import type { App } from './app';
import { isChanged } from './controls';
import { h, icon, valueOf } from './dom';
import { refEntryOf } from './refs';
import { listen } from './registry';
import { config, state } from './state';
import { notify } from './ui';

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

async function update(app: App): Promise<void> {
  try {
    const { sourceStoryName } = await request(app);
    notify(t('Story saved — Updated story {name}.', { name: sourceStoryName }), MESSAGE_MS);
  } catch (error) {
    notify(t('Failed to save story — {error}', { error: messageOf(error) }), MESSAGE_MS);
  }
}

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** Selects a story once the index has it. */
async function selectWhenIndexed(app: App, id: string): Promise<void> {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (id in state.index.entries) {
      app.select(id);
      return;
    }
    // oxlint-disable-next-line no-await-in-loop -- index が届くのを順に待つ
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });
  }
}

/** What is typed, as an export name: `my story` → `MyStory` (same rule as Storybook). */
function toExportName(typed: string): string {
  const name = typed
    .replace(/^[^a-z]/iu, '')
    .replaceAll(/[^a-z0-9-_ ]/giu, '')
    .replaceAll(/[-_ ]+[a-z0-9]/giu, (match) => match.toUpperCase().replaceAll(/[-_ ]/gu, ''));
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function openDialog(app: App): void {
  const input = h('input', {
    class: 'soroe-input',
    placeholder: t('Story export name'),
    'aria-label': t('Story export name'),
    onInput: (e) => {
      const name = toExportName(valueOf(e));
      if (name !== input.value) input.value = name;
      create.disabled = name === '';
    },
  });
  const create = h('button', { class: 'soroe-btn', type: 'submit', disabled: true }, t('Create'));
  const cancel = h(
    'button',
    { class: 'soroe-btn', type: 'button', onClick: () => dialog.close() },
    t('Cancel'),
  );
  const problem = h('div', { class: 'soroe-error', role: 'alert', hidden: true });
  const submit = async (): Promise<void> => {
    const name = input.value.replaceAll(/[^a-z0-9]/giu, '');
    if (name === '' || create.disabled) return;
    create.disabled = true;
    problem.hidden = true;
    try {
      const saved = await request(app, name);
      dialog.close();
      notify(
        t('Story created — Added story {name} based on {source}.', {
          name: saved.newStoryName,
          source: saved.sourceStoryName,
        }),
        MESSAGE_MS,
      );
      await selectWhenIndexed(app, saved.newStoryId);
    } catch (error) {
      problem.textContent = messageOf(error);
      problem.hidden = false;
    } finally {
      create.disabled = false;
    }
  };
  const form = h(
    'form',
    {
      onSubmit: (e) => {
        e.preventDefault();
        void submit();
      },
    },
    h('h2', null, t('Create new story')),
    h('p', { class: 'soroe-muted' }, t('This will add a new story to your existing stories file.')),
    input,
    problem,
    h('div', { class: 'soroe-dialog-actions' }, cancel, create),
  );
  const dialog = h(
    'dialog',
    { class: 'soroe-dialog', 'aria-label': t('Create new story'), onClose: () => dialog.remove() },
    form,
  );
  document.body.append(dialog);
  dialog.showModal();
  input.focus();
}

/** Whether the selected story has changed args that can be saved. */
function canSave(): boolean {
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

function saveBar(app: App): HTMLElement {
  const run = async (): Promise<void> => {
    save.disabled = true;
    await update(app);
    save.disabled = false;
  };
  const save = h(
    'button',
    {
      class: 'soroe-btn',
      title: t('Save changes to story'),
      onClick: () => void run(),
    },
    icon('check', 16),
    t('Update story'),
  );
  const create = h(
    'button',
    {
      class: 'soroe-btn',
      title: t('Create new story with these settings'),
      onClick: () => openDialog(app),
    },
    icon('added', 16),
    t('Create new story'),
  );
  const reset = h(
    'button',
    {
      class: 'soroe-btn',
      title: t('Reset changes'),
      onClick: () => app.post({ type: 'resetArgs' }),
    },
    icon('reset', 16),
    t('Reset'),
  );
  return h(
    'div',
    { class: 'soroe-save-bar', role: 'group', 'aria-label': t('Save changes') },
    h('span', null, t('You modified this story. Do you want to save your changes?')),
    h('div', { class: 'soroe-save-actions' }, save, create, reset),
  );
}

/** Shows or removes the bar at the end of the Controls panel's view. */
export function syncSaveBar(app: App, view: HTMLElement): void {
  const bar = view.querySelector('.soroe-save-bar');
  if (!canSave()) bar?.remove();
  else if (bar === null) view.append(saveBar(app));
}
