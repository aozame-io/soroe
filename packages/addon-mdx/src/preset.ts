/**
 * The addon's preset, read by web-catalog when `addons` lists 'web-catalog-addon-mdx'.
 * Options are those of Storybook's docs addon: `{ mdxPluginOptions: { mdxCompileOptions } }`.
 */
import { createMdxCompiler, type MdxCompiler } from './compiler';

type AddonOptions = { mdxPluginOptions?: { mdxCompileOptions?: Record<string, unknown> } };

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Called by web-catalog only when the project has `.mdx` files. */
export function mdxCompiler(options: AddonOptions = {}): Promise<MdxCompiler> {
  const plugins = isRecord(options.mdxPluginOptions)
    ? options.mdxPluginOptions.mdxCompileOptions
    : undefined;
  return createMdxCompiler(isRecord(plugins) ? plugins : {});
}
