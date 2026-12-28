/** The addon's UI half: the Compose panel of the screens. The canvas is edited while the panel is shown. */
import { addons, type API, types } from '@soroe/soroe/manager';

import { writeScreen } from './file';
import { Drawn, Drop, NodeId, Own, Saved } from './model/messages';
import { read, readJson } from './model/values';
import { createPanel, type Model } from './panel';
import { ADDON_ID, type Draft, EVENTS, PANEL_ID, PARAM_KEY, type Save } from './shared';
import {
  added,
  drawn,
  dropped,
  picked,
  placed,
  propSet,
  redo,
  removed,
  type State,
  stepped,
  undo,
} from './state';
import { t } from './texts';

const SCREEN_TAG = 'screen';

/** Tells when an element gets shown or hidden: the panel is taken off the page when another one opens. */
function watchShown(el: Element, tell: (shown: boolean) => void): void {
  new IntersectionObserver((entries) => {
    tell(entries.at(-1)?.isIntersecting === true);
  }).observe(el);
}

export function register(api: API): void {
  /** By the key of the file: a screen keeps its steps while another one is open. */
  const states = new Map<string, State>();
  let canSave = false;
  let shown = false;
  /** What was last said about a screen, by its key. */
  const notes = new Map<string, Model['message']>();
  const asked = new Set<string>();
  let count = 0;

  const currentKey = (): string | undefined => read(Own, api.getCurrentParameter(PARAM_KEY))?.key;
  const current = (): State | undefined => states.get(currentKey() ?? '');
  const newId = (): string => {
    count += 1;
    return `added.${String(count)}`;
  };

  const tellCanvas = ({ key, root, selected }: State): void => {
    const draft: Draft = { key, root, selected, editing: shown };
    // As text: a deep tree would be cut on its way
    api.emit(EVENTS.DRAFT, JSON.stringify(draft));
  };
  const draw = (): void => {
    view.update({ state: current(), canSave, message: notes.get(currentKey() ?? '') });
  };
  const set = (state: State, note?: Model['message']): void => {
    states.set(state.key, state);
    notes.set(state.key, note);
    tellCanvas(state);
    draw();
  };
  const act =
    <A extends unknown[]>(change: (state: State, ...args: A) => State) =>
    (...args: A): void => {
      const state = current();
      if (state !== undefined) set(change(state, ...args));
    };
  const save = (as?: string): void => {
    const state = current();
    if (state === undefined) return;
    const { key, title, root } = state;
    const request: Save = {
      key,
      screen: writeScreen({ title, root }),
      ...(as !== undefined && { as }),
    };
    api.emit(EVENTS.SAVE, request);
  };

  const view = createPanel({
    add: act((state, part) => added(state, part, newId())),
    select: act(picked),
    step: act(stepped),
    place: act(placed),
    remove: act(removed),
    setProp: act(propSet),
    undo: act(undo),
    redo: act(redo),
    save: () => {
      save();
    },
    saveAs: save,
    copied: () => {
      notes.set(currentKey() ?? '', { text: t('Copied') });
      draw();
    },
  });

  watchShown(view.el, (now) => {
    if (shown === now) return;
    shown = now;
    const state = current();
    if (state !== undefined) tellCanvas(state);
  });

  api.on(EVENTS.READY, () => {
    canSave = true;
    draw();
  });
  api.on(EVENTS.DRAWN, (text: string) => {
    const told = readJson(Drawn, text);
    if (told === undefined) return;
    const state = drawn(states.get(told.key), told);
    states.set(told.key, state);
    const behind =
      told.editing !== shown || JSON.stringify(told.root) !== JSON.stringify(state.root);
    if (behind) tellCanvas(state);
    draw();
  });
  api.on(EVENTS.SELECT, (value: unknown) => {
    const id = read(NodeId, value);
    if (id !== undefined) act(picked)(id);
  });
  api.on(EVENTS.DROP, (value: unknown) => {
    const drop = read(Drop, value);
    if (drop !== undefined) act((state) => dropped(state, drop, newId()))();
  });
  api.on(EVENTS.SAVED, (value: unknown) => {
    const { key, error, as } = read(Saved, value) ?? {};
    const state = states.get(key ?? '');
    if (key === undefined || state === undefined) return;
    if (error !== undefined)
      notes.set(key, { text: t('Could not save: {error}', { error }), bad: true });
    else if (as === undefined) {
      states.set(key, { ...state, saved: state.root });
      notes.set(key, { text: t('Saved') });
    } else notes.set(key, { text: t('Saved as {name}', { name: as }) });
    draw();
  });

  addons.add(PANEL_ID, {
    type: types.PANEL,
    title: () => t('Compose'),
    match: ({ storyId }) => api.getData(storyId ?? '')?.tags.includes(SCREEN_TAG) === true,
    render: () => {
      // The dev server may not have been listening yet; a built catalog never answers
      if (!canSave) api.emit(EVENTS.HELLO);
      const key = currentKey();
      // The canvas may have drawn the screen before this panel was there
      if (key !== undefined && !states.has(key) && !asked.has(key)) {
        asked.add(key);
        api.emit(EVENTS.ASK);
      }
      draw();
      return view.el;
    },
  });
}

addons.register(ADDON_ID, register);
