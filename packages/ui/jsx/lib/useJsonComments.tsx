/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
/** The comments of a `JsonViewer`: which values have one, and what the tree and the list need for them. */
import { MessageIcon } from '#icons';
import { useMemo, type ReactNode } from '#jsx';

import { Button } from '../button';
import { Icon } from '../icon';
import type { CommentAreaProps } from './commentArea';
import { CommentPin } from './commentMarks';
import type { Comments } from './commentTypes';
import { useWords } from './context';
import type { JsonNode } from './json';
import { itemWith, type JsonItem } from './jsonItems';
import { locateValues, placeOfValue, type JsonPlace } from './jsonPlaces';
import { useComments } from './useComments';

type File = {
  text: string;
  root: JsonNode | undefined;
  items: readonly JsonItem[];
  /** The value that is chosen, else the whole file. */
  chosen: JsonItem | undefined;
  /** Chooses a value and brings it into sight. */
  onGoTo: (id: string) => void;
};
type Noted = {
  area: Omit<CommentAreaProps<JsonPlace>, 'children'>;
  /** The pins, by the ids of the items they are on. */
  pins: ReadonlyMap<string, ReactNode> | undefined;
  /** Takes a press on a value while somebody is asked to point at one. */
  onPick: ((id: string) => void) | undefined;
  action: ReactNode;
};

export function useJsonComments(comments: Comments<JsonPlace> | undefined, file: File): Noted {
  const { text, root, items, chosen, onGoTo } = file;
  const words = useWords();
  const state = useComments<JsonPlace>();
  const { selected } = state;
  const threads = comments?.threads;
  const located = useMemo(
    () => (root === undefined ? undefined : locateValues(text, root, threads ?? [])),
    [text, root, threads],
  );
  const pins = useMemo(() => {
    if (threads === undefined) return undefined;
    const own = new Map<string, ReactNode>();
    for (const thread of threads) {
      const spot = located?.get(thread.id);
      const isChosen = thread.id === selected;
      if (typeof spot !== 'object' || (thread.resolved === true && !isChosen)) continue;
      // One mark for a value: that of the chosen thread, else of the first. The list has the others beside it
      if (isChosen || !own.has(spot.id))
        own.set(spot.id, <CommentPin thread={thread} state={state} />);
    }
    return own;
  }, [threads, located, state, selected]);

  const start = (item: JsonItem | undefined): void => {
    // A group is only a part of a list
    if (root === undefined || (item !== undefined && item.node === undefined)) return;
    state.start(placeOfValue(text, root, item?.path ?? '$', item?.id ?? ''));
  };
  const spotOf = (id: string) => {
    const spot = located?.get(id);
    return typeof spot === 'object' ? spot : undefined;
  };
  const path = chosen?.path ?? '$';
  const canAdd = comments?.onAdd !== undefined && root !== undefined;
  const whole = useMemo(
    () => (canAdd ? placeOfValue(text, root, path, chosen?.id ?? '') : undefined),
    [canAdd, text, root, path, chosen?.id],
  );
  const label = words.commentOnPlace(path);
  return {
    area: {
      comments,
      state,
      placeLabel: (place, thread) =>
        itemWith(items, thread === undefined ? undefined : spotOf(thread.id)?.id)?.path ??
        place.path,
      orderOf: ({ id }) => spotOf(id)?.node.from ?? Infinity,
      isLost: ({ id }) => located?.get(id) === 'lost',
      onShow: ({ id }) => {
        const spot = spotOf(id);
        if (spot !== undefined && spot.id !== '') onGoTo(spot.id);
      },
      onNew: () => {
        if (chosen?.node === undefined) state.pick(true);
        else start(chosen);
      },
      pickHint: words.pressValue,
      whole: whole === undefined ? undefined : { label, place: whole },
    },
    pins,
    onPick: canAdd && state.isPicking ? (id) => start(itemWith(items, id)) : undefined,
    action:
      canAdd && (chosen === undefined || chosen.node !== undefined) ? (
        <Button aria-label={label} onClick={() => start(chosen)}>
          <Icon name={MessageIcon} />
          {words.commentOn}
        </Button>
      ) : null,
  };
}
