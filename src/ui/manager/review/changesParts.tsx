/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** What the grid page says about what changed (./gridChanges.ts). */
import { Badge } from '#ui/jsx';

import type { ChangedDoc } from '../../../shared/options/reviews';
import type { StoryIndex } from '../../../shared/types';
import { t } from '../../common/i18n';
import type { Change } from '../grid/gridEntries';
import { InlineMarkdown } from '../inlineMarkdown';
import { type ChosenList, sinceWhen } from './changedStories';
import { nameOf, source, sources } from './compareSource';
import { Points } from './compareView';
import { DocsRows } from './docsCompare';

import s from './changesParts.module.css';

/** Changed files whose effect the list of stories cannot show. */
function Files({ text, files }: { text: string; files: string[] }) {
  if (files.length === 0) return null;
  return (
    <div class={s['files']}>
      <p>{text}</p>
      <ul>
        {files.map((file) => (
          <li key={file}>
            <code>{file}</code>
          </li>
        ))}
      </ul>
    </div>
  );
}

type NotesProps = {
  list: ChosenList;
  /** Nothing else shows than what changed, so it is said since when. */
  only: boolean;
  onSource: (id: string) => void;
};

/** Since when, and what the list of stories cannot tell. */
export function Notes({ list, only, onSource }: NotesProps) {
  const from = source();
  const several = sources.length > 1;
  return (
    <div class={s['notes']}>
      {only || several ? (
        <p class={s['since']}>
          {only ? (
            <span>
              <InlineMarkdown text={sinceWhen(list, from === undefined ? '' : nameOf(from))} />
            </span>
          ) : null}
          {several ? <Points labelled onSource={onSource} /> : null}
        </p>
      ) : null}
      <Files
        text={t('Every story uses these changed files, so look through the others too:')}
        files={list.shared}
      />
      <Files text={t('No story uses these changed files:')} files={list.unreachable} />
    </div>
  );
}

type PagesProps = { docs: ChangedDoc[]; index: StoryIndex; open: (id: string) => void };

/** The docs pages that changed, deleted ones too. */
export function Pages({ docs, index, open }: PagesProps) {
  return (
    <section class={s['pages']} aria-label={t('Docs pages')}>
      <h2>
        {t('Docs pages')} <span>{docs.length}</span>
      </h2>
      <DocsRows docs={docs} index={index} open={open} />
    </section>
  );
}

/** How a cell differs from before. */
export function ChangeMark({ change }: { change: Change }) {
  const name = { new: t('New'), modified: t('Modified'), affected: t('Related') }[change];
  return <Badge>{name}</Badge>;
}
