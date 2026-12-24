/**
 * The state of an editor, without a screen: the drawing with its history, the page that is shown, what is chosen, and
 * what part is in sight. The canvas (stage.ts) and the panels read it and ask it to change.
 */
import type { Point } from '../canvas/geometry';
import { begin, record, redo, settle, undo, type History } from '../canvas/history';
import type { Selection } from '../canvas/selection';
import type { View } from '../canvas/view';
import { isDarkPage } from '../draw/dark';
import type { Formulas } from '../draw/formulas';
import { boundsOfAll, sceneOf, type Scene } from '../draw/scene';
import { withFormulas, type Measure } from '../draw/text';
import type { DrawOptions } from '../draw/thingMarks';
import { newPage, type Diagram, type Page, type Thing } from '../model';
import { withText } from './edits';
import { layerOf } from './layers';
import { tidied } from './tableGrid';

export type ToolName = 'select' | 'hand' | 'line';
type Moment = { readonly diagram: Diagram; readonly page: string; readonly selection: Selection };
export type EditorState = {
  readonly history: History<Moment>;
  /** The page as it looks in the middle of a drag, before that is an edit. */
  readonly draft: Page | undefined;
  readonly view: View;
  readonly tool: ToolName;
  /** The thing whose text is being typed. */
  readonly typing: string | undefined;
  readonly fixed: boolean;
  /** Whether the paper is white in the dark theme too. */
  readonly whitePaper: boolean;
  /** Whether what flows along the lines stands still. */
  readonly still: boolean;
  /** The layer that new things go into, while it can be seen and changed. */
  readonly layer: string | undefined;
};
export type EditorOptions = {
  measure: Measure;
  /** The drawing changed: once for each edit, not for every move of a drag. */
  onChange: (diagram: Diagram) => void;
  onDraw: () => void;
};
export type Editor = ReturnType<typeof createEditor>;

const FIRST_VIEW: View = { x: -40, y: -40, scale: 1 };

/** A drawing as it is opened: with its first page, or the one of that id, in sight. */
const momentOf = (now: Diagram, page?: string): Moment => {
  const all = now.pages.length === 0 ? { ...now, pages: [newPage('Page-1')] } : now;
  const shown = all.pages.find((one) => one.id === page) ?? all.pages[0];
  return { diagram: all, page: shown?.id ?? '', selection: [] };
};
const named = (page: Page, id: string, name: string): Page =>
  page.id === id ? { ...page, name } : page;

export function createEditor(diagram: Diagram, { measure, onChange, onDraw }: EditorOptions) {
  let state: EditorState = {
    history: begin(momentOf(diagram)),
    draft: undefined,
    view: FIRST_VIEW,
    tool: 'select',
    typing: undefined,
    fixed: false,
    whitePaper: false,
    still: false,
    layer: undefined,
  };
  let drawing: DrawOptions = { measure, live: true, colors: 'both' };
  let scene: Scene | undefined;
  /** The page without the text that is being typed: the field shows that. */
  let bare: { page: Page; typing: string; shown: Page } | undefined;

  const now = (): Moment => state.history.now.value;
  const set = (change: Partial<EditorState>): void => {
    const before = now();
    state = { ...state, ...change };
    onDraw();
    if (now().diagram !== before.diagram) onChange(now().diagram);
  };
  const page = (): Page => {
    const { diagram: all, page: id } = now();
    return all.pages.find((one) => one.id === id) ?? all.pages[0] ?? newPage('Page-1');
  };
  /** Another moment that is no step to go back to: what is chosen, or which page is shown. */
  const aside = (change: Partial<Moment>): void => {
    const { history } = state;
    set({
      history: { ...settle(history), now: { value: { ...now(), ...change }, group: undefined } },
    });
  };
  const commit = (next: Partial<Moment>, group?: string): void => {
    if (state.fixed) return;
    set({ draft: undefined, history: record(state.history, { ...now(), ...next }, group) });
  };
  const withPage = (next: Page): Diagram => {
    const { diagram: all } = now();
    return { ...all, pages: all.pages.map((one) => (one.id === next.id ? next : one)) };
  };
  const isPlain = (): boolean => state.whitePaper || isDarkPage(page());

  return {
    state: (): EditorState => state,
    diagram: (): Diagram => now().diagram,
    page,
    /** How wide a text is on this screen. */
    measure,
    /** Whether the colors are shown as they are in the file, whatever the theme is. */
    isPlain,
    /** What the styles of the canvas go by, as its `data-` attributes. */
    signs: () => ({
      tool: state.tool,
      paper: isPlain() ? 'white' : 'theme',
      flow: state.still ? 'still' : 'on',
    }),
    layer: (): string => layerOf(page(), state.layer),
    selection: (): Selection => now().selection,
    /** What is on the screen: the draft of a drag, or the page. */
    scene(): Scene {
      const { typing } = state;
      let shown = state.draft ?? page();
      if (typing !== undefined) {
        if (bare?.page !== shown || bare.typing !== typing)
          bare = { page: shown, typing, shown: withText(shown, typing, []) };
        ({ shown } = bare);
      }
      if (scene?.page !== shown) scene = sceneOf(shown, drawing, scene);
      return scene;
    },
    chosen(): Thing[] {
      const { things } = page();
      const selection = new Set(now().selection);
      return things.filter((thing) => selection.has(thing.id));
    },
    set,
    /** Draws the formulas from now on. */
    setFormulas(formulas: Formulas | undefined): void {
      drawing = { ...drawing, measure: withFormulas(measure, formulas) };
      scene = undefined;
      onDraw();
    },
    /** What draws them, for a picture that is no part of the editor. */
    formulas: (): Formulas | undefined => drawing.measure.formulas,
    select(selection: Selection): void {
      if (selection !== now().selection) aside({ selection });
    },
    /** An edit of the page. Edits with the same `group`, right after each other, are one step to go back. */
    edit(change: (page: Page) => Page, options: { select?: Selection; group?: string } = {}): void {
      const next = tidied(page(), change(page()));
      if (next === page()) {
        if (state.draft !== undefined) set({ draft: undefined });
        if (options.select !== undefined) aside({ selection: options.select });
        return;
      }
      const known = new Set(next.things.map((thing) => thing.id));
      const selection = (options.select ?? now().selection).filter((id) => known.has(id));
      commit({ diagram: withPage(next), selection }, options.group);
    },
    /** Shows a page that is no edit yet. */
    draft(next: Page | undefined): void {
      if (state.fixed && next !== undefined) return;
      set({ draft: next === undefined ? undefined : tidied(page(), next) });
    },
    undo(): void {
      if (!state.fixed) set({ draft: undefined, typing: undefined, history: undo(state.history) });
    },
    redo(): void {
      if (!state.fixed) set({ draft: undefined, typing: undefined, history: redo(state.history) });
    },
    canUndo: (): boolean => state.history.past.length > 0,
    canRedo: (): boolean => state.history.future.length > 0,
    /** Another drawing, with a history of its own. */
    open(next: Diagram): void {
      state = {
        ...state,
        history: begin(momentOf(next, now().page)),
        draft: undefined,
        typing: undefined,
      };
      onDraw();
    },
    showPage(id: string): void {
      aside({ page: id, selection: [] });
    },
    addPage(name: string): void {
      const next = newPage(name);
      const { diagram: all } = now();
      commit({ diagram: { ...all, pages: [...all.pages, next] }, page: next.id, selection: [] });
    },
    renamePage(id: string, name: string): void {
      const { diagram: all } = now();
      commit({
        diagram: {
          ...all,
          pages: all.pages.map((one) => named(one, id, name)),
        },
      });
    },
    removePage(id: string): void {
      const { diagram: all, page: shown } = now();
      const at = all.pages.findIndex((one) => one.id === id);
      if (at === -1 || all.pages.length < 2) return;
      const pages = all.pages.filter((one) => one.id !== id);
      const next = shown === id ? (pages[Math.max(0, at - 1)]?.id ?? '') : shown;
      commit({ diagram: { ...all, pages }, page: next, selection: [] });
    },
    bounds(ids?: readonly string[]) {
      return boundsOfAll(this.scene(), ids);
    },
    /** The same on a page that is not shown. */
    boundsIn: (other: Page, ids: readonly string[]) =>
      boundsOfAll(sceneOf(other, { measure, live: false }), ids),
    /** The way that a line would have on another state of the page. */
    wayIn: (other: Page, id: string): readonly Point[] =>
      sceneOf(other, drawing, scene).lines.get(id)?.points ?? [],
  };
}
