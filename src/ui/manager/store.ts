/** UI preferences that this browser keeps, each with its model. One that does not fit counts as unset. */
import {
  array,
  boolean,
  minLength,
  nullable,
  object,
  picklist,
  pipe,
  regex,
  type InferInput,
  type InferOutput,
} from '#vendor/valibot.js';

import { listOf, Table, tableOf } from '../../shared/model/lists';
import { StoryId, Word } from '../../shared/model/names';
import { amount, text } from '../../shared/model/text';
import { LOCALES } from '../common/i18n';
import { readStored, writeStored } from '../common/stored';

/** `260px`, as the styles take it. */
const CssPixels = pipe(text('CssPixels', { min: 3, max: 30 }), regex(/^\d+(?:\.\d+)?px$/u));

const Inset = amount('CanvasInset', { min: 0, max: 100_000, whole: false });

const PREFERENCES = {
  autoplay: boolean(),
  colorMode: nullable(picklist(['light', 'dark'])),
  compareView: picklist(['slider', 'side', 'diff']),
  /** Globals by name. Their values are the project's own: each is compared with its options. */
  componentGlobals: Table,
  deviceFrame: boolean(),
  /**
   * Read by the page itself before any script (src/server/build/managerHtml.ts): where the canvas was, from
   * the edges of the window, and the background of each entry (by its `path`) in this look. canvas/firstCanvas.ts writes it.
   */
  firstCanvas: object({
    look: picklist(['light off-white', 'light white', 'dark off-white', 'dark white']),
    inset: object({ top: Inset, right: Inset, bottom: Inset, left: Inset }),
    colors: tableOf(
      text('CanvasPath', { min: 1, max: 1000 }),
      pipe(text('CanvasColor', { min: 10, max: 18 }), regex(/^rgb\(\d+, \d+, \d+\)$/u)),
    ),
  }),
  /** The open folders of the sidebar. */
  expanded: listOf(text('TreeKey', { min: 1, max: 1000 })),
  /** The closed sections of the grid page. `''`: the components without a group. */
  gridClosed: listOf(text('GridSection', { min: 0, max: 1000 })),
  /** Of the previews in the list. `gridSize`: of the cards. */
  gridListSize: picklist(['s', 'm', 'l']),
  gridOf: picklist(['components', 'stories']),
  gridSize: picklist(['s', 'm', 'l']),
  gridView: picklist(['cards', 'list']),
  /** Read by the page itself before any script (src/server/build/managerHtml.ts). */
  lightShade: picklist(['off-white', 'white']),
  locale: nullable(picklist(LOCALES)),
  navSize: amount('NavSize', { min: 0, max: 100_000, whole: false }),
  panelH: CssPixels,
  panelOpen: boolean(),
  panelPosition: picklist(['bottom', 'right']),
  panelTab: Word,
  panelW: CssPixels,
  recentlyOpened: listOf(StoryId),
  /** Keys by action, or by `<addon>-<action>`. Without one of its keys, a binding would be another one. */
  shortcuts: tableOf(Word, pipe(array(text('Key', { min: 1, max: 100 })), minLength(1))),
  /** Read by the page itself before any script (src/server/build/managerHtml.ts). */
  shownMode: picklist(['light', 'dark']),
  sidebarOpen: boolean(),
  toolbarOpen: boolean(),
};
type Preferences = typeof PREFERENCES;

export const store = {
  get: <Key extends keyof Preferences>(key: Key): InferOutput<Preferences[Key]> | undefined =>
    readStored(key, PREFERENCES[key]),
  set: <Key extends keyof Preferences>(key: Key, value: InferInput<Preferences[Key]>): void => {
    writeStored(key, value);
  },
};
