import { afterEach, expect } from 'vitest';
import { page } from 'vitest/browser';

// One screenshot per story test, after render + play (what storybook-addon-vis and Argos do).
afterEach(async () => {
  await expect.element(page.elementLocator(document.body)).toMatchScreenshot();
});
