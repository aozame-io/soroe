/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon, PanelLeftIcon, PanelRightIcon, PlusIcon } from '#icons';
import { useLayoutEffect, useRef, useState } from '#jsx';

import { cx } from '../../src/dom';
import { Button, IconButton } from '../button';
import { useWords } from './context';
import {
  draftFor,
  withField,
  withInserted,
  withPicked,
  type DraftField,
  type GuideDraft,
} from './guideDrafts';
import { GuideEditorForm } from './guideEditorForm';
import { does, fillIn, holdEditor, type EditorHold } from './guideEditorHold';
import { showInWindow } from './guideLayer';
import { findTarget } from './guideTarget';
import { VisuallyHidden } from './layout';
import { MANUAL } from './popup';
import { withMoved } from './reorder';

import s from './guideEditor.module.css';

const FIELDS: readonly string[] = ['title', 'text', 'side', 'action'] satisfies DraftField[];
const isDraftField = (name: string): name is DraftField => FIELDS.includes(name);

export type GuideEditorPanelProps = {
  steps: readonly GuideDraft[];
  onChange: (steps: GuideDraft[]) => void;
  /** The step that is edited. It stays when the guide is tried. */
  at: number;
  onAt: (at: number) => void;
  onTry: () => void;
  onClose: () => void;
};

/** What the listeners read and call: what was drawn last. */
type Now = {
  onDo: (what: string) => void;
  onField: (name: string, value: string) => void;
  onPick: (el: Element | undefined) => void;
  target: string | undefined;
};

/** The panel over the page: the steps, and the fields of one of them. Or the bar while something is chosen. */
export function GuideEditorPanel(props: GuideEditorPanelProps) {
  const { steps, onChange, at, onAt, onTry, onClose } = props;
  const words = useWords();
  const homeRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const holdRef = useRef<EditorHold | undefined>(undefined);
  /** What gets the focus after the next drawing. */
  const focusRef = useRef<string | undefined>(undefined);
  /** What is chosen on the page: the place of a new step, or of the one that is edited. */
  const [picks, setPicks] = useState<'add' | 'choose' | undefined>(undefined);
  const [found, setFound] = useState<string | undefined>(undefined);
  const [isAtStart, setIsAtStart] = useState(false);
  const [removed, setRemoved] = useState<{ at: number; step: GuideDraft } | undefined>(undefined);
  const [said, setSaid] = useState('');
  const draft = steps[at];

  const change = (next: GuideDraft[]): void => {
    setRemoved(undefined);
    onChange(next);
  };
  const replace = (step: GuideDraft): void =>
    change(steps.map((one, i) => (i === at ? step : one)));
  const add = (step: GuideDraft): void => {
    const to = Math.min(at + 1, steps.length);
    change(withInserted(steps, to, step));
    onAt(to);
  };
  const move = (to: number): void => {
    if (draft === undefined) return;
    change(withMoved(steps, at, to));
    onAt(to);
    setSaid(words.moved(draft.title, to + 1, steps.length));
  };
  const show = (to: number): void => {
    onAt(to);
    const target = steps[to]?.target;
    const el = target === undefined ? undefined : findTarget(target);
    if (el !== undefined) showInWindow(el);
  };
  const remove = (): void => {
    if (draft === undefined) return;
    onChange(steps.filter((_, i) => i !== at));
    onAt(Math.max(0, Math.min(at, steps.length - 2)));
    setRemoved({ at, step: draft });
    focusRef.current = '[data-guide-does="undo"]';
  };
  const undo = (): void => {
    if (removed === undefined) return;
    change(withInserted(steps, removed.at, removed.step));
    onAt(removed.at);
    focusRef.current = '[name="title"]';
  };
  const actions: Record<string, () => void> = {
    add: () => setPicks('add'),
    choose: () => setPicks('choose'),
    noPlace: () => {
      if (draft !== undefined) replace(withField(draft, 'target', ''));
      focusRef.current = '[data-guide-does="choose"]';
    },
    up: () => move(at - 1),
    down: () => move(at + 1),
    remove,
    undo,
    side: () => setIsAtStart(!isAtStart),
    try: onTry,
    close: onClose,
    cancel: () => {
      focusRef.current = `[data-guide-does="${picks ?? 'add'}"]`;
      setPicks(undefined);
    },
    nowhere: () => pick(undefined),
  };
  const pick = (el: Element | undefined): void => {
    if (picks === 'add') add(el === undefined ? { title: words.guideNewStep } : draftFor(el));
    else if (draft !== undefined)
      replace(el === undefined ? withField(draft, 'target', '') : withPicked(draft, el));
    focusRef.current = '[name="title"]';
    setPicks(undefined);
  };
  const nowRef = useRef<Now | undefined>(undefined);
  useLayoutEffect(() => {
    nowRef.current = {
      onDo: (what) => {
        if (what.startsWith('show:')) show(Number(what.slice(5)));
        else actions[what]?.();
      },
      onField: (name, value) => {
        if (draft !== undefined && isDraftField(name)) replace(withField(draft, name, value));
      },
      onPick: pick,
      target: draft?.target,
    };
    const panel = panelRef.current;
    if (panel === null) return;
    if (draft !== undefined) fillIn(panel, draft);
    const wanted = focusRef.current;
    const el = wanted === undefined ? null : panel.querySelector<HTMLElement>(wanted);
    if (el === null) return;
    focusRef.current = undefined;
    // hono/jsx has just put the panel back where it was drawn
    holdRef.current?.dock();
    el.focus();
    if (el instanceof HTMLInputElement) el.select();
  });

  useLayoutEffect(() => {
    const [home, panel, ring] = [homeRef.current, panelRef.current, ringRef.current];
    if (home === null || panel === null || ring === null) return undefined;
    const hold = holdEditor(
      { home, panel, ring },
      {
        target: () => nowRef.current?.target,
        onDo: (what) => nowRef.current?.onDo(what),
        onField: (name, value) => nowRef.current?.onField(name, value),
        onFound: setFound,
      },
    );
    holdRef.current = hold;
    panel.focus({ preventScroll: true });
    return hold.letGo;
  }, []);
  useLayoutEffect(() => {
    if (picks === undefined) return undefined;
    return holdRef.current?.pick({
      onPick: (el) => nowRef.current?.onPick(el),
      onCancel: () => nowRef.current?.onDo('cancel'),
    });
  }, [picks]);

  const isPicking = picks !== undefined;
  const otherSide = (
    <IconButton
      icon={isAtStart ? <PanelRightIcon /> : <PanelLeftIcon />}
      label={words.guideOtherSide}
      {...does('side')}
    />
  );
  return (
    <div ref={homeRef} className={s['home']}>
      <div {...MANUAL} ref={ringRef} data-guide-ring="" className={s['ring']} />
      <div
        {...MANUAL}
        ref={panelRef}
        className={cx(s['panel'], isPicking && s['is-picking'], isAtStart && s['is-at-start'])}
        role="dialog"
        aria-label={words.guideEdit}
        tabIndex={-1}
        data-guide=""
      >
        {isPicking ? (
          <>
            <div role="status">
              <strong>{words.guidePick}</strong>
              <div className={s['help']}>{words.guidePickHelp}</div>
            </div>
            <div className={s['row']}>
              <Button size="s" {...does('nowhere')}>
                {words.guideWithoutPlace}
              </Button>
              <Button size="s" {...does('cancel')}>
                {words.cancel}
              </Button>
              {otherSide}
            </div>
          </>
        ) : (
          <>
            <div className={s['head']}>
              <strong className={s['title']}>{words.guideEdit}</strong>
              {otherSide}
              <IconButton icon={<CloseIcon />} label={words.close} {...does('close')} />
            </div>
            {steps.length === 0 ? <p className={s['help']}>{words.guideNoSteps}</p> : null}
            <ol className={s['steps']} aria-label={words.guideSteps}>
              {steps.map(({ title }, i) => (
                // oxlint-disable-next-line react/no-array-index-key -- steps have no id; the row keeps no state
                <li key={i}>
                  <button
                    type="button"
                    className={s['step']}
                    aria-current={i === at ? 'step' : undefined}
                    {...does(`show:${String(i)}`)}
                  >
                    <span className={s['number']}>{i + 1}</span>
                    {title}
                  </button>
                </li>
              ))}
            </ol>
            {removed === undefined ? null : (
              <div className={s['row']} role="status">
                {words.guideRemoved}
                <Button size="s" {...does('undo')}>
                  {words.undo}
                </Button>
              </div>
            )}
            <div className={s['row']}>
              <Button size="s" tone="primary" {...does('add')}>
                <PlusIcon />
                {words.guideAdd}
              </Button>
              {draft === undefined ? null : (
                <Button size="s" {...does('try')}>
                  {words.guideTry}
                </Button>
              )}
            </div>
            {draft === undefined ? null : (
              <GuideEditorForm
                draft={draft}
                found={found}
                isFirst={at === 0}
                isLast={at === steps.length - 1}
              />
            )}
          </>
        )}
        <VisuallyHidden status>{said}</VisuallyHidden>
      </div>
    </div>
  );
}
