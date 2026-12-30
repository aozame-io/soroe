/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/**
 * The keyboard shortcuts page (`?path=/settings/shortcuts`), as Storybook's: focus a field, press
 * the new keys, leave the field to save. Backspace restores the default; a binding another command
 * already has is refused.
 */
import { useRef, useState } from '#preact';
import { cx } from '#ui';
import { CheckIcon } from '#ui/icons';
import { Button, TextField } from '#ui/jsx';

import { t } from '../../common/i18n';
import { Icon } from '../icon';
import { registry } from '../registry';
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

/** A command whose keys cannot be changed. */
function FixedRow({ command }: { command: Command }) {
  return (
    <div class={s['shortcut-row']}>
      <span>{command.label}</span>
      <TextField
        className={s['shortcut-input']}
        aria-label={command.label}
        aria-disabled="true"
        title={t('This shortcut cannot be changed.')}
        value={keysLabel(keysOf(command.id, command.defaults))}
        readOnly
      />
      <span class={s['shortcut-mark']} aria-hidden="true" />
    </div>
  );
}

/** `typed` is what the field shows while it has the focus. */
type Editing = { typed?: string; mark?: 'valid' | 'error' };

function Row({ command, all }: { command: Command; all: Command[] }) {
  const { id, label, defaults } = command;
  const [editing, setEditing] = useState<Editing>({});
  const { typed, mark } = editing;
  /** The keys to save when the field is left. The event that leaves it can come before a redraw. */
  const pendingRef = useRef<KeyCollection | undefined>(undefined);
  const onKeyDown = (e: KeyboardEvent & { currentTarget: HTMLInputElement }): void => {
    if (e.key === 'Tab') return; // to the next field, which saves this one
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Backspace') {
      restoreShortcut(id);
      pendingRef.current = undefined;
      setEditing({ mark: 'valid' });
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
    const taken = all.some((c) => c.id !== id && sameKeys(keysOf(c.id, c.defaults), keys));
    pendingRef.current = taken ? undefined : keys;
    setEditing({ typed: keysLabel(keys), ...(taken ? { mark: 'error' } : {}) });
  };
  const errorId = `soroe-shortcut-error-${id}`;
  return (
    <div class={s['shortcut-row']}>
      <span>{label}</span>
      <TextField
        className={s['shortcut-input']}
        invalid={mark === 'error'}
        aria-label={label}
        aria-describedby={mark === 'error' ? errorId : undefined}
        value={typed ?? keysLabel(keysOf(id, defaults))}
        placeholder={t('Type keys')}
        spellcheck={false}
        readOnly
        onFocus={() => {
          pendingRef.current = undefined;
          setEditing({ typed: '' });
        }}
        onKeyDown={onKeyDown}
        onBlur={() => {
          const keys = pendingRef.current;
          pendingRef.current = undefined;
          if (keys !== undefined) setShortcut(id, keys);
          setEditing(keys === undefined ? {} : { mark: 'valid' });
        }}
      />
      <span class={s['shortcut-mark']} aria-hidden="true">
        {mark === 'valid' ? <Icon name={CheckIcon} /> : null}
      </span>
      {mark === 'error' ? (
        <span id={errorId} class={s['shortcut-error']} role="alert">
          {t('Another command already has these keys.')}
        </span>
      ) : null}
    </div>
  );
}

export function ShortcutsPage() {
  /** Counts the times everything was restored: the rows then start anew, without their marks. */
  const [restored, setRestored] = useState(0);
  const all = commands();
  return (
    <div class={s['shortcuts']}>
      <h1>{t('Keyboard shortcuts')}</h1>
      <div key={restored} class={s['shortcut-grid']}>
        <div class={cx(s['shortcut-row'], s['shortcut-head'])}>
          <span>{t('Commands')}</span>
          <span>{t('Shortcut')}</span>
        </div>
        {all.map((command) =>
          FIXED_SHORTCUTS.has(command.id) ? (
            <FixedRow key={command.id} command={command} />
          ) : (
            <Row key={command.id} command={command} all={all} />
          ),
        )}
      </div>
      <Button
        id="restoreDefaultsHotkeys"
        onClick={() => {
          restoreAllShortcuts();
          setRestored(restored + 1);
        }}
      >
        {t('Restore defaults')}
      </Button>
    </div>
  );
}
