/**
 * Dark mode addon (preview): with `parameters.darkMode.stylePreview`, the mode's classes go on
 * `classTarget` in the canvas (the original addon does this from the UI, reaching into the iframe;
 * here the canvas does it itself, so it also works when the canvas is on another origin).
 */
import { UPDATE_GLOBALS } from '../../../coreEvents';
import { addons, currentContext, emit } from '../../../previewApi';
import { isRecord } from '../../../shared/guards';
import type { Decorator, StoryContext } from '../../../shared/types';
import { darkenCanvas } from './canvas';
import {
  applyClasses,
  canvasMode,
  currentMode,
  DARK_MODE_EVENT_NAME,
  type DarkModeParameters,
  type Mode,
  readStore,
} from './shared';

let mode: Mode | undefined;
/** The mode the stories were last drawn in. */
let drawn: Mode | undefined;
/** Parameters of the last story drawn: a docs page has no current story when the mode changes. */
let lastParameters: Record<string, unknown> | undefined;

function paramsOf(parameters: Record<string, unknown> | undefined): DarkModeParameters {
  const value = parameters?.['darkMode'];
  return isRecord(value) ? value : {};
}

function style(params: DarkModeParameters, context?: StoryContext): void {
  if (params.stylePreview !== true) return;
  const target = document.querySelector(params.classTarget ?? 'body');
  if (target === null) return;
  const { canvas, current } = readStore();
  const wanted = mode ?? canvas ?? current ?? params.current ?? currentMode();
  applyClasses(target, wanted, params);
  if (context !== undefined) darkenCanvas(context, wanted === 'dark');
}

addons.getChannel().on(DARK_MODE_EVENT_NAME, (dark: boolean) => {
  mode = dark ? 'dark' : 'light';
  const shown = currentContext();
  style(paramsOf(shown?.parameters ?? lastParameters), shown);
  // The hooks of a story draw it again, but not on a docs page: changed globals draw the page again
  if (shown === undefined && drawn !== undefined && drawn !== mode) {
    drawn = mode;
    emit(UPDATE_GLOBALS, { globals: {} });
  }
});

const withDarkMode: Decorator = (Story, context) => {
  lastParameters = context.parameters;
  drawn = canvasMode();
  style(paramsOf(lastParameters), context);
  return Story();
};

export const decorators = [withDarkMode];
