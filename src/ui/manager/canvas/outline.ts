import type { App } from '../app';
import { globalOf } from '../state';

export function toggleOutline(app: App): void {
  const { value, locked } = globalOf('outline');
  if (!locked) app.setGlobals({ outline: value !== true });
}
