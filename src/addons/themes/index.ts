/**
 * `web-catalog/addons/themes`: switch a story between themes from the toolbar.
 *
 *   import { withThemeByDataAttribute } from 'web-catalog/addons/themes';
 *   export default {
 *     decorators: [
 *       withThemeByDataAttribute({ themes: { light: 'light', dark: 'dark' }, defaultTheme: 'light' }),
 *     ],
 *   };
 *
 * The decorator tells the manager which themes exist (a toolbar picker appears) and applies
 * the one selected in the `theme` global. Per story:
 * `parameters.themes = { themeOverride: 'dark' }` pins a theme, `{ disable: true }` skips it.
 *
 * Do not also declare a `theme` entry in `globalTypes`, or two pickers will drive the same global.
 *
 * Register it in the config (`addons: ['web-catalog/addons/themes']`) to get the toolbar picker.
 */
import { defineAddon } from '../../addon';
import { emit } from '../../client/preview/hub';
import { isRecord, stringOr } from '../../guards';
import type { Decorator, RenderResult, StoryContext } from '../../types';
import { THEME_GLOBAL, THEMES_EVENT, type ThemesConfig } from './shared';

export type ThemesParameters = { themeOverride?: string; disable?: boolean };

type Story = Parameters<Decorator>[0];

/** `Story()` is typed `any` for user decorators; keep it `unknown` in here. */
function inner(Story: Story): RenderResult {
  const out: unknown = Story();
  return out;
}

function settings(ctx: StoryContext): ThemesParameters {
  const raw: unknown = ctx.parameters['themes'];
  if (!isRecord(raw)) return {};
  return {
    ...(typeof raw['themeOverride'] === 'string' ? { themeOverride: raw['themeOverride'] } : {}),
    ...(raw['disable'] === true ? { disable: true } : {}),
  };
}

/** Sent on every render: the manager forgets the list on story change and ignores repeats. */
function announce(config: ThemesConfig): void {
  emit(THEMES_EVENT, config);
}

/** Name of the theme to show: the story's override, the selected global, the default, or the first. */
export function pickTheme(
  ctx: StoryContext,
  names: readonly string[],
  defaultTheme?: string,
): string | undefined {
  const { themeOverride } = settings(ctx);
  const selected = stringOr(ctx.globals[THEME_GLOBAL]);
  const candidates = [themeOverride, selected, defaultTheme, names[0]];
  return candidates.find((c): c is string => c !== undefined && names.includes(c));
}

/**
 * Lower-level building block: announces the themes, picks one and lets `apply` use it.
 * `apply` runs on every render and returns what the decorator renders.
 */
export function withTheme<T>(o: {
  themes: Record<string, T>;
  defaultTheme?: string;
  apply: (Story: Story, theme: T, name: string, ctx: StoryContext) => RenderResult;
}): Decorator {
  const names = Object.keys(o.themes);
  return (Story, ctx) => {
    if (settings(ctx).disable === true) return inner(Story);
    announce({ themes: names, defaultTheme: o.defaultTheme });
    const name = pickTheme(ctx, names, o.defaultTheme);
    const theme = name === undefined ? undefined : o.themes[name];
    return name === undefined || theme === undefined
      ? inner(Story)
      : o.apply(Story, theme, name, ctx);
  };
}

function parent(selector: string): Element | null {
  return typeof document === 'undefined' ? null : document.querySelector(selector);
}

/** Puts the theme's class(es) on `parentSelector` (default `html`). `themes`: name → class names. */
export function withThemeByClassName(o: {
  themes: Record<string, string>;
  defaultTheme?: string;
  parentSelector?: string;
}): Decorator {
  const all = Object.values(o.themes).flatMap((c) => c.split(/\s+/u).filter(Boolean));
  return withTheme({
    themes: o.themes,
    ...(o.defaultTheme === undefined ? {} : { defaultTheme: o.defaultTheme }),
    apply: (Story, classes) => {
      const el = parent(o.parentSelector ?? 'html');
      if (el !== null) {
        el.classList.remove(...all);
        const add = classes.split(/\s+/u).filter(Boolean);
        if (add.length > 0) el.classList.add(...add);
      }
      return inner(Story);
    },
  });
}

/** Sets `attributeName` (default `data-theme`) on `parentSelector` (default `html`). `themes`: name → value. */
export function withThemeByDataAttribute(o: {
  themes: Record<string, string>;
  defaultTheme?: string;
  attributeName?: string;
  parentSelector?: string;
}): Decorator {
  return withTheme({
    themes: o.themes,
    ...(o.defaultTheme === undefined ? {} : { defaultTheme: o.defaultTheme }),
    apply: (Story, value) => {
      parent(o.parentSelector ?? 'html')?.setAttribute(o.attributeName ?? 'data-theme', value);
      return inner(Story);
    },
  });
}

/** Addon definition (`addons: ['web-catalog/addons/themes']`): the toolbar picker. */
export default defineAddon({ id: 'themes', manager: './manager.ts' });
