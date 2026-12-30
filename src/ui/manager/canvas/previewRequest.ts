/** Asks another preview than the canvas for an entry, as the canvas would show it: the grid's cells, the search's. */
import type { Reveal, ToPreview } from '../../../shared/channel/channel';
import type { Globals } from '../../../shared/types';
import { MEASURE_GLOBAL } from '../../addons/measure/shared';
import { currentLocale } from '../../common/i18n';
import { docsColors, lightShade } from '../settings/uiMode';
import { isShowingRef } from '../sidebar/refs';
import { state } from '../state';

/** The rulers belong to one story: in a small preview they would hide it. */
export const globalsElsewhere = (globals: Globals): Globals =>
  Object.hasOwn(globals, MEASURE_GLOBAL) ? { ...globals, [MEASURE_GLOBAL]: false } : globals;

/** `undefined` while the globals are not known. Play functions do not run. */
export const previewRequest = (id: string, reveal?: Reveal): ToPreview | undefined =>
  // Which theme and language to start with is known once the canvas is ready; a composed catalog never is
  state.previewReady || isShowingRef()
    ? {
        type: 'selectStory',
        id,
        viewMode: state.index.entries[id]?.type === 'docs' ? 'docs' : 'story',
        autoplay: false,
        globals: globalsElsewhere(state.globals),
        locale: currentLocale(),
        colorMode: docsColors().mode,
        colorShade: lightShade(),
        reveal,
      }
    : undefined;
