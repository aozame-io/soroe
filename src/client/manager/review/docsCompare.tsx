/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** Comparing docs pages: the bar and the changed lines over the canvas, and the rows in the list of changes. */
import { type ComponentChildren, useState } from '#preact';
import { Button, Disclosure, SegmentedControl, VisuallyHidden } from '#ui/jsx';

import type { ChangedDoc } from '../../../options/reviews';
import type { StoryIndex } from '../../../types';
import { t } from '../../i18n';
import { sources } from './compareSource';
import { Points } from './compareView';
import { countLines, drawDocsDiff, type DocsPage } from './docsChanges';

import compare from './compare.module.css';
import s from './docsCompare.module.css';

/** The lines that changed, or the page as it is now. */
export type DocsView = 'changes' | 'page';

type BarProps = {
  page: DocsPage;
  view: DocsView;
  onView: (view: DocsView) => void;
  onSource: (id: string) => void;
};

export function DocsBar({ page, view, onView, onSource }: BarProps) {
  return (
    <>
      {sources.length > 1 ? (
        <span class={compare['start']}>
          <Points onSource={onSource} />
        </span>
      ) : null}
      {page.kind === 'same' ? (
        <p class={compare['notice']} role="status">
          {t('This page has not changed since “{ref}”.', { ref: page.since })}
        </p>
      ) : (
        <span class={s['views']}>
          <SegmentedControl
            name="soroe-docs-view"
            label={t('How to show the page')}
            items={[
              { id: 'changes', title: t('Changed lines') },
              { id: 'page', title: t('Page') },
            ]}
            value={view}
            onChange={onView}
          />
        </span>
      )}
    </>
  );
}

/** The changed lines, in place of the page. */
export function LinesLayer({ children }: { children?: ComponentChildren }) {
  return <div class={s['layer']}>{children}</div>;
}

export function DocsLayer({ change }: { change: ChangedDoc }) {
  return <LinesLayer key={change.file}>{drawDocsDiff({ patch: change.patch })}</LinesLayer>;
}

function Counts({ patch }: { patch: string }) {
  const { added, removed } = countLines(patch);
  return (
    <span class={s['counts']}>
      <span aria-hidden="true" class={s['added']}>{`+${String(added)}`}</span>
      <span aria-hidden="true" class={s['removed']}>{`−${String(removed)}`}</span>
      <VisuallyHidden>
        {t('Lines added: {added}, removed: {removed}', { added, removed })}
      </VisuallyHidden>
    </span>
  );
}

type RowProps = { change: ChangedDoc; index: StoryIndex; onOpen: (() => void) | undefined };

function Row({ change, index, onOpen }: RowProps) {
  const [open, setOpen] = useState(false);
  const entry = change.status === 'deleted' ? undefined : index.entries[change.id];
  const mark = { new: t('New'), modified: undefined, deleted: t('Deleted') }[change.status];
  const title = (
    <span class={s['summary']}>
      <span class={s['title']}>
        <strong>{entry?.title ?? change.file.split('/').at(-1)}</strong>
        {mark === undefined ? null : <span class={s['mark']}>{mark}</span>}
        <code>{change.file}</code>
      </span>
      <Counts patch={change.patch} />
    </span>
  );
  return (
    // `toggle` does not bubble; the box around it still sees it on its way down
    <div
      class={s['row']}
      onToggleCapture={(e) => {
        if (e.target instanceof HTMLDetailsElement) setOpen(e.target.open);
      }}
    >
      <Disclosure title={title}>
        {open
          ? drawDocsDiff({
              patch: change.patch,
              actions:
                onOpen === undefined ? undefined : (
                  <Button size="s" onClick={onOpen}>
                    {t('Open the page')}
                  </Button>
                ),
            })
          : null}
      </Disclosure>
    </div>
  );
}

type RowsProps = { docs: ChangedDoc[]; index: StoryIndex; open: (id: string) => void };

/** The changed pages in the list of changes. Each opens to its lines, also one that is gone. */
export function DocsRows({ docs, index, open }: RowsProps) {
  return (
    <div class={s['rows']}>
      {docs.map((change) => (
        <Row
          key={change.file}
          change={change}
          index={index}
          onOpen={change.status === 'deleted' ? undefined : () => open(change.id)}
        />
      ))}
    </div>
  );
}
