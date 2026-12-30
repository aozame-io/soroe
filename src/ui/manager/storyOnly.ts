/** Tools that need one story on the canvas: on a docs page or the grid they stay in their place, disabled. */
import { t } from '../common/i18n';
import { isGrid, state } from './state';

export const onGrid = (): boolean => isGrid(state.page);

export const onDocsPage = (): boolean => state.viewMode === 'docs' && !onGrid();

/** No single story is shown. */
export const withoutStory = (): boolean => onDocsPage() || onGrid();

/** The label of such a tool, which says there why it is disabled. */
export const storyOnly = (label: string): string =>
  withoutStory() ? t('{tool} (on stories only)', { tool: label }) : label;

/** The label of a tool that works on stories and on the grid, but not on docs pages. */
export const notOnDocs = (label: string): string => (onDocsPage() ? storyOnly(label) : label);
