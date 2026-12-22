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
  currentMode,
  DARK_MODE_EVENT_NAME,
  type DarkModeParameters,
  type Mode,
  readStore,
} from './shared';

let mode: Mode | undefined;
/** Parameters of the last story drawn: a docs page has no current story when the mode changes. */
let lastParameters: Record<string, unknown> | undefined;

function paramsOf(parameters: Record<string, unknown> | undefined): DarkModeParameters {
  const value = parameters?.['darkMode'];
  return isRecord(value) ? value : {};
}

function style(params: DarkModeParameters): void {
  if (params.stylePreview !== true) return;
  const target = document.querySelector(params.classTarget ?? 'body');
  if (target === null) return;
  const { canvas, current } = readStore();
  applyClasses(target, mode ?? canvas ?? current ?? params.current ?? currentMode(), params);
}

addons.getChannel().on(DARK_MODE_EVENT_NAME, (dark: boolean) => {
  mode = dark ? 'dark' : 'light';
  style(paramsOf(currentContext()?.parameters ?? lastParameters));
});

const withDarkMode: Decorator = (Story, context) => {
  lastParameters = context.parameters;
  style(paramsOf(lastParameters));
  return Story();
};

export const decorators = [withDarkMode];
