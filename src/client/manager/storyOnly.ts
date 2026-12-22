/** Tools that need one story on the canvas: on a docs page they stay in their place, disabled. */
import { t } from '../i18n';
import { state } from './state';

export const onDocsPage = (): boolean => state.viewMode === 'docs';

/** The label of such a tool, which says on a docs page why it is disabled. */
export const storyOnly = (label: string): string =>
  onDocsPage() ? t('{tool} (on stories only)', { tool: label }) : label;
