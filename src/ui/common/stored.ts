/**
 * What the catalog keeps in localStorage (`soroe:<key>`). Another version, another catalog on the same
 * address or the user can have written it, so it is read with a model. Needs no DOM.
 */
import type { GenericSchema, InferOutput } from '#vendor/valibot.js';

import { readJson } from '../../shared/model/read';

export function readStored<const S extends GenericSchema>(
  key: string,
  model: S,
): InferOutput<S> | undefined {
  try {
    const json = localStorage.getItem(`soroe:${key}`);
    return json === null ? undefined : readJson(model, json);
  } catch {
    return undefined; // storage is closed to this page
  }
}

export function writeStored(key: string, value: unknown): void {
  try {
    localStorage.setItem(`soroe:${key}`, JSON.stringify(value));
  } catch {
    // Storage is full or disabled (private mode): preferences just won't persist.
  }
}
