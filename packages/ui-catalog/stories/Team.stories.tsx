/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';

import { TeamApp } from './teamApp';

/**
 * A small app of two pages. It puts together the page around an app (`AppLayout`), going from page to
 * page (`navigate`), a menu in a table, a form in a dialog and toasts, without any CSS.
 * `e2e/uiApp.spec.ts` tries the keys and the pointer in real browsers.
 */
const meta: Meta = { title: 'Examples/Manage a team', component: TeamApp };
export default meta;

export const Default: StoryObj = {};
