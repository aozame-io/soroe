/**
 * The grid page (`?path=/grid/`, or `?path=/grid/<group>`): many components at once, live, under the
 * toolbar, whose theme, language, viewport and other globals change them all (./gridPage.tsx,
 * ./gridFrames.ts). It shows what the sidebar's filters leave.
 */
import { jsx, render } from '#preact';
import { h } from '#ui';
import { AppsIcon } from '#ui/icons';
import { ToolButton } from '#ui/jsx';

import { MEASURE_GLOBAL } from '../../../addons/measure/shared';
import type { Globals, StoryIndex } from '../../../types';
import type { ToPreview } from '../../channel';
import { currentLocale, t } from '../../i18n';
import type { App } from '../app';
import { debounce } from '../dom';
import {
  changesIn,
  type GridOf,
  gridEntries,
  gridGroups,
  type GridSection,
  gridSections,
  searchedEntries,
} from '../grid/gridEntries';
import { closedSections, foldSections } from '../grid/gridFolds';
import { gridFrames, type GridFrames } from '../grid/gridFrames';
import { GridPage, type GridSize, type GridView } from '../grid/gridPage';
import { changeOf } from '../review/changes';
import { gridChanges } from '../review/gridChanges';
import { backToStory } from '../settings/backToStory';
import { addPage, renderPage, showPage } from '../settings/pages';
import { docsColors, lightShade } from '../settings/uiMode';
import { closeNarrowSidebar } from '../sidebar/narrowSidebar';
import { isShowingRef, refEntryOf, rootRules } from '../sidebar/refs';
import { sidebarData } from '../sidebar/sidebarData';
import { leafOrder } from '../sidebar/sidebarTree';
import { GRID_PATH, state, store } from '../state';
import { onGrid } from '../storyOnly';
import { liveText, pageOverCanvas, sidebarHead } from '../ui';
import { syncUrl } from '../url';
import { previewSrc } from '../urlParams';

const SIZES: readonly GridSize[] = ['s', 'm', 'l'];

const chosenSize = (): GridSize => store.get('gridSize') ?? 'm';
const chosenOf = (): GridOf => store.get('gridOf') ?? 'components';
const chosenView = (): GridView => store.get('gridView') ?? 'cards';
const chosenGroup = (): string => state.page?.slice(GRID_PATH.length) ?? '';

/** The list of names is open: it draws no component, so there are no cells to zoom. */
export const onGridList = (): boolean => onGrid() && chosenView() === 'list';

/** What the page is searched for. It stays while the catalog is open, for the way back from a story. */
let query = '';

let frames: GridFrames | undefined;

/** Where the reader was on the page of this path, for the way back from a story. */
let left: { path: string | undefined; top: number } | undefined;

type Shown = { groups: string[]; sections: GridSection[] };
let last: { index: StoryIndex; key: string; shown: Shown } | undefined;

/** Kept while it is the same: the page then leaves its cells alone. */
function shownNow(of: GridOf, group: string, marked: boolean): Shown {
  const { index } = sidebarData();
  const key = JSON.stringify([of, group, query, marked]);
  if (last?.index === index && last.key === key) return last.shown;
  // The stories of other catalogs are on other origins, where neither size nor globals can be reached
  const own = gridEntries(leafOrder(index, rootRules())).filter(
    ({ id }) => refEntryOf(id) === undefined,
  );
  const shown = {
    groups: gridGroups(own),
    sections: gridSections(
      searchedEntries(own, query),
      of,
      group,
      marked ? changesIn(gridEntries(Object.values(state.index.entries)), changeOf) : undefined,
    ),
  };
  last = { index, key, shown };
  return shown;
}

/** The toolbar's zoom: the next larger or smaller cells, or the usual ones. */
export function resizeGrid(by: 1 | 0 | -1): void {
  const at = by === 0 ? SIZES.indexOf('m') : SIZES.indexOf(chosenSize()) + by;
  chooseSize(SIZES[at] ?? chosenSize());
}

function openGrid(app: App, group = ''): void {
  showPage(app, `${GRID_PATH}${group}`);
  syncUrl(false);
}

function closeGrid(app: App): void {
  backToStory(app);
  closeNarrowSidebar(app);
}

/** The rulers belong to one story: in each cell they would hide it. */
const globalsHere = (globals: Globals): Globals =>
  Object.hasOwn(globals, MEASURE_GLOBAL) ? { ...globals, [MEASURE_GLOBAL]: false } : globals;

const messageFor = (id: string): ToPreview | undefined =>
  // Which theme and language to start with is known once the canvas is ready; a composed catalog never is
  state.previewReady || isShowingRef()
    ? {
        type: 'selectStory',
        id,
        viewMode: 'story',
        autoplay: false,
        globals: globalsHere(state.globals),
        locale: currentLocale(),
        colorMode: docsColors().mode,
        colorShade: lightShade(),
      }
    : undefined;

function onCells(cells: HTMLElement[], layer: HTMLElement): void {
  if (frames === undefined) {
    frames = gridFrames({
      root: pageOverCanvas,
      layer,
      src: previewSrc(location.search),
      request: messageFor,
      globals: () => state.globals,
    });
    if (left?.path === state.page) pageOverCanvas.scrollTop = left?.top ?? 0;
  }
  frames.update(cells);
}

function onLeave(): void {
  frames?.stop();
  frames = undefined;
}

const PASSED_ON: ReadonlySet<ToPreview['type']> = new Set([
  'setGlobals',
  'setColorMode',
  'indexChanged',
  'addonEvent',
]);

/** What the canvas is told, for the previews of the grid. */
export function postToGrid(msg: ToPreview): void {
  if (!PASSED_ON.has(msg.type)) return;
  frames?.post(msg.type === 'setGlobals' ? { ...msg, globals: globalsHere(msg.globals) } : msg);
}

/** Shows the stories of the grid from the start: the toolbar's button, and once the globals are known. */
export function restartGrid(): void {
  frames?.restart();
}

const button = h('span');

/** The button beside the brand, and the page when it is open: the filters or the index may have changed. */
export function renderGrid(app: App): void {
  button.hidden = !Object.values(sidebarData().index.entries).some((e) => e.type === 'story');
  render(
    jsx(ToolButton, {
      icon: jsx(AppsIcon, {}),
      label: t('Show all components in a grid'),
      pressed: onGrid(),
      onClick: () => {
        if (onGrid()) closeGrid(app);
        else openGrid(app);
      },
    }),
    button,
  );
  if (onGrid()) renderPage();
}

function chooseOf(of: GridOf): void {
  store.set('gridOf', of);
  renderPage();
}

function chooseSize(size: GridSize): void {
  store.set('gridSize', size);
  renderPage();
}

function chooseView(app: App, view: GridView): void {
  store.set('gridView', view);
  renderPage();
  app.renderToolbar(); // its zoom belongs to the cards
}

const drawFound = debounce((): void => {
  if (!onGrid()) return;
  renderPage();
  // The cells change away from the search box, so a screen reader is told
  const n = last?.shown.sections.reduce((sum, { cells }) => sum + cells.length, 0) ?? 0;
  liveText.textContent = query === '' ? '' : t(n === 1 ? '{n} result' : '{n} results', { n });
}, 60);

/** Only the drawing waits for the next key: a section closed at once belongs to the new search. */
function searchGrid(typed: string): void {
  query = typed.trim();
  drawFound();
}

function fold(titles: readonly string[], close: boolean): void {
  foldSections(query, titles, close);
  renderPage();
}

export function registerGrid(app: App): void {
  sidebarHead.append(button);
  pageOverCanvas.addEventListener(
    'scroll',
    () => {
      if (frames !== undefined) left = { path: state.page, top: pageOverCanvas.scrollTop };
    },
    { passive: true },
  );
  addPage('grid', { url: GRID_PATH, title: t('All components'), overCanvas: true }, () => {
    const of = chosenOf();
    const group = chosenGroup();
    const changes = gridChanges(app, query, group);
    return jsx(GridPage, {
      ...shownNow(of, group, changes.marked),
      changes,
      of,
      view: chosenView(),
      size: chosenSize(),
      group,
      query,
      closed: closedSections(query),
      onSearch: searchGrid,
      onFold: fold,
      onOf: chooseOf,
      onView: (view) => chooseView(app, view),
      onSize: chooseSize,
      onGroup: (next) => openGrid(app, next),
      onOpen: (id) => app.select(id),
      onCells,
      onLeave,
    });
  });
}
