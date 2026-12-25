/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ArrowDownIcon, ArrowUpIcon, CloseIcon } from '#icons';
import { useEffect, useLayoutEffect, useRef, useState } from '#jsx';
import { SearchField, ToolButton } from '#soroe-ui';

import { isComposing } from './editor/composing';
import { found } from './editor/search';
import type { Stage } from './editor/stage';
import { valueOf, type FieldEvent } from './events';
import type { DiagramWords } from './words';

import s from './diagram.module.css';

export type SearchBarProps = {
  /** Another number puts the focus into the field. */
  asked: number;
  stage: Stage;
  words: DiagramWords;
  onClose: () => void;
};

/** Finds texts of the drawing, and goes from one to the next. */
export function SearchBar({ asked, stage, words, onClose }: SearchBarProps) {
  const [wanted, setWanted] = useState('');
  const [at, setAt] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const field = ref.current?.querySelector('input');
    field?.focus();
    field?.select();
  }, [asked]);
  const { editor, commands } = stage;
  const all = found(editor.diagram(), wanted);
  // An edit may have taken some away
  const now = Math.min(at, Math.max(0, all.length - 1));
  const go = (list: typeof all, to: number): void => {
    const next = list[to];
    setAt(to);
    if (next === undefined) return;
    if (next.page !== editor.page().id) editor.showPage(next.page);
    editor.select([next.id]);
    commands.show();
  };
  const step = (by: 1 | -1): void => {
    if (all.length > 0) go(all, (now + by + all.length) % all.length);
  };
  const press = (event: KeyboardEvent): void => {
    if (isComposing(event)) return;
    if (event.key === 'Enter') step(event.shiftKey ? -1 : 1);
    else if (event.key === 'Escape') onClose();
    else return;
    event.preventDefault();
  };
  // One listener for all of the time: hono/jsx leaves a gap between taking one off and putting the next one on
  const pressRef = useRef(press);
  // Not `useEffect`: an Enter that comes before the next frame would go on in the list as it was before
  useLayoutEffect(() => {
    pressRef.current = press;
  });
  useEffect(() => {
    const field = ref.current?.querySelector('input');
    const listen = (event: KeyboardEvent): void => pressRef.current(event);
    field?.addEventListener('keydown', listen);
    return () => {
      field?.removeEventListener('keydown', listen);
    };
  }, []);
  return (
    <div ref={ref} className={s['search']} role="search">
      <SearchField
        className={s['search-field']}
        aria-label={words.search}
        onInput={(event: FieldEvent) => {
          const next = valueOf(event);
          setWanted(next);
          go(found(editor.diagram(), next), 0);
        }}
      />
      <span className={s['search-count']} role="status">
        {wanted.trim() === '' ? '' : words.found(all.length === 0 ? 0 : now + 1, all.length)}
      </span>
      <ToolButton
        icon={<ArrowUpIcon />}
        label={words.previous}
        disabled={all.length === 0}
        onClick={() => step(-1)}
      />
      <ToolButton
        icon={<ArrowDownIcon />}
        label={words.next}
        disabled={all.length === 0}
        onClick={() => step(1)}
      />
      <ToolButton icon={<CloseIcon />} label={words.closeSearch} onClick={onClose} />
    </div>
  );
}
