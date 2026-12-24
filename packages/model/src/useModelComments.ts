/** Ties the comments of the app to the model: where they are, and what is pressed while one is written. */
import { useEffect, useMemo, useRef, useState } from '#jsx';
import {
  useComments,
  type CommentPlace,
  type Comments,
  type CommentsState,
  type CommentThread,
} from '#soroe-ui';

import type { ModelPoint } from './engine';
import type { Camera } from './orbit';
import type { Pressed, Stage } from './stage';

/**
 * Where on a model a comment is: plain data, to be saved as JSON. Without `point` it is about the model as
 * seen from `camera`.
 */
export type ModelPlace = CommentPlace & {
  /** On the surface, in the numbers of the file. */
  point?: ModelPoint;
  /** From where the model was seen: choosing the comment goes back there. */
  camera?: Camera;
};

type Ref<T> = { current: T };

/** A mark on the model. The place of a new comment has no thread yet. */
type ModelMark = { id: string; thread: CommentThread<ModelPlace> | undefined };

export type ModelComments = {
  state: CommentsState<ModelPlace>;
  marks: readonly ModelMark[];
  /** What the marks are drawn in, one element for each, with its id as `data-mark`. */
  marksRef: Ref<HTMLDivElement | null>;
  /** A press on the model, for `createStage`: whether it was for a comment. */
  onPress: (pressed: Pressed) => boolean;
  /** Nothing of the model is at its place any more. */
  isLost: (thread: CommentThread<ModelPlace>) => boolean;
  /** Turns the model so that the place of a comment is in sight. */
  show: (thread: CommentThread<ModelPlace>) => void;
};

/** The id of the mark for the comment that is being written. */
const DRAFT = 'soroe-draft';
const NONE: ReadonlySet<string> = new Set();

type Options = {
  comments: Comments<ModelPlace> | undefined;
  stageRef: Ref<Stage | undefined>;
  /** Whether a model is there. */
  isReady: boolean;
};

export function useModelComments({ comments, stageRef, isReady }: Options): ModelComments {
  const state = useComments<ModelPlace>();
  const marksRef = useRef<HTMLDivElement>(null);
  const [lost, setLost] = useState(NONE);
  const threads = comments?.threads;
  const canAdd = comments?.onAdd !== undefined;
  const latestRef = useRef({ state, threads, canAdd });
  useEffect(() => {
    latestRef.current = { state, threads, canAdd };
  });

  // An app may make the list anew with every draw: the model is looked at again only for other places
  const places = useMemo(
    () => JSON.stringify(threads?.map(({ id, place }) => [id, place.point]) ?? []),
    [threads],
  );
  useEffect(() => {
    if (!isReady) return undefined;
    const wanted = latestRef.current.threads ?? [];
    const found = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | undefined;
    // One at a time: in a large model each takes a while
    const look = (at: number): void => {
      const thread = wanted[at];
      if (thread === undefined) {
        setLost(found.size === 0 ? NONE : found);
        return;
      }
      const { point } = thread.place;
      if (point !== undefined && stageRef.current?.isOnModel(point) === false) found.add(thread.id);
      timer = setTimeout(look, 0, at + 1);
    };
    look(0);
    return () => clearTimeout(timer);
  }, [places, isReady, stageRef]);

  const { draft, selected } = state;
  const marks: ModelMark[] = (threads ?? [])
    .filter(
      ({ id, place, resolved }) =>
        // One that was dealt with leaves the model, and is back while it is looked at
        place.point !== undefined && !lost.has(id) && (resolved !== true || id === selected),
    )
    .map((thread) => ({ id: thread.id, thread }));
  if (draft?.point !== undefined) marks.push({ id: DRAFT, thread: undefined });
  const spots = marks.map(({ id, thread }) => ({ id, point: (thread?.place ?? draft)?.point }));
  const spotsRef = useRef(spots);
  useEffect(() => {
    spotsRef.current = spots;
  });
  const key = JSON.stringify(spots);
  useEffect(() => {
    // By their names: hono/jsx takes the elements that are gone away only after this
    const elements = [...(marksRef.current?.querySelectorAll<HTMLElement>('[data-mark]') ?? [])];
    stageRef.current?.setPins(
      spotsRef.current.flatMap(({ id, point }) => {
        const element = elements.find(({ dataset }) => dataset['mark'] === id);
        return element === undefined || point === undefined ? [] : [{ element, point }];
      }),
    );
  }, [key, isReady, stageRef]);

  return {
    state,
    marks: isReady ? marks : [],
    marksRef,
    onPress(pressed) {
      const now = latestRef.current;
      if (!now.canAdd || !now.state.isPicking) return false;
      now.state.start(pressed);
      return true;
    },
    isLost: ({ id }) => lost.has(id),
    show({ id, place: { point, camera } }) {
      if (camera !== undefined) stageRef.current?.goTo(camera);
      else if (point !== undefined && !lost.has(id)) stageRef.current?.lookAt(point);
    },
  };
}
