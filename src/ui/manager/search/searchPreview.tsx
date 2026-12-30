/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** Beside the results of the search: the page or story of the chosen row, at the words it was found by. */
import { useEffect, useRef } from '#preact';
import { Empty } from '#ui/jsx';

import { t } from '../../common/i18n';
import { refEntryOf } from '../sidebar/refs';
import { previewFrame, type PreviewFrame } from './previewFrame';
import type { SearchRow } from './searchRows';

import s from './searchWindow.module.css';

export function SearchPreview({ row }: { row: SearchRow | undefined }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<PreviewFrame | null>(null);
  // Its page is on another origin, which does not listen to this one
  const isElsewhere = row !== undefined && refEntryOf(row.entry.id) !== undefined;
  useEffect(() => {
    if (box.current === null) return undefined;
    const made = previewFrame(box.current);
    frame.current = made;
    return () => made.stop();
  }, []);
  useEffect(() => {
    frame.current?.show(isElsewhere ? undefined : row);
    // oxlint-disable-next-line react/exhaustive-deps -- each drawing makes new rows; the key tells whether it is another
  }, [row?.key, isElsewhere]);
  return (
    <div class={s['preview']} aria-hidden="true">
      <div ref={box} />
      {isElsewhere ? <Empty>{t('No preview: this is from another catalog.')}</Empty> : null}
    </div>
  );
}
