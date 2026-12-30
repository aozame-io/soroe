/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import type { Tone } from '#ui';
import { EyeIcon, EyeOffIcon, MapPinIcon, ReloadIcon } from '#ui/icons';
import { Badge, Button, Disclosure, Empty, Link, Muted, PanelHeader, Tabs } from '#ui/jsx';

import type { A11yResults, A11yViolation } from '../../../shared/channel/channel';
/** Accessibility tab: what axe-core found, reported by the preview after each render. */
import { t } from '../../common/i18n';
import type { App } from '../app';
import {
  isHighlighted,
  isSelected,
  jumpToElement,
  LISTS,
  openList,
  showList,
  toggleA11yHighlight,
} from '../canvas/a11yHighlight';
import { Icon } from '../icon';
import { state } from '../state';

import s from './panelA11y.module.css';

const IMPACT_TONES: Partial<Record<string, Tone>> = {
  critical: 'danger',
  serious: 'danger',
  moderate: 'warning',
};
const IMPACT_ORDER = ['critical', 'serious', 'moderate', 'minor'];

function rank(v: A11yViolation): number {
  const i = IMPACT_ORDER.indexOf(v.impact);
  return i === -1 ? IMPACT_ORDER.length : i;
}

function Elements({ nodes }: { nodes: A11yViolation['nodes'] }) {
  return (
    <ul class={s['a11y-nodes']}>
      {nodes.map((n) => (
        <li key={n.target}>
          <code>{n.target}</code>
          <Button className={s['jump']} onClick={() => jumpToElement(n.target)}>
            <Icon name={MapPinIcon} />
            {t('Jump to element')}
          </Button>
          <pre>{n.html}</pre>
        </li>
      ))}
    </ul>
  );
}

function Result({ result: v }: { result: A11yViolation }) {
  const n = v.nodes.length;
  return (
    <li data-rule={v.id} class={isSelected(v.id) ? s['is-selected'] : undefined}>
      <div class={s['a11y-head']}>
        {v.impact === '' ? null : (
          <Badge tone={IMPACT_TONES[v.impact] ?? 'neutral'}>{v.impact}</Badge>
        )}
        <strong>{v.help}</strong>
        <Link href={v.helpUrl} target="_blank" rel="noreferrer">
          {v.id}
        </Link>
      </div>
      {/* A rule passes for many elements: they are there to look up, not to read through */}
      {openList() === 'passes' ? (
        <Disclosure title={t(n === 1 ? '{n} element' : '{n} elements', { n })}>
          <Elements nodes={v.nodes} />
        </Disclosure>
      ) : (
        <Elements nodes={v.nodes} />
      )}
    </li>
  );
}

function ListTabs({ app, results }: { app: App; results: A11yResults }) {
  const titles: Record<keyof A11yResults, string> = {
    violations: t('Violations'),
    passes: t('Passes'),
    incomplete: t('Inconclusive'),
  };
  return (
    <Tabs
      label={t('Accessibility')}
      items={LISTS.map((id) => ({
        id,
        title: (
          <>
            {titles[id]}
            <Badge>{results[id].length}</Badge>
          </>
        ),
      }))}
      selected={openList()}
      onSelect={(list) => showList(app, list)}
    />
  );
}

function ResultList({ results }: { results: A11yResults }) {
  const list = openList();
  if (list !== 'violations' && results[list].length === 0)
    return (
      <Empty>
        {list === 'passes'
          ? t('No passing accessibility checks found.')
          : t('No inconclusive accessibility checks found.')}
      </Empty>
    );
  return (
    // Another story's or list's results are other results: none stays unfolded
    <ol key={`${list} ${state.selectedId ?? ''}`} class={s['a11y-list']}>
      {results[list]
        .toSorted((a, b) => rank(a) - rank(b))
        .map((v) => (
          <Result key={v.id} result={v} />
        ))}
    </ol>
  );
}

export function A11yPanel({ app }: { app: App }) {
  const { a11y } = state;
  if (a11y === undefined) return <Empty>{t('Checking with axe-core…')}</Empty>;
  if (a11y.mode === 'off')
    return <Empty>{t('Accessibility checks are off for this story.')}</Empty>;
  const n = a11y.violations.length;
  const found = t(n === 1 ? '{n} violation' : '{n} violations', { n });
  const summary =
    n === 0
      ? t('No violations found.')
      : `${found}${a11y.mode === 'error' ? ` ${t('(fails soroe test)')}` : ''}`;
  return (
    <div>
      <PanelHeader>
        <Muted>{summary}</Muted>
        <Button onClick={() => app.post({ type: 'rerun' })}>
          <Icon name={ReloadIcon} />
          {t('Rerun')}
        </Button>
        <Button
          aria-pressed={isHighlighted() ? 'true' : 'false'}
          aria-label={
            isHighlighted()
              ? t('Hide accessibility test result highlights')
              : t('Highlight elements with accessibility test results')
          }
          onClick={() => toggleA11yHighlight(app)}
        >
          <Icon name={isHighlighted() ? EyeOffIcon : EyeIcon} />
        </Button>
      </PanelHeader>
      <ListTabs app={app} results={a11y} />
      <ResultList results={a11y} />
    </div>
  );
}
