/** Types for users' lint configs (`eslint.config.ts`). The rules themselves are typed in JSDoc. */
import type { ESLint, Linter } from 'eslint';

declare const plugin: ESLint.Plugin & {
  meta: { name: string; version: string };
  configs: {
    csf: Linter.LegacyConfig;
    'csf-strict': Linter.LegacyConfig;
    'addon-interactions': Linter.LegacyConfig;
    recommended: Linter.LegacyConfig;
    'flat/csf': Linter.Config[];
    'flat/csf-strict': Linter.Config[];
    'flat/addon-interactions': Linter.Config[];
    'flat/recommended': Linter.Config[];
  };
};
export default plugin;
export declare const meta: (typeof plugin)['meta'];
export declare const rules: NonNullable<ESLint.Plugin['rules']>;
export declare const configs: (typeof plugin)['configs'];
export declare const STORY_FILES: string[];
export declare const CONFIG_FILES: string[];
