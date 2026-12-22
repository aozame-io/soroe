/**
 * The keyboard shortcuts page (`?path=/settings/shortcuts`), as Storybook's: focus a field, press
 * the new keys, leave the field to save. Backspace restores the default; a binding another command
 * already has is refused.
 */
import { button, cx, h, toggleClass } from '#ui';

import { t } from '../i18n';
import { registry } from './registry';
import type { KeyCollection } from './shortcut';
import {
  eventToShortcut,
  FIXED_SHORTCUTS,
  keysLabel,
  keysOf,
  restoreAllShortcuts,
  restoreShortcut,
  sameKeys,
  setShortcut,
  shortcutLabels,
} from './shortcuts';

import s from './settings.module.css';

type Command = { id: string; label: string; defaults?: KeyCollection | undefined };

/** Core commands, then the shortcuts addons registered with `api.setAddonShortcut`. */
function commands(): Command[] {
  const core = Object.entries(shortcutLabels()).map(([id, label]) => ({ id, label }));
  const addons = [...registry().shortcuts.values()].map(({ id, label, keys }) => ({
    id,
    label,
    defaults: keys,
  }));
  return [...core, ...addons];
}

function row(command: Command, all: Command[]): HTMLElement {
  const fixed = FIXED_SHORTCUTS.has(command.id);
  const current = (): KeyCollection => keysOf(command.id, command.defaults);
  let pending: KeyCollection | undefined;
  const mark = h('span', { class: s['shortcut-mark'], 'aria-hidden': 'true' });
  const input = h('input', {
    class: s['shortcut-input'],
    'aria-label': command.label,
    'aria-disabled': fixed ? 'true' : null,
    title: fixed ? t('This shortcut cannot be changed.') : null,
    value: keysLabel(current()),
    placeholder: t('Type keys'),
    spellcheck: 'false',
    readonly: true,
  });
  const show = (state: 'valid' | 'error' | ''): void => {
    toggleClass(input, s['is-error'], state === 'error');
    input.setAttribute('aria-invalid', String(state === 'error'));
    mark.textContent = state === 'valid' ? '✓' : '';
  };
  if (!fixed) {
    input.addEventListener('focus', () => {
      pending = undefined;
      input.value = '';
      show('');
    });
    input.addEventListener('keydown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Backspace') {
        restoreShortcut(command.id);
        input.blur();
        return;
      }
      const keys = eventToShortcut({
        key: e.key,
        code: e.code,
        alt: e.altKey,
        shift: e.shiftKey,
        meta: e.metaKey || e.ctrlKey,
      });
      if (keys === undefined) return;
      const taken = all.some(
        (c) => c.id !== command.id && sameKeys(keysOf(c.id, c.defaults), keys),
      );
      pending = taken ? undefined : keys;
      input.value = keysLabel(keys);
      show(taken ? 'error' : '');
    });
    input.addEventListener('blur', () => {
      if (pending !== undefined) setShortcut(command.id, pending);
      const saved = pending !== undefined;
      pending = undefined;
      input.value = keysLabel(current());
      show(saved ? 'valid' : '');
    });
  }
  return h('div', { class: s['shortcut-row'] }, h('span', null, command.label), input, mark);
}

export function renderShortcutsPage(): Node {
  const root = h('div', { class: s['shortcuts'] });
  const render = (): void => {
    const all = commands();
    root.replaceChildren(
      h('h1', null, t('Keyboard shortcuts')),
      h(
        'div',
        { class: s['shortcut-grid'] },
        h(
          'div',
          { class: cx(s['shortcut-row'], s['shortcut-head']) },
          h('span', null, t('Commands')),
          h('span', null, t('Shortcut')),
        ),
        all.map((c) => row(c, all)),
      ),
      button(
        {
          id: 'restoreDefaultsHotkeys',
          onClick: () => {
            restoreAllShortcuts();
            render();
          },
        },
        t('Restore defaults'),
      ),
    );
  };
  render();
  return root;
}
