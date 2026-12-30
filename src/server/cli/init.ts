/** `soroe init`: scaffolds a config, a preview file and an example story. */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { log } from '../../shared/log';
import { loadConfig } from '../config/config';
import { exampleFiles } from './initExample';
import { addPackages, installCommand, projectSetup, runCommand } from './initProject';

export async function init(cwd: string): Promise<void> {
  const config = await loadConfig(cwd);
  const {
    config: configFile,
    bunfig,
    example,
    packages = {},
  } = await projectSetup(cwd, config.renderer, config.viteConfig);
  const files: Record<string, string> = {
    'soroe.config.ts': configFile,
    '.soroe/preview.ts': `import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    layout: 'centered',
  },
};

export default preview;
`,
    ...exampleFiles(example),
    ...(bunfig === undefined ? {} : { 'bunfig.toml': bunfig.file }),
  };
  await Promise.all(
    Object.entries(files).map(async ([rel, content]) => {
      const file = Bun.file(join(cwd, rel));
      if (await file.exists()) {
        // A bunfig.toml of the project's own is not rewritten: say what it needs, unless it has it
        if (bunfig !== undefined && rel === 'bunfig.toml') {
          const own = await file.text();
          if (!own.includes(bunfig.name))
            log.warn(`bunfig.toml exists. Add the plugin to it:\n${bunfig.file}`);
        } else log.warn(`skip ${rel} (exists)`);
        return;
      }
      await mkdir(join(cwd, rel, '..'), { recursive: true });
      await Bun.write(file, content);
      log.info(`created ${rel}`);
    }),
  );
  const agent = process.env['npm_config_user_agent'];
  const added = await addPackages(cwd, packages);
  if (added.length > 0) {
    log.info(`added ${added.join(', ')} to devDependencies of package.json`);
    log.info(`done. Run ${log.bold(installCommand(agent))}, then ${log.bold(runCommand(agent))}`);
  } else log.info(`done. Run ${log.bold(runCommand(agent))}`);
}
