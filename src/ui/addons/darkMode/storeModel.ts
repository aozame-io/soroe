/**
 * The model of what is saved under `sb-addon-themes-3`: also `storybook-dark-mode` writes it, on the
 * same address. Apart from ./shared.ts, whose types users read.
 */
import { array, boolean, custom, picklist, union } from '#vendor/valibot.js';

import { isRecord } from '../../../shared/guards';
import { fieldsOf } from '../../../shared/model/lists';
import { text } from '../../../shared/model/text';
import type { ThemeVars } from '../../../theming';

const Mode = picklist(['light', 'dark']);
const Theme = custom<Partial<ThemeVars>>(isRecord);
const ClassName = text('ClassName', { min: 0, max: 1000 });
const Classes = union([ClassName, array(ClassName)]);

export const DarkModeStoreModel = fieldsOf({
  current: Mode,
  canvas: Mode,
  dark: Theme,
  light: Theme,
  darkClass: Classes,
  lightClass: Classes,
  classTarget: text('Selector', { min: 1, max: 1000 }),
  stylePreview: boolean(),
  userHasExplicitlySetTheTheme: boolean(),
});
