/**
 * Framework components (islands) that an `.astro` file imports, compiled for the server: Astro draws
 * them with the renderer of their integration (`@astrojs/vue`, `@astrojs/svelte`) and puts the HTML in
 * the page. React and Preact components are plain modules and need none of this.
 */
import { basename } from 'node:path';

type Compiled = { code: string; loader: 'js' | 'ts'; css: string[] };

export async function compileSvelteIsland(path: string): Promise<Compiled> {
  // oxlint-disable-next-line typescript/no-deprecated -- 呼ぶのは modernAst: true の版。重なった宣言の 1 つが非推奨なだけ
  const { compile } = await import('svelte/compiler');
  const source = await Bun.file(path).text();
  const { js, css } = compile(source, {
    filename: path,
    generate: 'server',
    css: 'external',
    modernAst: true,
  });
  return { code: js.code, loader: 'js', css: css === null ? [] : [css.code] };
}

const PREPROCESSORS = ['scss', 'sass', 'less', 'styl', 'stylus'] as const;

/** `<style lang>` as the option of Vue's compiler (which loads the preprocessor from the project). */
function preprocessor(lang: string | undefined): {
  preprocessLang?: (typeof PREPROCESSORS)[number];
} {
  const known = PREPROCESSORS.find((name) => name === lang);
  return known === undefined ? {} : { preprocessLang: known };
}

export async function compileVueIsland(path: string): Promise<Compiled> {
  const { compileScript, compileStyleAsync, compileTemplate, parse } =
    await import('@vue/compiler-sfc');
  const source = await Bun.file(path).text();
  const { descriptor, errors } = parse(source, { filename: path, sourceMap: false });
  if (errors.length > 0) throw new AggregateError(errors, `astro: cannot parse ${path}`);
  const id = `data-v-${Bun.hash(path).toString(36)}`;
  const scoped = descriptor.styles.some((style) => style.scoped === true);
  const lang = descriptor.scriptSetup?.lang ?? descriptor.script?.lang;
  const template = { ssr: true, ssrCssVars: descriptor.cssVars, scoped };
  const parts: string[] = [];
  if (descriptor.scriptSetup === null) {
    const script =
      descriptor.script === null
        ? 'const _sfc_main = {};'
        : compileScript(descriptor, { id, genDefaultAs: '_sfc_main' }).content;
    const rendered = compileTemplate({
      ...template,
      id,
      filename: path,
      source: descriptor.template?.content ?? '',
    });
    parts.push(script, rendered.code, '_sfc_main.ssrRender = ssrRender;');
  } else {
    const script = compileScript(descriptor, {
      id,
      genDefaultAs: '_sfc_main',
      inlineTemplate: true,
      templateOptions: { ...template, compilerOptions: { scopeId: scoped ? id : null } },
    });
    parts.push(script.content);
  }
  if (scoped) parts.push(`_sfc_main.__scopeId = ${JSON.stringify(id)};`);
  parts.push(`_sfc_main.__file = ${JSON.stringify(basename(path))};`, 'export default _sfc_main;');
  const styles = await Promise.all(
    descriptor.styles.map((style) =>
      compileStyleAsync({
        source: style.content,
        filename: path,
        id,
        scoped: style.scoped === true,
        ...preprocessor(style.lang),
      }),
    ),
  );
  return {
    code: parts.join('\n'),
    loader: lang === 'ts' || lang === 'tsx' ? 'ts' : 'js',
    css: styles.map((style) => style.code),
  };
}
