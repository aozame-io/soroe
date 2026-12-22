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
import { h, valueOf } from './dom';
import { globalOf, state } from './state';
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
  const picker = h(
    'label',
    {
      class: 'soroe-select',
      title: locked ? t('Set by this story (globals)') : t('Change the background of the preview'),
    },
    h('span', { class: 'soroe-swatch-dot', style: `background:${swatch}` }),
    h(
      'select',
      {
        'aria-label': t('Background'),
        disabled: locked,
        onChange: (e) => {
          const v = valueOf(e);
          set({ value: v === '' ? undefined : v });
        },
      },
      h('option', { value: '' }, t('Background')),
      Object.entries(options).map(([key, b]) =>
        h('option', { value: key, selected: current.value === key }, b.name),
      ),
    ),
  );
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
  const select = h(
    'label',
    {
      class: 'soroe-select',
      title: locked ? t('Set by this story (globals)') : t('Change the size of the preview'),
    },
    h(
      'select',
      {
        'aria-label': t('Viewport'),
        disabled: locked,
        onChange: (e) => {
          const v = valueOf(e);
          set({ value: v === '' ? undefined : v });
        },
      },
      h('option', { value: '', selected: current.value === undefined }, t('Reset viewport')),
      Object.entries(options).map(([key, v]) =>
        h(
          'option',
          { value: key, selected: current.value === key },
          `${nameOf(key, v)} ${v.styles.width}×${v.styles.height}`.replaceAll('px', ''),
        ),
      ),
    ),
  );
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
  return h(
    'label',
    {
      class: 'soroe-select',
      title: locked ? t('Vision filter set by story globals') : t('Change vision filter'),
    },
    h(
      'select',
      {
        'aria-label': locked ? t('Vision filter set by story globals') : t('Vision filter'),
        disabled: locked,
        onChange: (e) => {
          const v = valueOf(e);
          app.setGlobals({ vision: v === '' ? undefined : v });
        },
      },
      h('option', { value: '', selected: current === undefined }, t('Reset color filter')),
      Object.entries(VISION_FILTERS).map(([key, f]) =>
        h(
          'option',
          {
            value: key,
            selected: current === key,
            title: f.description === undefined ? '' : t(f.description),
          },
          t(f.label),
        ),
      ),
    ),
  );
}
