import { setComponentSteps } from '../plugins/componentSteps';
import { directAliases } from './aliasImports';
import { type Container, containerOf, nativeFile } from './container';
import { plainSyntax } from './syntax';
/** The last steps of a module: the project's Vite plugins, then Vite's own syntax written out. */
import type { ViteProject } from './types';

/** A compiled module, after the plugins and with Vite's syntax written out. */
async function finishModule(container: Container, code: string, path: string): Promise<string> {
  const late = await container.late(code, path, 'ts');
  return directAliases(await plainSyntax(late.code, path, container), path, container, nativeFile);
}

export function registerSteps(project: ViteProject, root: string): void {
  const container = containerOf(project);
  const early = ['/App.vue', '/App.svelte'].some((id) => container.transformsEarly(id));
  setComponentSteps(root, {
    source: early
      ? async (code, path) => {
          const { code: next } = await container.early(code, path);
          return next;
        }
      : undefined,
    module: (code, path) => finishModule(container, code, path),
  });
}
