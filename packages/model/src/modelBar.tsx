/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import {
  GridIcon,
  InfoIcon,
  PauseIcon,
  PlayIcon,
  RotateLeftIcon,
  RotateRightIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from '#icons';
import { useEffect, useRef, type ReactNode } from '#jsx';
import { ToolButton, ToolSeparator } from '#soroe-ui';

import { FARTHEST, nameOf, NEAREST, VIEW_NAMES, type ModelViewName } from './orbit';
import type { StageState } from './stage';
import type { ModelWords } from './words';

import s from './model.module.css';

/** The same one each time, so that the effects see no change. */
const NONE: readonly string[] = [];

/** What is used of an event, which each framework types in its own way. */
type FieldEvent = { currentTarget: EventTarget | null };
const chosenIn = ({ currentTarget }: FieldEvent): string =>
  currentTarget instanceof HTMLSelectElement ? currentTarget.value : '';

export type ModelBarProps = {
  state: StageState;
  words: ModelWords;
  hasLines: boolean;
  hasDetails: boolean;
  /** The movement that is chosen in the list. */
  animation: string | undefined;
  onTurn: (degrees: number) => void;
  onZoom: (factor: number) => void;
  onView: (name: ModelViewName) => void;
  onLines: () => void;
  onDetails: () => void;
  onAnimation: (name: string) => void;
  onPlay: () => void;
  /** The face that is chosen in the list. */
  expression: string | undefined;
  onExpression: (name: string | undefined) => void;
  /** More at the end: the button of the comments. */
  children?: ReactNode;
};

/** The bar of the viewer. Everything that a hand does on the picture can be done here too. */
export function ModelBar(props: ModelBarProps) {
  const { state, words, hasLines, hasDetails, animation, onTurn, onZoom, onView } = props;
  const viewsRef = useRef<HTMLSelectElement>(null);
  const isReady = state.status === 'ready';
  const view = nameOf(state.camera) ?? '';
  // Set here and not drawn: hono/jsx leaves a list as the reader left it
  useEffect(() => {
    if (viewsRef.current !== null) viewsRef.current.value = view;
  }, [view, words]);
  const animations = state.info?.animations ?? NONE;
  const animationsRef = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    if (animationsRef.current !== null) animationsRef.current.value = animation ?? '';
  }, [animation, animations]);
  const canPlay = animations.length > 0 || state.isAlive !== undefined;
  const isPlaying = state.playing !== undefined || state.isAlive === true;
  const { expression } = props;
  const faces = state.info?.expressions ?? NONE;
  const facesRef = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    if (facesRef.current !== null) facesRef.current.value = expression ?? '';
  }, [expression, faces]);
  return (
    <div className={s['bar']} role="group" aria-label={words.tools}>
      <ToolButton
        icon={<RotateLeftIcon />}
        label={words.turnLeft}
        disabled={!isReady}
        onClick={() => {
          onTurn(45);
        }}
      />
      <ToolButton
        icon={<RotateRightIcon />}
        label={words.turnRight}
        disabled={!isReady}
        onClick={() => {
          onTurn(-45);
        }}
      />
      <ToolButton
        icon={<ZoomOutIcon />}
        label={words.zoomOut}
        disabled={!isReady || state.camera.distance >= FARTHEST}
        onClick={() => {
          onZoom(1 / 1.25);
        }}
      />
      <ToolButton
        icon={<ZoomInIcon />}
        label={words.zoomIn}
        disabled={!isReady || state.camera.distance <= NEAREST}
        onClick={() => {
          onZoom(1.25);
        }}
      />
      <select
        ref={viewsRef}
        className={s['choice']}
        aria-label={words.view}
        disabled={!isReady}
        onChange={(event: FieldEvent) => {
          const name = VIEW_NAMES.find((own) => own === chosenIn(event));
          if (name !== undefined) onView(name);
        }}
      >
        {view === '' ? <option value="">{words.freeView}</option> : null}
        {VIEW_NAMES.map((name) => (
          <option key={name} value={name}>
            {words.views[name]}
          </option>
        ))}
      </select>
      {/* They come when the model is there. Without a key, hono/jsx makes them of the buttons after them, and the focus is on another one */}
      {canPlay ? <ToolSeparator key="separator" /> : null}
      {canPlay ? (
        <ToolButton
          key="play"
          icon={isPlaying ? <PauseIcon /> : <PlayIcon />}
          label={isPlaying ? words.pause : words.play}
          onClick={props.onPlay}
        />
      ) : null}
      {animations.length < 2 ? null : (
        <select
          key="animation"
          ref={animationsRef}
          className={s['choice']}
          aria-label={words.animation}
          onChange={(event: FieldEvent) => {
            props.onAnimation(chosenIn(event));
          }}
        >
          {animations.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      )}
      {faces.length === 0 ? null : (
        <select
          key="face"
          ref={facesRef}
          className={s['choice']}
          aria-label={words.expression}
          onChange={(event: FieldEvent) => {
            const name = chosenIn(event);
            props.onExpression(name === '' ? undefined : name);
          }}
        >
          <option value="">{words.noExpression}</option>
          {faces.map((name) => (
            <option key={name} value={name}>
              {(Object.hasOwn(words.expressions, name) ? words.expressions[name] : undefined) ??
                name}
            </option>
          ))}
        </select>
      )}
      <span className={s['space']} />
      <ToolButton
        icon={<GridIcon />}
        label={words.lines}
        pressed={hasLines}
        disabled={!isReady}
        onClick={props.onLines}
      />
      <ToolButton
        icon={<InfoIcon />}
        label={words.details}
        pressed={hasDetails}
        disabled={!isReady}
        onClick={props.onDetails}
      />
      {props.children}
    </div>
  );
}
