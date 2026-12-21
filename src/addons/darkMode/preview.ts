/**
 * Dark mode addon (preview): with `parameters.darkMode.stylePreview`, the mode's classes go on
 * `classTarget` in the canvas (the original addon does this from the UI, reaching into the iframe;
 * here the canvas does it itself, so it also works when the canvas is on another origin).
 */
import { isRecord } from '../../guards';
import { addons, currentContext } from '../../previewApi';
import type { Decorator } from '../../types';
import {
  applyClasses,
  DARK_MODE_EVENT_NAME,
  type DarkModeParameters,
  type Mode,
  readStore,
} from './shared';

let mode: Mode | undefined;

function paramsOf(parameters: Record<string, unknown> | undefined): DarkModeParameters {
  const value = parameters?.['darkMode'];
  return isRecord(value) ? value : {};
}

function style(params: DarkModeParameters): void {
  if (params.stylePreview !== true) return;
  const target = document.querySelector(params.classTarget ?? 'body');
  const current = mode ?? readStore().current;
  if (target !== null && current !== undefined) applyClasses(target, current, params);
}

addons.getChannel().on(DARK_MODE_EVENT_NAME, (dark: boolean) => {
  mode = dark ? 'dark' : 'light';
  style(paramsOf(currentContext()?.parameters));
});

const withDarkMode: Decorator = (Story, context) => {
  style(paramsOf(context.parameters));
  return Story();
};

export const decorators = [withDarkMode];
