/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon, ListIcon, MinusIcon, PlusIcon } from '#icons';
import { useEffect, useId, useMemo, useRef, useState } from '#jsx';
import { IconButton, useLocale, VisuallyHidden } from '#soroe-ui';

import { Bubble, Details } from './bubble';
import { Credits, MapStatus } from './cover';
import { creditsOf, givenCredits } from './credits';
import { cx } from './cx';
import type { MapPicture } from './engine';
import type { PinGroup } from './groups';
import type { KeyEvent, StreetMapProps } from './mapTypes';
import { Here, PinMark, PinMarks } from './marks';
import { PlaceList } from './placeList';
import { isPoint, worldOf } from './point';
import { STREET } from './stage';
import type { Stage, StageState } from './stageTypes';
import { useStage } from './useStage';
import { wordsOf } from './words';

import s from './map.module.css';

export type MapCoreProps = Omit<StreetMapProps, 'label'> & {
  /** Left out where something around the map has the name already: it is no landmark of its own then. */
  label?: string;
  /** For a component around it that tells the map where to go. */
  stageRef: { current: Stage | undefined };
  /** A mark in the middle while the map has the keyboard, and what Enter does there. */
  pressKeys?: string;
};

const canvasIn = ({ current }: { current: HTMLElement | null }): HTMLElement | null =>
  current?.querySelector('canvas') ?? null;

/** Below this the list lies over the whole map, and closes when a place was picked. */
const NARROW = 480;

/** A style names its sources only once it is there: until then, only whom the app names. */
function creditsNow(picture: MapPicture, { credits, status }: StageState) {
  const given = givenCredits(picture);
  const isKnown = credits !== undefined || status !== 'loading' || 'tiles' in picture;
  return given.length === 0 && !isKnown ? [] : creditsOf(given, credits ?? []);
}

/** The map of `StreetMap` and of `PlaceField`. */
export function MapCore({ stageRef, pressKeys, ...given }: MapCoreProps) {
  const { label, location, selected, details, actions, list = true, onPress, className } = given;
  const locale = useLocale(given.locale);
  const words = wordsOf(locale, given.words);
  const pins = useMemo(() => (given.pins ?? []).filter(isPoint), [given.pins]);
  const { state, hostRef, overRef, picture } = useStage({ ...given, pins }, words, stageRef);
  const [own, setOwn] = useState<string | null>(null);
  const [crowd, setCrowd] = useState<PinGroup | undefined>(undefined);
  const [listing, setListing] = useState(list === 'open');
  const bubbleRef = useRef<HTMLDivElement>(null);
  /** What the keyboard goes to once it is drawn: the bubble, or the pins that a group came apart into. */
  const focusRef = useRef<{ to: 'bubble' | number; until: number } | undefined>(undefined);
  const keysId = useId();

  const openId = selected === undefined ? own : selected;
  const open = useMemo(() => {
    const index = openId === null ? -1 : pins.findIndex(({ id }) => id === openId);
    return index === -1 ? undefined : index;
  }, [pins, openId]);
  const openPin = open === undefined ? undefined : pins[open];
  const isCrowdThere = crowd?.members.every((index) => index < pins.length) === true;
  const openGroup = isCrowdThere ? crowd : undefined;
  const isUp = state.status !== 'error';
  const canvas = (): HTMLElement | null => canvasIn(hostRef);
  const pinAt = (index: number): HTMLElement | null =>
    overRef.current?.querySelector<HTMLElement>(`[data-pin="${index}"]`) ?? null;

  const choose = (index: number | undefined): void => {
    const pin = index === undefined ? undefined : pins[index];
    setCrowd(undefined);
    setOwn(pin?.id ?? null);
    given.onSelect?.(pin ?? null);
  };
  const focusSoon = (to: 'bubble' | number): void => {
    focusRef.current = { to, until: performance.now() + 1500 };
  };
  const close = (): void => {
    const back = open ?? crowd?.members[0];
    choose(undefined);
    ((back === undefined ? null : pinAt(back)) ?? canvas())?.focus();
  };
  const press = (index: number): void => {
    if (open === index) {
      close();
      return;
    }
    focusSoon('bubble');
    choose(index);
  };
  const pick = (index: number): void => {
    const pin = pins[index];
    if (pin === undefined) return;
    if (!isUp) {
      choose(open === index ? undefined : index);
      return;
    }
    stageRef.current?.goTo(pin, Math.max(STREET, stageRef.current.now().zoom));
    focusSoon('bubble');
    choose(index);
    if (state.size.width < NARROW) setListing(false);
  };
  const enter = (group: PinGroup): void => {
    if (stageRef.current?.spread(group.members) === true) {
      focusSoon(group.members[0] ?? 0);
      return;
    }
    focusSoon('bubble');
    choose(undefined);
    setCrowd(group);
  };
  const enterKey = (event: KeyEvent): void => {
    const stage = stageRef.current;
    if (event.key !== 'Enter' || event.target !== canvas() || stage === undefined) return;
    if (onPress === undefined) return;
    event.preventDefault();
    stage.pressMiddle();
  };

  // A bubble that opened comes into sight, and the keyboard goes where it is wanted
  const shown = openPin?.id ?? openGroup?.key;
  useEffect(() => {
    if (shown !== undefined && bubbleRef.current !== null)
      stageRef.current?.reveal(bubbleRef.current);
  }, [shown, stageRef]);
  useEffect(() => {
    const wanted = focusRef.current;
    if (wanted === undefined) return;
    const now = document.activeElement;
    if (performance.now() > wanted.until) focusRef.current = undefined;
    else if (wanted.to === 'bubble') {
      bubbleRef.current?.focus({ preventScroll: true });
      if (bubbleRef.current !== null) focusRef.current = undefined;
      // The group that was pressed is gone, and the keyboard with it
    } else if (now === null || now === document.body) {
      const next = state.groups.find(({ members }) => members.includes(Number(wanted.to)));
      ((next && pinAt(next.members[0] ?? 0)) ?? canvas())?.focus();
    }
  });
  useEffect(() => {
    canvasIn(hostRef)?.setAttribute('aria-describedby', keysId);
  }, [state.status, keysId, hostRef]);
  useEffect(() => {
    const over = overRef.current;
    if (over === null) return undefined;
    // The pins lie beside the map and not in it: the wheel over one is for the map
    const wheel = (event: WheelEvent): void => {
      if (!(event.target instanceof Element) || event.target.closest('[data-pin]') === null) return;
      if (canvasIn(hostRef)?.dispatchEvent(new WheelEvent('wheel', event)) === false)
        event.preventDefault();
    };
    over.addEventListener('wheel', wheel, { passive: false });
    return () => over.removeEventListener('wheel', wheel);
  }, [hostRef, overRef]);

  const rows = { pins, location, words, locale, open };
  const say = (index: number): ReturnType<typeof Details> => {
    const pin = pins[index];
    return pin === undefined ? null : <Details pin={pin} details={details} />;
  };
  const isAlone = (index: number): boolean =>
    state.groups.some(({ members }) => members.length === 1 && members[0] === index);
  const hasList = list !== false && pins.length > 0;
  const { minZoom = 0, maxZoom = 19 } = given;
  const { zoom } = state.view;

  return (
    <section className={cx(s['map'], className)} aria-label={label}>
      {/* The map is put in here by the engine: nothing is drawn inside */}
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the map inside takes the keyboard; this hears its Enter */}
      <div ref={hostRef} className={s['host']} onKeyDown={enterKey} />
      <VisuallyHidden>
        <span id={keysId}>
          {words.keys} {pressKeys ?? ''}
        </span>
      </VisuallyHidden>
      {pressKeys === undefined ? null : <span className={s['cross']} />}
      <div ref={overRef} className={s['over']} hidden={!isUp}>
        {location === undefined || !isPoint(location) ? null : (
          <Here location={location} state={state} words={words} locale={locale} />
        )}
        <PinMarks
          pins={pins}
          state={state}
          words={words}
          open={open}
          onPin={press}
          onGroup={enter}
        />
        {/* The chosen pin shows also while it is one of a group */}
        {openPin === undefined || open === undefined || isAlone(open) ? null : (
          <PinMark
            pin={openPin}
            index={open}
            state={state}
            open
            stop
            onFocus={() => undefined}
            onPress={close}
          />
        )}
        {openPin === undefined || !isUp ? null : (
          <Bubble
            title={openPin.title}
            at={worldOf(openPin)}
            state={state}
            words={words}
            pin
            onClose={close}
            bubbleRef={bubbleRef}
          >
            <Details pin={openPin} details={details} />
          </Bubble>
        )}
        {openGroup === undefined || openPin !== undefined ? null : (
          <Bubble
            title={words.group(openGroup.members.length)}
            at={openGroup.at}
            state={state}
            words={words}
            pin={false}
            onClose={close}
            bubbleRef={bubbleRef}
          >
            <PlaceList {...rows} members={openGroup.members} onPick={pick} />
          </Bubble>
        )}
      </div>
      <div className={s['tools']}>
        {hasList && isUp ? (
          <IconButton
            icon={<ListIcon />}
            label={words.list}
            aria-expanded={listing ? 'true' : 'false'}
            onClick={() => setListing(!listing)}
          />
        ) : null}
        {actions}
      </div>
      {isUp ? (
        <div className={s['zooms']}>
          <IconButton
            icon={<PlusIcon />}
            label={words.zoomIn}
            aria-disabled={zoom >= maxZoom ? 'true' : undefined}
            onClick={() => stageRef.current?.zoomBy(1)}
          />
          <IconButton
            icon={<MinusIcon />}
            label={words.zoomOut}
            aria-disabled={zoom <= minZoom ? 'true' : undefined}
            onClick={() => stageRef.current?.zoomBy(-1)}
          />
        </div>
      ) : null}
      {hasList && listing && isUp ? (
        <div className={s['panel']} role="group" aria-label={words.list}>
          <div className={s['head']}>
            <strong className={s['title']}>{words.list}</strong>
            <IconButton
              icon={<CloseIcon />}
              label={words.closeList}
              onClick={() => setListing(false)}
            />
          </div>
          <PlaceList {...rows} onPick={pick} />
        </div>
      ) : null}
      <div className={cx(s['cover'], isUp && s['is-up'])}>
        <MapStatus state={state} words={words} onRetry={() => stageRef.current?.retry()} />
        {/* Without a map the places are still there to read */}
        {hasList && !isUp ? (
          <PlaceList {...rows} onPick={pick} details={(pin) => say(pins.indexOf(pin))} />
        ) : null}
      </div>
      {isUp ? <Credits credits={creditsNow(picture, state)} name={words.credits} /> : null}
    </section>
  );
}
