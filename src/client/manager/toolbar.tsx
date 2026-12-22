/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import {
  CompareIcon,
  EllipsisIcon,
  ExpandIcon,
  ExternalIcon,
  LanguageIcon,
  LinkIcon,
  MoonIcon,
  PaletteIcon,
  PanelBottomIcon,
  PanelLeftIcon,
  PanelRightIcon,
  PencilIcon,
  ReloadIcon,
  SunIcon,
} from '#icons';
/** Toolbar above the canvas: core buttons around the tools registered by essentials and addons. */
import type { ComponentChildren } from '#preact';
import { Badge, Icon, Tool, ToolButton, ToolSelect, ToolSeparator } from '#ui/jsx';

import { lightAndDark, THEME_GLOBAL } from '../../addons/themes/shared';
import type { GlobalType } from '../../types';
import { t } from '../i18n';
import type { App } from './app';
import { toggleCompare } from './compare';
import { canCompare, source } from './compareSource';
import { sameValue, updateChoice } from './componentChoices';
import { toolbarItems } from './componentSettings';
import { toggleFullscreen, togglePanel, toggleSidebar } from './layout';
import { modeLabel } from './modeLabel';
import { hasBottomBar } from './narrow';
import { openSelectedInEditor, selectedFile } from './openInEditor';
import { onRight } from './panelSize';
import { getConfig, visibleTools, type ToolSpec } from './registry';
import { shortcutLabel } from './shortcuts';
import { feature, globalOf, state } from './state';
import { storyOnly } from './storyOnly';
import { openToolBox, overflow } from './toolbarOverflow';
import { copy } from './ui';
import { iframeUrl } from './url';
import { Shown } from './view';

import s from './shell.module.css';

/** Names of the globals that choose a language, which gets an icon instead of its value. */
const LANGUAGE_GLOBALS = new Set(['locale', 'lang', 'language']);

const globalIcon = (name: string): ComponentChildren => {
  if (LANGUAGE_GLOBALS.has(name.toLowerCase())) return <Icon name={LanguageIcon} size="l" />;
  return name === THEME_GLOBAL ? <Icon name={PaletteIcon} size="l" /> : undefined;
};

function GlobalPicker({ app, name, type }: { app: App; name: string; type: GlobalType }) {
  const { value: current, locked } = globalOf(name);
  const items = toolbarItems(type);
  const choose = (value: unknown): void => {
    updateChoice(name, value);
    app.setGlobals({ [name]: value });
  };
  const modes = lightAndDark(items);
  if (modes !== undefined) {
    const dark = sameValue(current, modes.dark.value);
    return (
      <ToolButton
        icon={dark ? <SunIcon /> : <MoonIcon />}
        label={modeLabel(dark, locked)}
        disabled={locked}
        onClick={() => choose((dark ? modes.light : modes.dark).value)}
      />
    );
  }
  const title = type.toolbar?.title;
  const icon = globalIcon(name);
  return (
    <ToolSelect
      label={title ?? name}
      title={locked ? t('Set by this story (globals)') : type.description}
      prefix={icon}
      iconOnly={icon !== undefined}
      showLabel={title !== undefined}
      items={items.map((it) => ({ value: JSON.stringify(it.value), title: it.title }))}
      value={JSON.stringify(current)}
      disabled={locked}
      onChange={(v) => choose(JSON.parse(v))}
    />
  );
}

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
          id: `global:${LANGUAGE_GLOBALS.has(name.toLowerCase()) ? 'locale' : name}`,
          content: <GlobalPicker app={app} name={name} type={type} />,
        }))
    : [];

/** What stands at the end of the row, before the button of the panel. */
function endItems(app: App): Item[] {
  const docs = state.viewMode === 'docs';
  return [
    ...(docs || state.renderMs === undefined
      ? []
      : core(
          'renderTime',
          <span class={s['tool-note']} title={t('Render time')}>
            <Badge>{`${String(state.renderMs)} ms`}</Badge>
          </span>,
        )),
    ...registered(app, 'end'),
    ...(canCompare() || (docs && source !== undefined)
      ? core(
          'compare',
          <ToolButton
            icon={<CompareIcon />}
            label={storyOnly(t('Compare before and after'))}
            onClick={() => toggleCompare(app)}
            active={state.compare !== undefined && !docs}
            disabled={docs}
          />,
        )
      : []),
    ...core(
      'remount',
      <ToolButton
        icon={<ReloadIcon />}
        label={`${t('Remount component')} [${shortcutLabel('remount')}]`}
        onClick={() => app.post({ type: 'rerun' })}
      />,
    ),
    ...core(
      'fullscreen',
      <ToolButton
        icon={<ExpandIcon />}
        label={`${t('Go full screen')} [${shortcutLabel('fullScreen')}]`}
        onClick={() => toggleFullscreen(app)}
        active={state.fullscreen}
      />,
    ),
    ...core(
      'eject',
      <ToolButton
        icon={<ExternalIcon />}
        label={t('Open canvas in new tab')}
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
        onClick={() => void copy(location.href, t('Link copied'))}
      />,
    ),
    ...(selectedFile() === undefined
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

/** `toolbarOverflow.ts` measures it by `data-slot`. */
function Slot({ id, content }: Item) {
  return (
    <span class={s['tool-slot']} data-slot={id}>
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
  const docs = state.viewMode === 'docs';
  // The bar at the bottom has the buttons of the sidebar and the panel
  const bar = hasBottomBar();
  const start = [...registered(app, 'start'), ...globalPickers(app)];
  const end = endItems(app);
  const only = boxOnly([...start, ...end]);
  const inBox = ({ id }: Item): boolean => only.has(id) || overflow.boxed.has(id);
  const inRow = (item: Item): boolean => !inBox(item);
  const boxed = [...start, ...end].filter(inBox);
  return (
    <>
      {bar || isHidden('sidebar') ? null : (
        <span class={s['tool-slot']} data-fixed="">
          <ToolButton
            icon={<PanelLeftIcon />}
            label={`${t('Toggle sidebar')} [${shortcutLabel('toggleNav')}]`}
            onClick={() => toggleSidebar(app)}
            active={!state.fullscreen && state.sidebarOpen}
          />
          <ToolSeparator />
        </span>
      )}
      {start.filter(inRow).map((item) => (
        <Slot key={item.id} {...item} />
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
            active={!docs && state.panelOpen}
            disabled={docs}
          />
        </span>
      )}
    </>
  );
}
