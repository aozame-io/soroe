/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useId, useRef, useState } from '#jsx';
import {
  CommentArea,
  CommentToggle,
  DataList,
  LoadError,
  Loading,
  useLocale,
  VisuallyHidden,
  type Comments,
} from '#soroe-ui';

import { cx } from './cx';
import type { ModelEngine, ModelError, ModelInfo, ModelSource } from './engine';
import { keyed, type KeyEvent } from './keys';
import { sameAs } from './load';
import { ModelBar } from './modelBar';
import { ModelMarks } from './modelMarks';
import { sightOf, VIEWS, type Camera, type ModelViewName } from './orbit';
import { createStage, type Stage, type StageState } from './stage';
import { threeEngine } from './three';
import { useModelComments, type ModelPlace } from './useModelComments';
import type { ModelVrm } from './vrm';
import { wordsOf, type ModelOwnWords, type ModelWords } from './words';
import { avatarLines } from './wordsAvatar';

import s from './model.module.css';

export type ModelViewerProps = {
  /** The model: its address, or its bytes (`Uint8Array`, `ArrayBuffer`, `Blob`). Keep the same object while the file is the same. */
  src: ModelSource;
  /** What the model shows, in a few words: a screen reader says it in place of the picture. */
  label: string;
  /** Where the model is seen from: a name, or a camera of your own. When it changes, the viewer goes there. Left out, `corner`, and `front` for the person in a VRM. */
  view?: ModelViewName | Camera;
  /** Which way is up in the file, for a model that lies on its side. Left out, `z` for STL and 3MF and `y` for the others. */
  up?: 'y' | 'z';
  /** The address of a folder with a copy of three.js's `draco/`, for a glTF that is compressed with Draco. */
  assets?: string;
  /** Brings the person in a VRM to life: `() => import('@pixiv/three-vrm')`, which the app installs. It is called when a VRM is opened. Left out, the person is shown standing as in the file. */
  vrm?: () => Promise<ModelVrm>;
  /** Comments on the model, which the app keeps: the threads, and what to do with a new one, a reply and the rest. Left out, there is nothing about comments in the viewer. */
  comments?: Comments<ModelPlace>;
  /** The model is there: its size, how many triangles it has, its animations. */
  onLoad?: (info: ModelInfo) => void;
  /** The model could not be shown. `error.kind` says why: `missing`, `network`, `invalid`, `parts`… */
  onError?: (error: ModelError) => void;
  /** What reads and draws the model. Left out, three.js (`three`, which the app installs). */
  engine?: ModelEngine;
  /** A locale for the words and the numbers, such as `ja`. Left out, that of `UiProvider`, then of the page. */
  locale?: string;
  /** Words of your own in place of ours: `{ details: 'About it' }`. */
  words?: ModelOwnWords;
  /** For its place on the page, such as the height. */
  className?: string | undefined;
};

const cameraOf = (view: ModelViewName | Camera): Camera =>
  typeof view === 'string' ? VIEWS[view] : view;

function detailsOf(info: ModelInfo, words: ModelWords, locale: string) {
  // glTF is in meters. The other formats do not say what their numbers are
  const isMeters = info.format === 'glb' || info.format === 'gltf';
  const size = new Intl.NumberFormat(locale, { maximumSignificantDigits: 3 });
  const format = info.format === 'gltf' ? 'glTF' : info.format.toUpperCase();
  return [
    ...(info.avatar === undefined ? [] : avatarLines(info.avatar, words)),
    {
      name: words.format,
      value: info.avatar === undefined ? format : `VRM ${info.avatar.version}`,
    },
    {
      name: words.size,
      value: `${info.size.map((side) => size.format(side)).join(' × ')}${isMeters ? ' m' : ''}`,
    },
    ...(info.triangles === 0
      ? []
      : [{ name: words.triangles, value: info.triangles.toLocaleString(locale) }]),
    { name: words.points, value: info.points.toLocaleString(locale) },
  ];
}

/**
 * Shows a 3D model that can be turned and looked at from near, with a hand, with the keyboard or with the
 * buttons. The bar says where it is seen from, and what there is to know of it.
 */
export function ModelViewer(props: ModelViewerProps) {
  const { src, label, view, up, assets, engine = threeEngine, className } = props;
  const locale = useLocale(props.locale);
  const words = wordsOf(locale, props.words);
  const [state, setState] = useState<StageState>({
    status: 'loading',
    error: undefined,
    info: undefined,
    camera: cameraOf(view ?? 'corner'),
    playing: undefined,
    isAlive: undefined,
  });
  const [hasLines, setHasLines] = useState(false);
  const [hasDetails, setHasDetails] = useState(false);
  const [chosen, setChosen] = useState<string | undefined>(undefined);
  const [expression, setExpression] = useState<string | undefined>(undefined);
  /** Whether the reader has turned the model: before that there is nothing new to say. */
  const [isTurned, setIsTurned] = useState(false);
  const id = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Stage | undefined>(undefined);
  // What the stage calls later is what the app passes now
  const latestRef = useRef(props);
  useEffect(() => {
    latestRef.current = props;
  });

  const { comments } = props;
  const noted = useModelComments({ comments, stageRef, isReady: state.status === 'ready' });
  const pressRef = useRef(noted.onPress);
  useEffect(() => {
    pressRef.current = noted.onPress;
  });

  const [where, from, length] = sameAs(src);
  useEffect(() => {
    const box = boxRef.current;
    if (box === null) return undefined;
    const now = latestRef.current;
    const stage = createStage(box, {
      engine,
      source: now.src,
      up,
      assets,
      vrm: now.vrm,
      camera: now.view === undefined ? undefined : cameraOf(now.view),
      onState: setState,
      onLoad: (info) => latestRef.current.onLoad?.(info),
      onError: (error) => latestRef.current.onError?.(error),
      onPress: (pressed) => pressRef.current(pressed),
    });
    stageRef.current = stage;
    setHasLines(false);
    setIsTurned(false);
    setChosen(undefined);
    setExpression(undefined);
    return () => {
      stage.destroy();
      stageRef.current = undefined;
    };
  }, [where, from, length, engine, up, assets]);

  // A camera of the app's own may be made anew each time it draws: its numbers tell whether it changed
  const wanted = JSON.stringify(view);
  useEffect(() => {
    const { view: now } = latestRef.current;
    if (now !== undefined) stageRef.current?.goTo(cameraOf(now));
  }, [wanted]);

  const { info } = state;
  const animation = chosen ?? info?.animations[0];
  const act = (does: (stage: Stage) => void): void => {
    if (stageRef.current === undefined) return;
    setIsTurned(true);
    does(stageRef.current);
  };
  const sightIn = (camera: Camera): string => {
    const { side, height } = sightOf(camera);
    return words.sight(side, height);
  };
  return (
    <section className={cx(s['viewer'], className)} aria-label={label}>
      <ModelBar
        state={state}
        words={words}
        hasLines={hasLines}
        hasDetails={hasDetails}
        animation={animation}
        onTurn={(degrees) => {
          act((stage) => {
            stage.turn(degrees, 0);
          });
        }}
        onZoom={(factor) => {
          act((stage) => {
            stage.zoom(factor);
          });
        }}
        onView={(name) => {
          act((stage) => {
            stage.goTo(VIEWS[name]);
          });
        }}
        onLines={() => {
          stageRef.current?.setLines(!hasLines);
          setHasLines(!hasLines);
        }}
        onDetails={() => {
          setHasDetails(!hasDetails);
        }}
        onAnimation={(name) => {
          setChosen(name);
          if (state.playing !== undefined) stageRef.current?.play(name);
        }}
        onPlay={() => {
          if (state.isAlive === undefined)
            stageRef.current?.play(state.playing === undefined ? animation : undefined);
          else stageRef.current?.setAlive(!state.isAlive);
        }}
        expression={expression}
        onExpression={(name) => {
          setExpression(name);
          stageRef.current?.express(name);
        }}
      >
        {comments === undefined ? null : (
          <CommentToggle
            comments={comments}
            state={noted.state}
            disabled={state.status !== 'ready'}
          />
        )}
      </ModelBar>
      <CommentArea
        comments={comments}
        state={noted.state}
        placeLabel={({ camera }) => (camera === undefined ? words.picture : sightIn(camera))}
        isLost={noted.isLost}
        onShow={noted.show}
        onNew={() => {
          noted.state.pick(true);
        }}
        pickHint={words.pickHint}
        whole={{ label: words.commentOnView, place: { camera: state.camera } }}
      >
        <div className={cx(s['main'], noted.state.isPicking && s['is-pointing'])}>
          {/* The canvas is put in here by stage.ts: nothing is drawn inside */}
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- an application takes the keys itself */}
          <div
            ref={boxRef}
            className={s['picture']}
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the arrow keys turn the model
            tabIndex={0}
            role="application"
            aria-roledescription={words.picture}
            aria-label={label}
            aria-describedby={id}
            aria-busy={state.status === 'loading' ? 'true' : undefined}
            onKeyDown={(event: KeyEvent) => {
              if (noted.state.isPicking && event.key === 'Enter') {
                event.preventDefault();
                stageRef.current?.pressMiddle();
                return;
              }
              act((stage) => {
                const start = view ?? (info?.avatar === undefined ? 'corner' : 'front');
                if (keyed(event, stage, cameraOf(start))) event.preventDefault();
              });
            }}
          />
          <ModelMarks marks={noted.marks} marksRef={noted.marksRef} state={noted.state} />
          <VisuallyHidden>
            <span id={id}>{words.keys}</span>
            {state.status === 'ready' ? (
              <span role="status">{isTurned ? sightIn(state.camera) : ''}</span>
            ) : null}
          </VisuallyHidden>
          {state.status === 'loading' ? (
            <div className={s['cover']}>
              <Loading block>{words.loading}</Loading>
            </div>
          ) : null}
          {state.status === 'error' ? (
            <div className={s['cover']}>
              <LoadError
                block
                retryLabel={words.retry}
                onRetry={
                  state.error === 'network' ||
                  state.error === 'missing' ||
                  state.error === 'unknown'
                    ? () => stageRef.current?.retry()
                    : undefined
                }
              >
                {words.errors[state.error ?? 'unknown']}
              </LoadError>
            </div>
          ) : null}
          {hasDetails && info !== undefined ? (
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a long list is scrolled with the keys
            <div className={s['details']} role="group" aria-label={words.details} tabIndex={0}>
              <DataList items={detailsOf(info, words, locale)} />
            </div>
          ) : null}
        </div>
      </CommentArea>
    </section>
  );
}
