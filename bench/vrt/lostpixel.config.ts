// Lost Pixel in open-source mode (baselines on disk, no platform), Storybook shots from the static build.
// Defaults kept (waitBeforeScreenshot 1 s etc.) since that is what a new user gets.
import type { CustomProjectConfig } from 'lost-pixel';

export const config: CustomProjectConfig = {
  storybookShots: { storybookUrl: process.env.SB_DIR ?? 'sb-static' },
  generateOnly: true,
  failOnDifference: true,
  imagePathBaseline: `${process.env.SNAP_DIR}/baseline`,
  imagePathCurrent: `${process.env.SNAP_DIR}/current`,
  imagePathDifference: `${process.env.SNAP_DIR}/difference`,
};
