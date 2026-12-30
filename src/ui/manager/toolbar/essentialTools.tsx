/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** Backgrounds (with grid), outline and viewport tools, in Storybook 9's globals shapes. */
import { EyeIcon, GridIcon, ImageIcon, SmartphoneIcon, SquareDashedIcon } from '#ui/icons';
import { ToolButton, ToolSelect } from '#ui/jsx';

import {
  type Background,
  backgroundGlobal,
  backgroundOptions,
  backgroundsDisabled,
  DEFAULT_BACKGROUNDS,
  viewportDisabled,
  viewportGlobal,
  MINIMAL_VIEWPORTS,
  viewportOptions,
  viewportSize,
  type Viewport,
} from '../../../shared/viewport/options';
import { t } from '../../common/i18n';
import { VISION_FILTERS } from '../../common/visionFilters';
import type { App } from '../app';
import { toggleOutline } from '../canvas/outline';
import { freeSize } from '../canvas/viewportResize';
import { Icon } from '../icon';
import { globalOf, state } from '../state';
import { notOnDocs, onDocsPage } from '../storyOnly';

import s from './tools.module.css';

/** Soroe's own two by their color, as "dark" reads like a dark mode; the project's as written. */
function colorName(background: Background): string {
  if (background === DEFAULT_BACKGROUNDS['light']) return t('Light gray');
  if (background === DEFAULT_BACKGROUNDS['dark']) return t('Dark gray');
  return background.name;
}

/** `globals.backgrounds = { value, grid }`, options from `parameters.backgrounds.options`. */
export function BackgroundTools({ app }: { app: App }) {
  if (backgroundsDisabled(state.parameters)) return null;
  const options = backgroundOptions(state.parameters);
  const { value: raw, locked } = globalOf('backgrounds');
  const current = backgroundGlobal({ backgrounds: raw });
  const set = (patch: { value?: string | undefined; grid?: boolean }): void => {
    app.setGlobals({ backgrounds: { ...current, ...patch } });
  };
  const color = current.value === undefined ? undefined : options[current.value]?.value;
  return (
    <>
      <ToolSelect
        label={t('Background color')}
        title={locked ? t('Set by this story (globals)') : t('Change the color behind the story')}
        prefix={
          color === undefined ? (
            <Icon name={ImageIcon} size="l" />
          ) : (
            <span class={s['swatch-dot']} style={{ background: color }} />
          )
        }
        iconOnly
        items={[
          { value: '', title: t('Reset background') },
          ...Object.entries(options).map(([value, b]) => ({ value, title: colorName(b) })),
        ]}
        value={current.value}
        disabled={locked}
        onChange={(v) => set({ value: v === '' ? undefined : v })}
      />
      <ToolButton
        icon={<GridIcon />}
        label={locked ? t('Set by this story (globals)') : t('Apply a grid to the preview')}
        onClick={() => set({ grid: !current.grid })}
        pressed={current.grid}
        disabled={locked}
      />
    </>
  );
}

export function OutlineTool({ app }: { app: App }) {
  const { value, locked } = globalOf('outline');
  return (
    <ToolButton
      icon={<SquareDashedIcon />}
      label={
        locked ? t('Set by this story (globals)') : `${t('Apply outlines to the preview')} [alt O]`
      }
      onClick={() => toggleOutline(app)}
      pressed={value === true}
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

/** A heading of the list: Soroe's own ones in the UI's language, the project's as written. */
function groupOf({ group }: Viewport): string | undefined {
  const own: Record<string, string> = {
    'Android phones': t('Android phones'),
    Foldables: t('Foldables'),
    'Other tablets': t('Other tablets'),
    Laptops: t('Laptops'),
    Monitors: t('Monitors'),
  };
  return group === undefined ? undefined : (own[group] ?? group);
}

const dimensions = (width: string, height: string): string =>
  `${width}×${height}`.replaceAll('px', '');

/** The item that starts a size of one's own; while there is one, its value stands here. */
const FREE = 'free';

/**
 * `globals.viewport = { value, isRotated }`, options from `parameters.viewport.options`. The size
 * itself is changed next to the preview (./viewportFrame.tsx).
 */
export function ViewportTools({ app }: { app: App }) {
  if (viewportDisabled(state.parameters)) return null;
  const options = viewportOptions(state.parameters);
  const { value: raw, locked } = globalOf('viewport');
  const { value, isRotated } = viewportGlobal({ viewport: raw });
  const size = viewportSize({ viewport: { value } }, state.parameters);
  const free = size !== undefined && value !== undefined && !Object.hasOwn(options, value);
  const shown = viewportSize({ viewport: { value, isRotated } }, state.parameters);
  /** The button shows no text, so the chosen name, which is in its tooltip, has the size as shown. */
  const item = (key: string, name: string, chosen: boolean, detail?: string, group?: string) => ({
    value: key,
    title:
      chosen && shown !== undefined
        ? `${name} (${dimensions(String(shown.w), String(shown.h))})`
        : name,
    content: name,
    detail,
    group,
  });
  return (
    <ToolSelect
      label={t('Viewport')}
      title={
        locked ? t('Set by this story (globals)') : notOnDocs(t('Change the size of the preview'))
      }
      prefix={<Icon name={SmartphoneIcon} size="l" />}
      iconOnly
      items={[
        { value: '', title: t('Reset viewport') },
        item(
          FREE,
          t('Custom size'),
          free,
          free ? dimensions(String(size.w), String(size.h)) : undefined,
        ),
        ...Object.entries(options).map(([key, v]) =>
          item(
            key,
            nameOf(key, v),
            key === value,
            dimensions(v.styles.width, v.styles.height),
            groupOf(v),
          ),
        ),
      ]}
      value={free ? FREE : value}
      disabled={locked || onDocsPage()}
      onChange={(v) =>
        app.setGlobals({
          viewport:
            v === ''
              ? { value: undefined, isRotated: false }
              : { value: v === FREE ? freeSize() : v, isRotated },
        })
      }
    />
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
      prefix={<Icon name={EyeIcon} size="l" />}
      iconOnly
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
