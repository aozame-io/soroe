// Storybook's documented recipe for local visual tests: test-runner + jest-image-snapshot.
// Copied to <app>/.storybook/test-runner.ts by vrt.sh. SNAP_DIR = baseline folder.
import type { TestRunnerConfig } from '@storybook/test-runner';
import { waitForPageReady } from '@storybook/test-runner';
import { toMatchImageSnapshot } from 'jest-image-snapshot';

const config: TestRunnerConfig = {
  setup() {
    expect.extend({ toMatchImageSnapshot });
  },
  async postVisit(page, context) {
    await waitForPageReady(page);
    const image = await page.screenshot();
    expect(image).toMatchImageSnapshot({
      customSnapshotsDir: process.env.SNAP_DIR,
      customSnapshotIdentifier: context.id,
      customDiffDir: `${process.env.SNAP_DIR}/__diff_output__`,
    });
  },
};
export default config;
