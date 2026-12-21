/** Backgrounds (with grid), outline and viewport tools, in Storybook 9's globals shapes. */
import {
  backgroundGlobal,
  backgroundOptions,
  backgroundsDisabled,
  viewportDisabled,
  viewportGlobal,
  viewportOptions,
} from '../addons';
import { VISION_FILTERS } from '../visionFilters';
import type { App } from './app';
import { h, valueOf } from './dom';
import { globalOf, LOCKED, state } from './state';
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
    { class: 'soroe-select', title: locked ? LOCKED : 'Change the background of the preview' },
    h('span', { class: 'soroe-swatch-dot', style: `background:${swatch}` }),
    h(
      'select',
      {
        'aria-label': 'Background',
        disabled: locked,
        onChange: (e) => {
          const v = valueOf(e);
          set({ value: v === '' ? undefined : v });
        },
      },
      h('option', { value: '' }, 'Background'),
      Object.entries(options).map(([key, b]) =>
        h('option', { value: key, selected: current.value === key }, b.name),
      ),
    ),
  );
  const grid = toolButton(
    'grid',
    locked ? LOCKED : 'Apply a grid to the preview',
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
    locked ? LOCKED : title,
    () => toggleOutline(app),
    value === true,
    locked,
  );
}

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
    { class: 'soroe-select', title: locked ? LOCKED : 'Change the size of the preview' },
    h(
      'select',
      {
        'aria-label': 'Viewport',
        disabled: locked,
        onChange: (e) => {
          const v = valueOf(e);
          set({ value: v === '' ? undefined : v });
        },
      },
      h('option', { value: '', selected: current.value === undefined }, 'Reset viewport'),
      Object.entries(options).map(([key, v]) =>
        h(
          'option',
          { value: key, selected: current.value === key },
          `${v.name} ${v.styles.width}×${v.styles.height}`.replaceAll('px', ''),
        ),
      ),
    ),
  );
  const rotate =
    current.value === undefined
      ? null
      : toolButton(
          'rotate',
          locked ? LOCKED : 'Rotate viewport',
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
      title: locked ? 'Vision filter set by story globals' : 'Change vision filter',
    },
    h(
      'select',
      {
        'aria-label': locked ? 'Vision filter set by story globals' : 'Vision filter',
        disabled: locked,
        onChange: (e) => {
          const v = valueOf(e);
          app.setGlobals({ vision: v === '' ? undefined : v });
        },
      },
      h('option', { value: '', selected: current === undefined }, 'Reset color filter'),
      Object.entries(VISION_FILTERS).map(([key, f]) =>
        h('option', { value: key, selected: current === key, title: f.description ?? '' }, f.label),
      ),
    ),
  );
}
