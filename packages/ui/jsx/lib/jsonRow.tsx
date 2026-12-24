/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronRightIcon } from '#icons';
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Icon } from '../icon';
import type { TreeRow } from '../treeRowView';
import { Highlight } from './highlight';
import type { JsonKind } from './json';
import { rowText, type JsonItem } from './jsonItems';
import type { Words } from './words';

import s from './jsonViewer.module.css';

const LOOKS: Record<JsonKind, string | undefined> = {
  string: s['is-string'],
  number: s['is-number'],
  boolean: s['is-word'],
  null: s['is-word'],
  object: undefined,
  array: undefined,
};

const markedBy = (looked: readonly string[], part: string): ReactNode =>
  looked.length === 0 ? part : <Highlight query={looked}>{part}</Highlight>;

/** What draws the rows of a tree of JSON: the key, and the value or how much is in it. */
export const jsonRow =
  (text: string, words: Words, looked: readonly string[], pins?: ReadonlyMap<string, ReactNode>) =>
  ({ item, level, open, selected }: TreeRow<JsonItem>): ReactNode => {
    const { key, node, title } = item;
    const count = node?.entries?.length;
    const pin = pins?.get(item.id);
    return (
      <div className={cx(s['row'], selected && s['is-selected'])}>
        <span
          className={s['indent']}
          style={{ width: `calc(${String(level - 1)} * var(--soroe-space-xl))` }}
        />
        <span className={cx(s['arrow'], open && s['is-open'])}>
          {(count ?? 0) > 0 || node === undefined ? (
            <Icon name={ChevronRightIcon} size="s" />
          ) : null}
        </span>
        <span className={cx(s['line'], pin !== undefined && s['is-noted'])} dir="ltr">
          {node === undefined ? <span className={s['place']}>{`[${title}]`}</span> : null}
          {node === undefined || key === undefined ? null : (
            <>
              <span className={typeof key === 'string' ? s['key'] : s['place']}>
                {typeof key === 'string' ? markedBy(looked, key === '' ? '""' : key) : title}
              </span>
              {': '}
            </>
          )}
          {node === undefined ? null : count === undefined ? (
            <span className={LOOKS[node.kind]}>{markedBy(looked, rowText(text, node))}</span>
          ) : (
            <span className={s['count']}>
              {node.kind === 'object'
                ? `{ ${words.jsonKeys(count)} }`
                : `[ ${words.jsonValues(count)} ]`}
            </span>
          )}
        </span>
        {pin === undefined ? null : <span className={s['pin']}>{pin}</span>}
      </div>
    );
  };
