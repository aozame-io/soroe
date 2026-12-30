/** The stylesheet languages: what is compiled to CSS before Bun sees it, told by file extension. */
import { extname } from 'node:path';

/** `lang` is what follows the dot in a file name, and the `lang` of a `<style>` in a component. */
type Language = 'css' | 'scss' | 'sass' | 'less' | 'stylus';

const LANGUAGES: Partial<Record<string, Language>> = {
  css: 'css',
  // `<style lang="postcss">` is CSS for the project's PostCSS config
  postcss: 'css',
  pcss: 'css',
  scss: 'scss',
  sass: 'sass',
  less: 'less',
  styl: 'stylus',
  stylus: 'stylus',
};

/** A stylesheet that needs a compiler: Sass, Less or Stylus. */
export const PREPROCESSED = /\.(?:s[ac]ss|less|styl(?:us)?)$/u;
/** Any stylesheet. */
export const STYLESHEET = /\.(?:css|s[ac]ss|less|styl(?:us)?)$/u;
const CSS_MODULE = /\.module\.(?:css|s[ac]ss|less|styl(?:us)?)$/u;
export const isCssModule = (path: string): boolean => CSS_MODULE.test(path);

/** The language of `<style lang="...">`; undefined for one soroe does not know. */
export const blockLanguage = (lang: string | undefined): Language | undefined =>
  LANGUAGES[lang ?? 'css'];

/** A stylesheet's text: a file's, or that of a `<style>` in the component `file`. */
export type StyleSource = { file: string; source: string; lang: Language };

/** Without the indentation all its lines share: Sass's indented syntax and Stylus read it as nesting. */
function dedent(text: string): string {
  const lines = text.split('\n');
  const depths = lines.filter((l) => l.trim() !== '').map((l) => l.length - l.trimStart().length);
  const depth = Math.min(...depths);
  return depths.length === 0 ? text : lines.map((l) => l.slice(depth)).join('\n');
}

/** The `<style lang="...">` of the component `file`; undefined for a language soroe does not know. */
export function styleBlockSource(
  file: string,
  source: string,
  name: string | undefined,
): StyleSource | undefined {
  const lang = blockLanguage(name);
  if (lang === undefined) return undefined;
  const indented = lang === 'sass' || lang === 'stylus';
  return { file, source: indented ? dedent(source) : source, lang };
}

export const readStyle = async (file: string): Promise<StyleSource> => ({
  file,
  source: await Bun.file(file).text(),
  lang: LANGUAGES[extname(file).slice(1)] ?? 'css',
});

/** CSS, and the files it was made from besides the one it is in. */
export type CompiledCss = { css: string; files: string[] };
