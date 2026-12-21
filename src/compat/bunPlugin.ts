/**
 * `web-catalog/storybook-compat`: lets the canvas import Storybook addon packages whose preview
 * code imports `storybook/preview-api` and friends. Add it to the project's bunfig.toml:
 *
 *   [serve.static]
 *   plugins = ["web-catalog/storybook-compat"]
 *
 * `web-catalog dev` and `build` run in the project folder, so `react` resolves from there.
 */
import { storybookCompat } from './plugin';

export default storybookCompat(process.cwd());
