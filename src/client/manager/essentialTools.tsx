/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** Backgrounds (with grid), outline and viewport tools, in Storybook 9's globals shapes. */
import { Icon, ToolButton, ToolSelect } from '#ui/jsx';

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
import { toggleOutline } from './outline';
import { globalOf, state } from './state';

import s from './tools.module.css';

/** `globals.backgrounds = { value, grid }`, options from `parameters.backgrounds.options`. */
export function BackgroundTools({ app }: { app: App }) {
  if (backgroundsDisabled(state.parameters)) return null;
  const options = backgroundOptions(state.parameters);
  const { value: raw, locked } = globalOf('backgrounds');
  const current = backgroundGlobal({ backgrounds: raw });
  const set = (patch: { value?: string | undefined; grid?: boolean }): void => {
    app.setGlobals({ backgrounds: { ...current, ...patch } });
  };
  const swatch =
    current.value === undefined ? 'transparent' : (options[current.value]?.value ?? 'transparent');
  return (
    <>
      <ToolSelect
        label={t('Background')}
        title={
          locked ? t('Set by this story (globals)') : t('Change the background of the preview')
        }
        prefix={<span class={s['swatch-dot']} style={{ background: swatch }} />}
        items={[
          { value: '', title: t('Reset background') },
          ...Object.entries(options).map(([value, b]) => ({ value, title: b.name })),
        ]}
        value={current.value}
        disabled={locked}
        onChange={(v) => set({ value: v === '' ? undefined : v })}
      />
      <ToolButton
        icon="grid"
        label={locked ? t('Set by this story (globals)') : t('Apply a grid to the preview')}
        onClick={() => set({ grid: !current.grid })}
        active={current.grid}
        disabled={locked}
      />
    </>
  );
}

export function OutlineTool({ app }: { app: App }) {
  const { value, locked } = globalOf('outline');
  return (
    <ToolButton
      icon="outline"
      label={
        locked ? t('Set by this story (globals)') : `${t('Apply outlines to the preview')} [alt O]`
      }
      onClick={() => toggleOutline(app)}
      active={value === true}
      disabled={locked}
    />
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
export function ViewportTools({ app }: { app: App }) {
  if (viewportDisabled(state.parameters)) return null;
  const options = viewportOptions(state.parameters);
  const { value: raw, locked } = globalOf('viewport');
  const current = viewportGlobal({ viewport: raw });
  const set = (patch: { value?: string | undefined; isRotated?: boolean }): void => {
    app.setGlobals({ viewport: { ...current, ...patch } });
  };
  return (
    <>
      <ToolSelect
        label={t('Viewport')}
        title={locked ? t('Set by this story (globals)') : t('Change the size of the preview')}
        prefix={<Icon name="viewport" />}
        items={[
          { value: '', title: t('Reset viewport') },
          ...Object.entries(options).map(([value, v]) => ({
            value,
            title: `${nameOf(value, v)} ${v.styles.width}×${v.styles.height}`.replaceAll('px', ''),
          })),
        ]}
        value={current.value}
        disabled={locked}
        onChange={(v) => set({ value: v === '' ? undefined : v })}
      />
      {current.value === undefined ? null : (
        <ToolButton
          icon="rotate"
          label={locked ? t('Set by this story (globals)') : t('Rotate viewport')}
          onClick={() => set({ isRotated: !current.isRotated })}
          active={current.isRotated}
          disabled={locked}
        />
      )}
    </>
  );
}

/** Storybook a11y addon's vision simulator: `globals.vision`, a filter on the story. */
export function VisionTool({ app }: { app: App }) {
  const { value, locked } = globalOf('vision');
  const current = typeof value === 'string' ? value : undefined;
  return (
    <ToolSelect
      label={locked ? t('Vision filter set by story globals') : t('Vision filter')}
      title={locked ? t('Vision filter set by story globals') : t('Change vision filter')}
      prefix={<Icon name="eye" />}
      items={[
        { value: '', title: t('Reset color filter') },
        ...Object.entries(VISION_FILTERS).map(([key, f]) => ({
          value: key,
          title: t(f.label),
          description: f.description === undefined ? undefined : t(f.description),
        })),
      ]}
      value={current}
      disabled={locked}
      onChange={(v) => app.setGlobals({ vision: v === '' ? undefined : v })}
    />
  );
}
