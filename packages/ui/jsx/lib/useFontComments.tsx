/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { MessageIcon } from '#icons';
/** The comments of a `FontViewer`: which characters have one, and what the views and the list need for them. */
import { useMemo, useState, type ReactNode } from '#jsx';

import { Button } from '../button';
import { Icon } from '../icon';
import type { CommentAreaProps } from './commentArea';
import { CommentPin } from './commentMarks';
import type { CommentPlace, Comments, CommentThread } from './commentTypes';
import { useWords } from './context';
import type { FontInfo } from './fontFile';
import { codeOf } from './fontText';
import { useComments, type CommentsState } from './useComments';

import s from './fontViewer.module.css';

/** Where in a font a comment is, to be saved as JSON. */
export type FontPlace = CommentPlace & {
  /** The character it is about: `A`. Left out, it is about the font as a whole. */
  character?: string;
};

/** What the list of the characters needs. */
export type NotedCharacters = {
  /** How many open comments a character has, by its code. */
  counts: ReadonlyMap<number, number>;
  /** The one that is being commented on. */
  drafted: number | undefined;
  /** The one to go to. Another object each time, also for the same character. */
  goTo: { character: number } | undefined;
  onChoose: (character: number | undefined) => void;
  /** Stands below the chosen character: the marks of its comments, and the button for another. */
  below: (character: number) => ReactNode;
};
type Noted = {
  state: CommentsState<FontPlace>;
  area: Omit<CommentAreaProps<FontPlace>, 'children'>;
  characters: NotedCharacters | undefined;
};
type Given = {
  /** What is in the font, once it is there. */
  info: FontInfo | undefined;
  /** Whether the characters show: only then can one of them be meant. */
  isOnCharacters: boolean;
  onShowCharacters: () => void;
};

const codeIn = ({ character }: FontPlace): number | undefined => character?.codePointAt(0);
const nameOf = (code: number): string => `${String.fromCodePoint(code)} ${codeOf(code)}`;

export function useFontComments(comments: Comments<FontPlace> | undefined, given: Given): Noted {
  const { info, isOnCharacters, onShowCharacters } = given;
  const words = useWords();
  const state = useComments<FontPlace>();
  const [chosen, setChosen] = useState<number | undefined>(undefined);
  // Of this font only: another one may not have the character
  const [asked, setAsked] = useState<{ character: number; info: FontInfo } | undefined>(undefined);
  const goTo = asked?.info === info ? asked : undefined;
  const threads = comments?.threads;
  const has = useMemo(() => new Set(info?.characters), [info]);
  const counts = useMemo(() => {
    const own = new Map<number, number>();
    (threads ?? []).forEach(({ place, resolved }) => {
      const code = codeIn(place);
      if (code !== undefined && resolved !== true) own.set(code, (own.get(code) ?? 0) + 1);
    });
    return own;
  }, [threads]);

  const start = (code: number): void => state.start({ character: String.fromCodePoint(code) });
  const isShown = ({ id, place, resolved }: CommentThread<FontPlace>, code: number): boolean =>
    codeIn(place) === code && (resolved !== true || id === state.selected);
  return {
    state,
    area: {
      comments,
      state,
      placeLabel: (place) => {
        const code = codeIn(place);
        return code === undefined ? words.fontWhole : nameOf(code);
      },
      // Those about the font come before those about its characters
      orderOf: ({ place }) => codeIn(place) ?? -1,
      isLost: ({ place }) => {
        const code = codeIn(place);
        // Without a look into the file nobody knows
        return code !== undefined && info?.read === true && !has.has(code);
      },
      onShow: ({ place }) => {
        const code = codeIn(place);
        if (code === undefined || info === undefined || !has.has(code)) return;
        onShowCharacters();
        setAsked({ character: code, info });
      },
      onNew: () => {
        if (isOnCharacters && chosen !== undefined) start(chosen);
        else state.start({});
      },
      // Nobody has to point: a character is chosen before
      pickHint: '',
    },
    characters:
      comments === undefined
        ? undefined
        : {
            counts,
            drafted: state.draft === undefined ? undefined : codeIn(state.draft),
            goTo,
            onChoose: setChosen,
            below: (code) => (
              <div className={s['notes']}>
                {(threads ?? [])
                  .filter((thread) => isShown(thread, code))
                  .map((thread) => (
                    <CommentPin key={thread.id} thread={thread} state={state} />
                  ))}
                {comments.onAdd === undefined ? null : (
                  <Button
                    aria-label={words.commentOnPlace(nameOf(code))}
                    onClick={() => start(code)}
                  >
                    <Icon name={MessageIcon} />
                    {words.commentOn}
                  </Button>
                )}
              </div>
            ),
          },
  };
}
