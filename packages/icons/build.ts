/** The scripts of the package, without the types: pack.ts and the examples of the guide need them. */
import { join } from 'node:path';

export const FRAMEWORKS = ['preact', 'react', 'hono'] as const;
export type Framework = (typeof FRAMEWORKS)[number];

async function script(framework: Framework): Promise<string> {
  const { outputs } = await Bun.build({
    entrypoints: [join(import.meta.dir, 'src/icons.ts')],
    conditions: [framework],
    external: FRAMEWORKS.flatMap((name) => [name, `${name}/*`]),
  });
  const [js] = outputs;
  if (js === undefined) throw new Error(`nothing was built for ${framework}`);
  return js.text();
}

export async function buildIcons(outdir: string): Promise<void> {
  await Promise.all(
    FRAMEWORKS.map(async (framework) =>
      Bun.write(join(outdir, `${framework}.js`), await script(framework)),
    ),
  );
}
