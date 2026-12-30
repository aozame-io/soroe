/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** Toolbar above the canvas: core buttons around the tools registered by essentials and addons. */
import type { ComponentChildren } from '#preact';
import {
  CompareIcon,
  CopyIcon,
  EllipsisIcon,
  ExpandIcon,
  ExternalIcon,
  LinkIcon,
  PanelBottomIcon,
  PanelLeftIcon,
  PanelRightIcon,
  PencilIcon,
  PlayIcon,
  ReloadIcon,
} from '#ui/icons';
import { Badge, Tool, ToolButton, ToolSeparator } from '#ui/jsx';

import { THEME_GLOBAL } from '../../addons/themes/shared';
import { t } from '../../common/i18n';
import type { App } from '../app';
import { restartGrid } from '../canvas/grid';
import { Shown } from '../canvas/view';
import { Icon } from '../icon';
import { toggleFullscreen, togglePanel, toggleSidebar } from '../layout';
import { hasBottomBar } from '../narrow';
import { openSelectedInEditor, selectedFile } from '../openInEditor';
import { onRight } from '../panels/panelSize';
import { getConfig, visibleTools, type ToolSpec } from '../registry';
import { toggleCompare } from '../review/compareMode';
import { sources } from '../review/compareSource';
import { canCompare } from '../review/compareStatus';
import { docsPage } from '../review/docsChanges';
import { isLanguageGlobal } from '../settings/componentSettings';
import { shortcutLabel } from '../settings/shortcuts';
import { linkToCopy, markdownToCopy } from '../shareLink';
import { feature, state } from '../state';
import { onDocsPage, onGrid, storyOnly, withoutStory } from '../storyOnly';
import { copy } from '../ui';
import { iframeUrl } from '../url';
import { isHeld, remount, runInteractions } from './autoplay';
import { GlobalPicker } from './globalPicker';
import { afterLine, byKind } from './toolbarGroups';
import { openToolBox, overflow } from './toolbarOverflow';

import s from '../shell.module.css';

/** What a registered tool shows; nothing when it throws. */
function contentOf(tool: ToolSpec, app: App): ReturnType<ToolSpec['render']> {
  try {
    return tool.render(app.context());
  } catch (error) {
    console.error(`[soroe] tool "${tool.id}" failed to render`, error);
    return null;
  }
}

/** One tool, or a few that belong together, which move into the box of "More tools" as one. */
type Item = { id: string; content: ComponentChildren };

const isHidden = (id: string): boolean => getConfig().toolbar?.[id]?.hidden === true;

/** The core button `id`, unless `setConfig({ toolbar: { <id>: { hidden: true } } })` hides it. */
const core = (id: string, content: ComponentChildren): Item[] =>
  isHidden(id) ? [] : [{ id, content }];

function registered(app: App, area: 'start' | 'end'): Item[] {
  return visibleTools(app.context(), area).flatMap((tool) => {
    const content = contentOf(tool, app);
    const parts = (Array.isArray(content) ? content : [content]).filter((part) => part !== null);
    return parts.length === 0
      ? []
      : // oxlint-disable-next-line react/no-array-index-key -- アドオンが返す並びに、ほかの目印は無い
        [{ id: tool.id, content: parts.map((part, i) => <Shown key={i} content={part} />) }];
  });
}

const globalPickers = (app: App): Item[] =>
  feature('toolbars')
    ? Object.entries(state.globalTypes)
        .filter(([, { toolbar }]) => toolbar !== undefined)
        .map(([name, type]) => ({
          id: `global:${isLanguageGlobal(name) ? 'locale' : name}`,
          content: <GlobalPicker app={app} name={name} type={type} />,
        }))
        .filter(({ id }) => !isHidden(id))
    : [];

/** The render time is only there when asked for: `setConfig({ toolbar: { renderTime: { hidden: false } } })`. */
const showsRenderTime = (): boolean => getConfig().toolbar?.['renderTime']?.hidden === false;

/** What stands at the end of the row, before the button of the panel. */
function endItems(app: App): Item[] {
  const docs = withoutStory();
  const compares = !onGrid() && (canCompare() || docsPage() !== undefined);
  return [
    ...(state.renderMs === undefined || onGrid() || !showsRenderTime()
      ? []
      : core(
          'renderTime',
          <span
            class={s['tool-note']}
            title={onDocsPage() ? t('Render time of the whole page') : t('Render time')}
          >
            <Badge>{`${String(state.renderMs)} ms`}</Badge>
          </span>,
        )),
    ...registered(app, 'end'),
    ...(compares || (docs && sources.length > 0)
      ? core(
          'compare',
          <ToolButton
            icon={<CompareIcon />}
            label={
              compares ? t('Compare before and after') : storyOnly(t('Compare before and after'))
            }
            onClick={() => toggleCompare(app)}
            pressed={state.compare !== undefined && compares}
            disabled={!compares}
          />,
        )
      : []),
    ...(isHeld() && !docs
      ? core(
          'play',
          <ToolButton
            icon={<PlayIcon />}
            label={t('Run interactions')}
            onClick={() => runInteractions(app)}
          />,
        )
      : []),
    ...core(
      'remount',
      <ToolButton
        icon={<ReloadIcon />}
        label={`${t('Remount component')} [${shortcutLabel('remount')}]`}
        onClick={() => (onGrid() ? restartGrid() : remount(app))}
      />,
    ),
    ...core(
      'fullscreen',
      <ToolButton
        icon={<ExpandIcon />}
        label={`${t('Go full screen')} [${shortcutLabel('fullScreen')}]`}
        onClick={() => toggleFullscreen(app)}
        pressed={state.fullscreen}
      />,
    ),
    ...core(
      'eject',
      <ToolButton
        icon={<ExternalIcon />}
        label={onGrid() ? storyOnly(t('Open canvas in new tab')) : t('Open canvas in new tab')}
        disabled={onGrid()}
        onClick={() => {
          globalThis.open(iframeUrl(), '_blank');
        }}
      />,
    ),
    ...core(
      'copy',
      <ToolButton
        icon={<LinkIcon />}
        label={t('Copy link')}
        onClick={() => void copy(linkToCopy(), t('Link copied'))}
      />,
    ),
    ...(markdownToCopy() === undefined
      ? []
      : core(
          'copy-markdown',
          <ToolButton
            icon={<CopyIcon />}
            label={t('Copy as Markdown')}
            onClick={() => void copy(markdownToCopy() ?? location.href, t('Link copied'))}
          />,
        )),
    ...(selectedFile() === undefined || onGrid()
      ? []
      : core(
          'open-in-editor',
          <ToolButton
            icon={<PencilIcon />}
            label={`${t('Open in editor')} [${shortcutLabel('openInEditor')}]`}
            onClick={openSelectedInEditor}
          />,
        )),
  ];
}

const THEME_SWITCHES = new Set([
  `global:${THEME_GLOBAL}`,
  'storybook/themes/tool',
  'storybook/dark-mode',
]);

/** Next to a switch for the theme, a background to choose is easily taken for the same thing. */
const boxOnly = (items: readonly Item[]): Set<string> =>
  new Set(items.some(({ id }) => THEME_SWITCHES.has(id)) ? ['storybook/background'] : []);

/** `toolbarOverflow.ts` measures it by `data-slot`, with the line before another kind of tool (`line`). */
function Slot({ id, content, line = false }: Item & { line?: boolean }) {
  return (
    <span class={s['tool-slot']} data-slot={id} data-line={line ? '' : undefined}>
      {line ? <ToolSeparator /> : null}
      {content}
    </span>
  );
}

/** The "…" button and its box, which is there while closed too: it knows whether something in it is on. */
function MoreTools({ app, items }: { app: App; items: Item[] }) {
  const label = overflow.on ? t('More tools (some are on)') : t('More tools');
  return (
    <span class={s['more-tools']}>
      <Tool
        title={label}
        aria-label={label}
        aria-expanded={overflow.open ? 'true' : 'false'}
        aria-controls="soroe-more-tools"
        active={overflow.on}
        data-more-tools=""
        onClick={() => openToolBox(app, !overflow.open)}
      >
        <Icon name={EllipsisIcon} size="l" />
      </Tool>
      <div
        id="soroe-more-tools"
        class={s['tool-box']}
        role="group"
        aria-label={t('More tools')}
        data-tool-box=""
        hidden={!overflow.open}
      >
        {items.map((item) => (
          <Slot key={item.id} {...item} />
        ))}
      </div>
    </span>
  );
}

/** The same on stories and docs pages. What cannot work on a docs page is disabled there, so that nothing moves. */
export function Toolbar({ app }: { app: App }) {
  const docs = withoutStory();
  // The bar at the bottom has the buttons of the sidebar and the panel
  const bar = hasBottomBar();
  const start = byKind([...registered(app, 'start'), ...globalPickers(app)]);
  const end = endItems(app);
  const only = boxOnly([...start, ...end]);
  const inBox = ({ id }: Item): boolean => only.has(id) || overflow.boxed.has(id);
  const inRow = (item: Item): boolean => !inBox(item);
  const boxed = [...start, ...end].filter(inBox);
  const row = start.filter(inRow);
  const lines = afterLine(row);
  return (
    <>
      {bar || isHidden('sidebar') ? null : (
        <span class={s['tool-slot']} data-fixed="">
          <ToolButton
            icon={<PanelLeftIcon />}
            label={`${t('Toggle sidebar')} [${shortcutLabel('toggleNav')}]`}
            onClick={() => toggleSidebar(app)}
            pressed={!state.fullscreen && state.sidebarOpen}
          />
          <ToolSeparator />
        </span>
      )}
      {row.map((item) => (
        <Slot key={item.id} {...item} line={lines.has(item.id)} />
      ))}
      <span class={s['spacer']} />
      {end.filter(inRow).map((item) => (
        <Slot key={item.id} {...item} />
      ))}
      {boxed.length === 0 ? null : <MoreTools app={app} items={boxed} />}
      {bar || isHidden('addons') ? null : (
        <span class={s['tool-slot']} data-fixed="">
          <ToolButton
            icon={onRight() ? <PanelRightIcon /> : <PanelBottomIcon />}
            label={storyOnly(`${t('Toggle addons panel')} [${shortcutLabel('togglePanel')}]`)}
            onClick={() => togglePanel(app)}
            pressed={!docs && state.panelOpen}
            disabled={docs}
          />
        </span>
      )}
    </>
  );
}
