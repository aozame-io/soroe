/** Backgrounds (with grid), outline and viewport tools, in Storybook 9's globals shapes. */
import {
  backgroundGlobal,
  backgroundOptions,
  backgroundsDisabled,
  viewportDisabled,
  viewportGlobal,
  MINIMAL_VIEWPORTS,
  viewportOptions,
  type Viewport,
} from '../addons';
import { t } from '../i18n';
import { VISION_FILTERS } from '../visionFilters';
import type { App } from './app';
import { h, icon } from './dom';
import { globalOf, state } from './state';
import { toolSelect } from './toolSelect';
import { toolButton } from './widgets';

type Item = HTMLElement | null;

/** `globals.backgrounds = { value, grid }`, options from `parameters.backgrounds.options`. */
export function backgroundTools(app: App): Item[] {
  if (backgroundsDisabled(state.parameters)) return [];
  const options = backgroundOptions(state.parameters);
  const { value: raw, locked } = globalOf('backgrounds');
  const current = backgroundGlobal({ backgrounds: raw });
  const set = (patch: { value?: string | undefined; grid?: boolean }): void => {
    app.setGlobals({ backgrounds: { ...current, ...patch } });
  };
  const swatch =
    current.value === undefined ? 'transparent' : (options[current.value]?.value ?? 'transparent');
  const picker = toolSelect({
    label: t('Background'),
    title: locked ? t('Set by this story (globals)') : t('Change the background of the preview'),
    prefix: h('span', { class: 'soroe-swatch-dot', style: `background:${swatch}` }),
    items: [
      { value: '', title: t('Reset background') },
      ...Object.entries(options).map(([value, b]) => ({ value, title: b.name })),
    ],
    value: current.value,
    disabled: locked,
    onChange: (v) => {
      set({ value: v === '' ? undefined : v });
    },
  });
  const grid = toolButton(
    'grid',
    locked ? t('Set by this story (globals)') : t('Apply a grid to the preview'),
    () => set({ grid: !current.grid }),
    current.grid,
    locked,
  );
  return [picker, grid];
}

export function toggleOutline(app: App): void {
  const { value, locked } = globalOf('outline');
  if (!locked) app.setGlobals({ outline: value !== true });
}

export function outlineTool(app: App, title: string): HTMLElement {
  const { value, locked } = globalOf('outline');
  return toolButton(
    'outline',
    locked ? t('Set by this story (globals)') : title,
    () => toggleOutline(app),
    value === true,
    locked,
  );
}

/** A viewport's name: Soroe's own ones in the UI's language, the project's as written. */
const nameOf = (key: string, v: Viewport): string =>
  v === MINIMAL_VIEWPORTS[key]
    ? ({
        mobile1: t('Small mobile'),
        mobile2: t('Large mobile'),
        tablet: t('Tablet'),
        desktop: t('Desktop'),
      }[key] ?? v.name)
    : v.name;

/** `globals.viewport = { value, isRotated }`, options from `parameters.viewport.options`. */
export function viewportTools(app: App): Item[] {
  if (viewportDisabled(state.parameters)) return [];
  const options = viewportOptions(state.parameters);
  const { value: raw, locked } = globalOf('viewport');
  const current = viewportGlobal({ viewport: raw });
  const set = (patch: { value?: string | undefined; isRotated?: boolean }): void => {
    app.setGlobals({ viewport: { ...current, ...patch } });
  };
  const select = toolSelect({
    label: t('Viewport'),
    title: locked ? t('Set by this story (globals)') : t('Change the size of the preview'),
    prefix: icon('viewport'),
    items: [
      { value: '', title: t('Reset viewport') },
      ...Object.entries(options).map(([value, v]) => ({
        value,
        title: `${nameOf(value, v)} ${v.styles.width}×${v.styles.height}`.replaceAll('px', ''),
      })),
    ],
    value: current.value,
    disabled: locked,
    onChange: (v) => {
      set({ value: v === '' ? undefined : v });
    },
  });
  const rotate =
    current.value === undefined
      ? null
      : toolButton(
          'rotate',
          locked ? t('Set by this story (globals)') : t('Rotate viewport'),
          () => set({ isRotated: !current.isRotated }),
          current.isRotated,
          locked,
        );
  return [select, rotate];
}

/** Storybook a11y addon's vision simulator: `globals.vision`, a filter on the story. */
export function visionTool(app: App): HTMLElement {
  const { value, locked } = globalOf('vision');
  const current = typeof value === 'string' ? value : undefined;
  return toolSelect({
    label: locked ? t('Vision filter set by story globals') : t('Vision filter'),
    title: locked ? t('Vision filter set by story globals') : t('Change vision filter'),
    prefix: icon('eye'),
    items: [
      { value: '', title: t('Reset color filter') },
      ...Object.entries(VISION_FILTERS).map(([key, f]) => ({
        value: key,
        title: t(f.label),
        description: f.description === undefined ? undefined : t(f.description),
      })),
    ],
    value: current,
    disabled: locked,
    onChange: (v) => {
      app.setGlobals({ vision: v === '' ? undefined : v });
    },
  });
}
