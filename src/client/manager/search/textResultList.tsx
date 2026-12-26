/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** What the search found in the catalog's text, below the tree. */
import { ComponentIcon, FileIcon, FileTextIcon, FilterIcon, SettingsIcon } from '#ui/icons';
import { Button, Link } from '#ui/jsx';

import { t } from '../../i18n';
import type { App } from '../app';
import { Icon } from '../icon';
import { openTextHit, showMoreTexts, type TextResults } from './textResults';
import type { Piece, TextHit } from './textSearch';

import s from './textResults.module.css';

const ICONS = {
  page: FileTextIcon,
  component: ComponentIcon,
  prop: SettingsIcon,
  story: FileIcon,
  tag: FilterIcon,
} as const;

const LABELS = {
  page: 'Docs page',
  component: 'Component',
  prop: 'Prop',
  story: 'Story',
  tag: 'Tag',
} as const;

function Pieces({ of }: { of: Piece[] }) {
  return of.map(({ text, hit, at }) => (hit ? <mark key={at}>{text}</mark> : text));
}

function Result({ app, hit }: { app: App; hit: TextHit }) {
  const { entry, kind, title, path, text } = hit;
  return (
    <li>
      <Link
        className={s['result']}
        href={`?path=/${entry.type}/${entry.id}`}
        data-kind={kind}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          openTextHit(app, hit);
        }}
      >
        <Icon name={ICONS[kind]} />
        <span class={s['body']}>
          <span>
            <Pieces of={title} />
          </span>
          <span class={s['path']}>{`${t(LABELS[kind])} · ${path}`}</span>
          {text.length === 0 ? null : (
            <span class={s['text']}>
              <Pieces of={text} />
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}

export function TextResultList({ app, results }: { app: App; results: TextResults }) {
  const { hits, total, loading } = results;
  if (loading) return <p class={s['note']}>{t('Searching docs and descriptions…')}</p>;
  if (total === 0) return null;
  return (
    <section class={s['results']} aria-labelledby="soroe-text-results">
      <h2 id="soroe-text-results" class={s['heading']}>
        {t('In docs and descriptions')}
        <span>{total}</span>
      </h2>
      <ul>
        {hits.map((hit) => (
          <Result key={hit.key} app={app} hit={hit} />
        ))}
      </ul>
      {hits.length < total ? (
        <Button onClick={() => showMoreTexts(app)}>{t('Show more')}</Button>
      ) : null}
    </section>
  );
}
