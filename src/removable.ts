import { resolve, sep } from 'node:path';

/**
 * A folder that is emptied before it is written (the build's output, the visual report) must not
 * be the project, the folder the command runs in, or a folder that holds one of them
 * (`-o .`, `outDir: '..'`): Storybook refuses the same.
 */
export function assertRemovable(dir: string, keep: string[], option: string): void {
  const target = resolve(dir);
  const inside = target.endsWith(sep) ? target : target + sep;
  if (keep.some((k) => resolve(k) === target || resolve(k).startsWith(inside)))
    throw new Error(
      `${target} is emptied before it is written, and it holds the project. Choose another folder (${option}).`,
    );
}
