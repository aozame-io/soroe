/**
 * "Open in editor" (dev server only), as Storybook's: the server opens the story file in the user's
 * editor (`Bun.openInEditor`: `$VISUAL` / `$EDITOR`, or `[debug] editor` in bunfig.toml).
 */
import { nullable, object } from '#vendor/valibot.js';

import { ShownDescription } from '../../shared/model/names';
import { readBody } from '../../shared/model/read';
import { t } from '../common/i18n';
import { refEntryOf } from './sidebar/refs';
import { config, state } from './state';
import { notify } from './ui';

const OPEN_IN_EDITOR_ENDPOINT = '/__soroe/open-in-editor';
/** `null`: the editor was asked to open the file. */
const Answer = object({ error: nullable(ShownDescription) });

export type OpenInEditorPayload = { file: string; line?: number; column?: number };
export type OpenInEditorResult = OpenInEditorPayload & { error: string | null };

async function request(payload: OpenInEditorPayload): Promise<string | null> {
  try {
    const res = await fetch(OPEN_IN_EDITOR_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const answer = await readBody(Answer, res);
    if (typeof answer?.error === 'string') return answer.error;
    return res.ok ? null : `HTTP ${res.status}`;
  } catch (error) {
    return String(error);
  }
}

export async function openInEditor(payload: OpenInEditorPayload): Promise<OpenInEditorResult> {
  const error = await request(payload);
  if (error !== null) notify(t('Failed to open in editor — {error}', { error }));
  return { ...payload, error };
}

/** The file of the selected entry, when it can be opened: dev server, not a composed catalog. */
export function selectedFile(): string | undefined {
  const id = state.selectedId;
  if (!config.dev || id === undefined || refEntryOf(id) !== undefined) return undefined;
  return state.index.entries[id]?.importPath;
}

export function openSelectedInEditor(): void {
  const file = selectedFile();
  if (file !== undefined) void openInEditor({ file });
}
