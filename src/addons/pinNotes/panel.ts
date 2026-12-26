import { button, drawing, empty, h, muted, panelHeader } from '#ui';
/** The Notes panel: the form for a new note, and the notes by story. */
import { pin, trash } from '#ui/drawings';
import { pin as solidPin, trash as solidTrash } from '#ui/drawingsSolid';

import { t } from '../../client/i18n';
import { icon } from '../../client/icons';
import { byStory, type Note, type Place } from './notes';

import s from './pinNotes.module.css';

export type PanelActions = {
  pick: () => void;
  remove: (note: Note) => void;
  removeAll: () => void;
  copy: () => void;
  open: (storyId: string) => void;
};

/** What a note is about, under its text. */
const about = ({ name, text, width, height }: Place): HTMLElement =>
  muted(
    h('code', null, name),
    `${text === '' ? '' : ` “${text}”`} · ${String(width)}×${String(height)}`,
  );

/** The form for a new note. The caller keeps the element, so that a half-written note survives redraws. */
export function noteForm(
  draft: Place,
  written: string,
  { save, cancel }: { save: (note: string) => void; cancel: () => void },
): HTMLElement {
  const input = h('textarea', { rows: 3, 'aria-label': t('Note'), placeholder: t('Note') });
  input.value = written;
  const send = (): void => {
    const note = input.value.trim();
    if (note === '') input.focus();
    else save(note);
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      send();
    } else if (e.key === 'Escape') cancel();
    // The keys of the catalog do not fire while writing
    e.stopPropagation();
  });
  return h(
    'div',
    { class: s['form'] },
    h('div', null, h('strong', null, draft.story), ' ', about(draft)),
    input,
    h(
      'div',
      { class: s['actions'] },
      button({ onClick: send }, t('Add note')),
      button({ onClick: cancel }, t('Cancel')),
    ),
  );
}

const line = (note: Note, { remove }: PanelActions): HTMLElement =>
  h(
    'li',
    null,
    h(
      'div',
      { class: s['note'] },
      h('div', null, h('p', null, note.note), about(note)),
      button(
        {
          'aria-label': `${t('Delete note')}: ${note.note}`,
          title: t('Delete note'),
          onClick: () => remove(note),
        },
        icon(drawing(trash, solidTrash)),
      ),
    ),
  );

/** Asks once more, in its place: deleted notes do not come back. */
function removeAllButton(removeAll: () => void): HTMLElement {
  let sure = false;
  const el = button(
    {
      onClick: () => {
        if (sure) removeAll();
        sure = true;
        el.textContent = t('Really delete all?');
      },
      onBlur: () => {
        sure = false;
        el.textContent = t('Delete all');
      },
    },
    t('Delete all'),
  );
  return el;
}

export function notesPanel(
  notes: readonly Note[],
  form: HTMLElement | undefined,
  storyId: string | undefined,
  actions: PanelActions,
): HTMLElement {
  const add = button({ onClick: actions.pick }, icon(drawing(pin, solidPin)), t('Add a note'));
  if (notes.length === 0 && form === undefined)
    return empty(
      { actions: add },
      h('p', null, t('Point at an element in the story and write what should change.')),
    );
  // The story on screen first: its pins have these numbers
  const groups = byStory(notes).toSorted(
    ([a], [b]) => Number(b.storyId === storyId) - Number(a.storyId === storyId),
  );
  return h(
    'div',
    null,
    panelHeader(
      add,
      notes.length === 0
        ? null
        : h(
            'div',
            { class: s['actions'] },
            button({ onClick: actions.copy }, icon('copy'), t('Copy as Markdown')),
            removeAllButton(actions.removeAll),
          ),
    ),
    form ?? null,
    groups.map(([first, group]) =>
      h(
        'section',
        { class: s['story'] },
        h(
          'h3',
          null,
          first.storyId === storyId
            ? first.story
            : button({ onClick: () => actions.open(first.storyId) }, first.story),
        ),
        h(
          'ol',
          null,
          group.map((note) => line(note, actions)),
        ),
      ),
    ),
  );
}
