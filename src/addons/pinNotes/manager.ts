import { drawing } from '#ui';
/**
 * Pin notes addon (manager): notes on elements of stories for a design review. A toolbar button and the
 * `N` shortcut to point at an element, and a Notes panel that copies the notes as Markdown, for a pull
 * request or an AI agent. There is no server: the notes stay in this browser.
 */
import { pin } from '#ui/drawings';
import { pin as solidPin } from '#ui/drawingsSolid';

import { t } from '../../client/i18n';
import { storyOnly, withoutStory } from '../../client/manager/storyOnly';
import { copy } from '../../client/manager/ui';
import { STORY_CHANGED } from '../../coreEvents';
import { addons, type API, toolButton, types } from '../../manager';
import { type Note, pinsOf, type Place, readNotes, saveNotes, toMarkdown } from './notes';
import { noteForm, notesPanel } from './panel';
import { ADDON_ID, PICK, PICKED, READY, SHOW, type Target } from './shared';

const PIN_ICON = drawing(pin, solidPin);
const PANEL_ID = `${ADDON_ID}/panel`;

function placeOf(target: Target, api: API): Place | undefined {
  const story = api.getCurrentStoryData();
  if (story === undefined) return undefined;
  return {
    ...target,
    storyId: story.id,
    story: `${story.title.split('/').at(-1) ?? story.title} / ${story.name}`,
    importPath: story.importPath.replace(/^\.\//u, ''),
    url: location.href,
  };
}

addons.register(ADDON_ID, (api) => {
  let notes: Note[] = readNotes();
  /** The form for a new note. */
  let form: HTMLElement | undefined;
  let picking = false;
  /** The panel as drawn. It stays while something else in the catalog changes, with its focus. */
  let panel: { el: HTMLElement; storyId: string | undefined } | undefined;

  const storyId = (): string | undefined => api.getCurrentStoryData()?.id;
  const changed = (): void => {
    panel = undefined;
    api.refresh();
  };
  const update = (next: Note[]): void => {
    notes = next;
    saveNotes(notes);
    api.emit(SHOW, pinsOf(notes, storyId()));
    changed();
  };
  const setPicking = (on: boolean): void => {
    picking = on;
    api.refresh();
  };
  const pick = (): void => {
    if (withoutStory()) return;
    setPicking(!picking);
    api.emit(PICK, picking);
  };
  const write = (place: Place): void => {
    form = noteForm(place, form?.querySelector('textarea')?.value ?? '', {
      save: (note) => {
        form = undefined;
        update([...notes, { ...place, note }]);
      },
      cancel: () => {
        form = undefined;
        changed();
      },
    });
    changed();
  };

  api.on(PICKED, (target?: Target) => {
    setPicking(false);
    const place = target === undefined ? undefined : placeOf(target, api);
    if (place === undefined) return;
    api.togglePanel(true);
    api.setSelectedPanel(PANEL_ID);
    write(place);
    // The canvas has the focus; the text comes next
    form?.querySelector('textarea')?.focus();
  });
  api.on(READY, (id: string) => {
    api.emit(SHOW, pinsOf(notes, id));
  });
  api.on(STORY_CHANGED, () => {
    if (picking) setPicking(false);
  });
  // Another tab with this catalog wrote a note
  globalThis.addEventListener('storage', () => {
    notes = readNotes();
    api.emit(SHOW, pinsOf(notes, storyId()));
    changed();
  });
  void api.setAddonShortcut('pin-notes', {
    label: `${t('Add a note')} [N]`,
    defaultShortcut: ['N'],
    actionName: 'pick',
    showInMenu: false,
    action: pick,
  });
  addons.add(`${ADDON_ID}/tool`, {
    type: types.TOOL,
    title: 'Notes',
    render: () =>
      toolButton({
        icon: PIN_ICON,
        label: storyOnly(`${t('Add a note')} [N]`),
        onClick: pick,
        pressed: picking,
        disabled: withoutStory(),
      }),
  });
  addons.add(PANEL_ID, {
    type: types.PANEL,
    title: () => (notes.length === 0 ? t('Notes') : `${t('Notes')} (${String(notes.length)})`),
    match: ({ viewMode }) => viewMode === 'story',
    render: () => {
      const id = storyId();
      if (panel?.storyId !== id || panel === undefined) {
        const el = notesPanel(notes, form, id, {
          pick,
          remove: (note) => update(notes.filter((n) => n !== note)),
          removeAll: () => update([]),
          copy: () => void copy(toMarkdown(notes), t('Notes copied')),
          open: (story) => api.selectStory(story),
        });
        panel = { el, storyId: id };
      }
      return panel.el;
    },
  });
});
