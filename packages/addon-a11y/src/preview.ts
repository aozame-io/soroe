/**
 * The addon's preview half, loaded by soroe when `addons` lists '@soroe/addon-a11y' (or
 * '@storybook/addon-a11y'). It hands soroe the axe runner; soroe runs it when the Accessibility
 * panel is open or a test checks a story. For portable stories, add it to `setProjectAnnotations`
 * as with Storybook's a11y addon.
 */
import { runAxe } from './run';

/** The key soroe reads the runner from (src/client/preview/a11y.ts in soroe). */
const RUNNER = Symbol.for('soroe.a11y.run');
Reflect.set(globalThis, RUNNER, runAxe);
