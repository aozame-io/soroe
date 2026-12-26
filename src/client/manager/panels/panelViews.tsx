/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** Contents of the Actions, Interactions and Code tabs. */
import { cx } from '#ui';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  PlayIcon,
  ReloadIcon,
  SkipBackIcon,
  SkipForwardIcon,
  TrashIcon,
} from '#ui/icons';
import {
  Badge,
  Button,
  Dot,
  Empty,
  ErrorBox,
  IconButton,
  LogList,
  Muted,
  PanelHeader,
  Switch,
} from '#ui/jsx';

import { isRecord } from '../../../guards';
import type { PlayStatus, PlayStep } from '../../channel';
import { highlightInto } from '../../highlight';
import { t, tNodes } from '../../i18n';
import type { App } from '../app';
import { Icon } from '../icon';
import { state } from '../state';
import { isHeld, runInteractions, setAutoplay } from '../toolbar/autoplay';
import { copy } from '../ui';
import { Awaited } from './awaited';
import { CallTree } from './callTree';
import { isAwaited, isPlayAwaited } from './isAwaited';
import { PLAY_TONES } from './playTones';

import s from './panels.module.css';

/** Storybook's `parameters.actions.expandLevel`: how many levels of a call are open at first. */
function expandLevel(): number {
  const { actions } = state.parameters;
  const level = isRecord(actions) ? actions['expandLevel'] : undefined;
  return typeof level === 'number' ? level : 1;
}

export function ActionsPanel({ app }: { app: App }) {
  const { actions } = state;
  const calls = actions.reduce((n, a) => n + a.count, 0);
  const open = expandLevel();
  return (
    <div>
      <PanelHeader>
        <Muted>{t(calls === 1 ? '{n} call' : '{n} calls', { n: calls })}</Muted>
        <Button
          onClick={() => {
            state.actions = [];
            app.renderPanel();
          }}
        >
          <Icon name={TrashIcon} />
          {t('Clear')}
        </Button>
      </PanelHeader>
      {actions.length > 0 ? (
        <LogList>
          {actions.toReversed().map((a) => (
            <li key={a.id}>
              <div class={s['call']}>
                <CallTree name={a.name} args={a.args} open={open} />
              </div>
              <div class={s['call-meta']}>
                {a.count > 1 ? <Badge>{`×${String(a.count)}`}</Badge> : null}
                <Muted>
                  <time>{new Date(a.time).toLocaleTimeString()}</time>
                </Muted>
              </div>
            </li>
          ))}
        </LogList>
      ) : (
        <Empty>
          {tNodes(
            'No actions yet. Interact with the story; calls to function args (e.g. {arg}) are logged here.',
            { arg: <code>onClick</code> },
          )}
        </Empty>
      )}
    </div>
  );
}

const statusLabel = (status: PlayStatus): string =>
  ({ running: t('Running…'), paused: t('Paused'), passed: t('Pass'), failed: t('Fail') })[status];

type DebuggerProps = { app: App; status: PlayStatus; position: number };

/** Storybook's debugger controls: go to start, back, forward, go to end. */
function DebuggerControls({ app, status, position }: DebuggerProps) {
  const finished = status === 'passed' || status === 'failed';
  const canRewind = (status === 'paused' || finished) && position > 0;
  const canForward = status === 'paused';
  const controls = [
    { action: 'start', label: t('Go to start'), Drawing: SkipBackIcon, enabled: canRewind },
    { action: 'back', label: t('Go back'), Drawing: ChevronLeftIcon, enabled: canRewind },
    { action: 'next', label: t('Go forward'), Drawing: ChevronRightIcon, enabled: canForward },
    { action: 'end', label: t('Go to end'), Drawing: SkipForwardIcon, enabled: canForward },
  ] as const;
  return (
    <div class={s['play-controls']} role="group" aria-label={t('Debugger')}>
      {controls.map(({ action, label, Drawing, enabled }) => (
        <IconButton
          key={action}
          icon={<Drawing />}
          label={label}
          disabled={!enabled}
          onClick={() => app.post({ type: 'playControl', action })}
        />
      ))}
    </div>
  );
}

function Step({ step, onGoTo }: { step: PlayStep; onGoTo: (() => void) | undefined }) {
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- キーボードでは上の「戻る」「進む」ボタンで同じ手順へ動ける
    <li
      class={cx(s[`is-${step.status}`], onGoTo !== undefined && s['is-jumpable'])}
      style={{ paddingLeft: `calc(var(--soroe-space-l) + ${String((step.depth ?? 0) * 16)}px)` }}
      title={onGoTo === undefined ? undefined : t('Go to this interaction')}
      onClick={onGoTo}
    >
      <Dot tone={PLAY_TONES[step.status]} />
      <code>{step.label}</code>
      {step.ms === undefined ? null : <Muted>{` ${String(step.ms)} ms`}</Muted>}
      {step.error === undefined ? null : (
        <ErrorBox className={s['play-error']}>{step.error}</ErrorBox>
      )}
    </li>
  );
}

export function InteractionsPanel({ app }: { app: App }) {
  const { play } = state;
  if (play === undefined)
    return isPlayAwaited() ? (
      <Awaited />
    ) : (
      <Empty>{tNodes('This story has no {play} function.', { play: <code>play</code> })}</Empty>
    );
  const { status, steps, error } = play;
  const goTo = (index: number) =>
    status === 'running'
      ? undefined
      : () => app.post({ type: 'playControl', action: 'goto', index });
  const unattributed = error !== undefined && !steps.some((step) => step.error !== undefined);
  return (
    <div class={s['play']}>
      <div class={s['play-head']}>
        <div class={cx(s['play-status'], s[`is-${status}`])}>{statusLabel(status)}</div>
        <DebuggerControls
          app={app}
          status={status}
          position={steps.filter((step) => step.status !== 'pending').length}
        />
        {isHeld() ? (
          <Button onClick={() => runInteractions(app)}>
            <Icon name={PlayIcon} />
            {t('Run')}
          </Button>
        ) : (
          <Button onClick={() => app.post({ type: 'rerun' })}>
            <Icon name={ReloadIcon} />
            {t('Rerun')}
          </Button>
        )}
        <Switch
          checked={state.autoplay}
          onChange={(e) => setAutoplay(app, e.currentTarget.checked)}
        >
          {t('Run when a story opens')}
        </Switch>
      </div>
      <ol>
        {steps.map((step, index) => (
          // oxlint-disable-next-line react/no-array-index-key -- 手順は順番そのもので見分ける（入れ替わらない）
          <Step key={index} step={step} onGoTo={goTo(index)} />
        ))}
      </ol>
      {unattributed ? <ErrorBox className={s['play-error']}>{error}</ErrorBox> : null}
    </div>
  );
}

function LineNumbers({ code }: { code: string }) {
  const count = [...code.matchAll(/\n/gu)].length + 1;
  return (
    <span class={s['code-lines']} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => `${String(i + 1)}\n`).join('')}
    </span>
  );
}

export function CodePanel() {
  const { source } = state;
  if (isAwaited()) return <Awaited />;
  if (source === undefined || source.code === '') return <Empty>{t('No source available.')}</Empty>;
  const { code, language } = source;
  return (
    <div class={s['code']}>
      <div class={s['code-head']}>
        <span class={s['code-lang']}>{language}</span>
        <Button onClick={() => void copy(code, t('Copied'))}>
          <Icon name={CopyIcon} />
          {t('Copy')}
        </Button>
      </div>
      <pre>
        <LineNumbers code={code} />
        {/* The docs pages, which have no Preact, color their code with the same function */}
        <code
          class={`language-${language}`}
          ref={(el) => {
            if (el !== null && el.textContent !== code) highlightInto(el, code);
          }}
        />
      </pre>
    </div>
  );
}
