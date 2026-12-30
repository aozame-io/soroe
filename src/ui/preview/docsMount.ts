/** Renders the stories of a docs page into their places, and again when their args change. */
import { resetModuleMocks } from '../../story/mocking/runtime';
import { runBeforeEach } from '../../story/run/beforeHooks';
import { createContext, withLoaders } from '../../story/run/compose';
import { cleanupHooks, redrawWith, runEffects } from '../../story/run/previewHooks';
import { cleanupSlot } from './controllerParts';
import type { DocsPage, Section } from './docs';
import { REMOUNT } from './docsBlocks/toolbar';
import { h } from './docsParts';
import { toError } from './dom';
import { plainText } from './plainText';

import css from './docs.module.css';

export type Mounted = { mount: HTMLElement; cleanup: () => Promise<void> };

/** Renders the story (its place shows the error when that fails). Nothing for one in an iframe. */
async function mountStory(
  o: DocsPage,
  { mount, prepared, framed }: NonNullable<Section>,
): Promise<Mounted | undefined> {
  if (framed) return undefined;
  const undo = cleanupSlot();
  let gone = false;
  let failure: HTMLElement | undefined;
  const draw = async (): Promise<void> => {
    if (gone) return;
    const args = o.withActions(prepared, o.args.of(prepared));
    const context = createContext(prepared, args, o.globals, mount, 'docs');
    try {
      // Module and network mocks are page-wide: give each story its own, one story at a time.
      resetModuleMocks();
      const full = await withLoaders(prepared, context);
      await undo.run();
      undo.set(await runBeforeEach(prepared, full));
      failure?.remove();
      await o.renderer.render(() => prepared.unboundStoryFn(full), mount, full);
      runEffects(mount);
      // Let effects that run right after mounting (data fetching) start while these mocks are active.
      await new Promise((resolve) => {
        setTimeout(resolve, 0);
      });
    } catch (error) {
      failure?.remove();
      failure = h('pre', { class: css['docs-error'] }, plainText(toError(error).message));
      mount.append(failure);
      try {
        await undo.run();
      } catch (undoError) {
        console.error(undoError);
      }
    }
  };
  let waiting = false;
  const again = (): void => {
    // Typing changes args faster than a story renders: the render that waits takes them all
    if (waiting) return;
    waiting = true;
    void o.args.inOrder(() => {
      waiting = false;
      return draw();
    });
  };
  o.args.onChange(prepared.id, again);
  // "Reload story" of the toolbar: the component starts over, with the args as they are now
  mount.addEventListener(REMOUNT, () => {
    void o.args.inOrder(async () => {
      if (gone) return;
      cleanupHooks(mount);
      o.renderer.unmount(mount);
      await draw();
    });
  });
  // `useState` in a decorator draws this story again, not the one of the canvas
  redrawWith(mount, again);
  await o.args.inOrder(draw);
  return {
    mount,
    cleanup: () => {
      gone = true;
      cleanupHooks(mount);
      return undo.run();
    },
  };
}

/** Mounts the stories of a page one after another; returns what unmounts them. */
export async function mountStories(
  stories: { page: DocsPage; section: NonNullable<Section> }[],
): Promise<Mounted[]> {
  const mounted = await Promise.all(stories.map((s) => mountStory(s.page, s.section)));
  return mounted.filter((m) => m !== undefined);
}
