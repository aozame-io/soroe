/**
 * `next/font/google` and `next/font/local` for the catalog. Each call returns the same shape as
 * Next.js (`className`, `style.fontFamily`, `variable`) and adds the matching CSS to the page.
 *
 * Google fonts are loaded from fonts.googleapis.com by the browser (Next.js self-hosts them
 * at build time instead). Set `WEB_CATALOG_GOOGLE_FONTS=off` when starting the catalog to only
 * use the fallback fonts.
 */
type FontOptions = {
  weight?: string | string[] | undefined;
  style?: string | string[] | undefined;
  subsets?: string[] | undefined;
  variable?: string | undefined;
  display?: string | undefined;
  fallback?: string[] | undefined;
  adjustFontFallback?: unknown;
  preload?: boolean | undefined;
  axes?: string[] | undefined;
};

type LocalSource = { path: string; weight?: string | undefined; style?: string | undefined };
type LocalOptions = FontOptions & { src: string | LocalSource[]; declarations?: unknown };

export type NextFont = {
  className: string;
  style: { fontFamily: string; fontWeight?: number; fontStyle?: string };
  variable: string;
};

const injected = new Set<string>();

function addCss(key: string, css: string): void {
  if (injected.has(key) || typeof document === 'undefined') return;
  injected.add(key);
  const style = document.createElement('style');
  style.dataset['webCatalogFont'] = key;
  style.textContent = css;
  document.head.append(style);
}

function slug(family: string): string {
  return family.toLowerCase().replaceAll(/[^a-z0-9]+/gu, '_');
}

function list(v: string | string[] | undefined): string[] {
  if (v === undefined) return [];
  return Array.isArray(v) ? v : [v];
}

function declare(family: string, options: FontOptions, fallback: string[]): NextFont {
  const id = slug(family);
  const fontFamily = [`'${family}'`, ...fallback].join(', ');
  const className = `__className_${id}`;
  const variableClass = `__variable_${id}`;
  const variable = options.variable ?? `--font-${id}`;
  addCss(
    `${family}:${variable}`,
    `.${className}{font-family:${fontFamily}}\n.${variableClass}{${variable}:${fontFamily}}\n`,
  );
  const weights = list(options.weight).filter((w) => /^\d+$/u.test(w));
  const styles = list(options.style);
  return {
    className,
    style: {
      fontFamily,
      ...(weights.length === 1 ? { fontWeight: Number(weights[0]) } : {}),
      ...(styles.length === 1 && styles[0] !== undefined ? { fontStyle: styles[0] } : {}),
    },
    variable: variableClass,
  };
}

/** The css2 API URL: `family=Roboto+Mono:ital,wght@0,400;0,700&display=swap`. */
export function googleFontsUrl(family: string, options: FontOptions): string {
  const weights = list(options.weight).filter((w) => /^\d+$/u.test(w));
  const italic = list(options.style).includes('italic');
  const name = family.replaceAll(' ', '+');
  let axes = '';
  if (weights.length > 0 && italic) {
    const pairs = weights.flatMap((w) => [`0,${w}`, `1,${w}`]);
    axes = `:ital,wght@${pairs.join(';')}`;
  } else if (weights.length > 0) {
    axes = `:wght@${weights.join(';')}`;
  } else if (italic) {
    axes = ':ital@0;1';
  }
  return `https://fonts.googleapis.com/css2?family=${name}${axes}&display=${options.display ?? 'swap'}`;
}

export function googleFont(family: string, options: FontOptions, load: boolean): NextFont {
  if (load && typeof document !== 'undefined') {
    const href = googleFontsUrl(family, options);
    if (!injected.has(href)) {
      injected.add(href);
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      document.head.append(link);
    }
  }
  return declare(family, options, options.fallback ?? ['system-ui', 'sans-serif']);
}

let localCount = 0;

/** `urls` maps each `src` path written in the importing file to its bundled URL. */
export function localFont(options: LocalOptions, urls: Record<string, string>): NextFont {
  localCount += 1;
  const family = `local_font_${localCount}`;
  const sources: LocalSource[] =
    typeof options.src === 'string' ? [{ path: options.src }] : options.src;
  const faces = sources.map((s) => {
    const url = urls[s.path] ?? s.path;
    const weight = s.weight ?? (typeof options.weight === 'string' ? options.weight : undefined);
    const style = s.style ?? (typeof options.style === 'string' ? options.style : undefined);
    return `@font-face{font-family:'${family}';src:url(${JSON.stringify(url)});font-display:${options.display ?? 'swap'}${weight === undefined ? '' : `;font-weight:${weight}`}${style === undefined ? '' : `;font-style:${style}`}}`;
  });
  addCss(family, `${faces.join('\n')}\n`);
  return declare(family, options, options.fallback ?? ['system-ui', 'sans-serif']);
}
