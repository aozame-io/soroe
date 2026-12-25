/**
 * The themes that come with the addon, on a slide: their `--slide-*` variables are set on the element
 * itself. The themes are loaded when a deck first asks for them.
 */
import type { THEMES, themeVars } from './themes';

type Themes = { THEMES: typeof THEMES; themeVars: typeof themeVars };

export type Wardrobe = {
  /** Loads the themes. Until then no theme has variables. */
  load: () => Promise<void>;
  /** The variables of a theme; none for a theme of the style sheet or of the project. */
  varsOf: (theme: string | undefined) => Record<string, string>;
  /** Sets the variables of a theme on the element, in place of those it wore. */
  dress: (theme: string | undefined) => void;
};

export function wardrobe(el: HTMLElement): Wardrobe {
  let builtIn: Themes | undefined;
  let worn: string[] = [];
  const varsOf = (theme: string | undefined): Record<string, string> => {
    if (theme === undefined || builtIn === undefined) return {};
    // Not `constructor` and the like, which every object has
    const found = Object.hasOwn(builtIn.THEMES, theme) ? builtIn.THEMES[theme] : undefined;
    return found === undefined ? {} : builtIn.themeVars(found);
  };
  return {
    varsOf,
    async load() {
      builtIn = await import('./themes');
    },
    dress(theme) {
      worn.forEach((name) => {
        el.style.removeProperty(name);
      });
      const vars = varsOf(theme);
      worn = Object.keys(vars);
      Object.entries(vars).forEach(([name, value]) => {
        el.style.setProperty(name, value);
      });
    },
  };
}
