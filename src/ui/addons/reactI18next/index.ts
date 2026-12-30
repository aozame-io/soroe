/**
 * `@soroe/soroe/addons/react-i18next`: what `storybook-react-i18next` does, for React stories. List it
 * in `addons`, put the project's i18next instance in `parameters.i18n`, and the locales in
 * `initialGlobals` (`locale`, `locales`). Needs `i18next` and `react-i18next`.
 */
import preview from './preview';

/**
 * Registers the addon in a CSF Next preview (`definePreview({ addons: [i18nAddon()] })`).
 */
export default (): typeof preview => preview;
