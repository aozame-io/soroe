/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import {
  CompareIcon,
  ExpandIcon,
  ExternalIcon,
  LinkIcon,
  PanelBottomIcon,
  PanelLeftIcon,
  PanelRightIcon,
  PencilIcon,
  ReloadIcon,
} from '#icons';
/** Toolbar above the canvas: core buttons around the tools registered by essentials and addons. */
import type { ComponentChildren } from '#preact';
import { Badge, ToolButton, ToolSelect, ToolSeparator } from '#ui/jsx';

import type { GlobalType } from '../../types';
import { t } from '../i18n';
import type { App } from './app';
import { toggleCompare } from './compare';
import { canCompare } from './compareSource';
import { updateChoice } from './componentChoices';
import { toolbarItems } from './componentSettings';
import { toggleFullscreen, togglePanel, toggleSidebar } from './layout';
import { hasBottomBar } from './narrow';
import { openSelectedInEditor, selectedFile } from './openInEditor';
import { onRight } from './panelSize';
import { getConfig, visibleTools, type ToolSpec } from './registry';
import { shortcutLabel } from './shortcuts';
import { feature, globalOf, state } from './state';
import { copy } from './ui';
import { iframeUrl } from './url';
import { Shown } from './view';

import s from './shell.module.css';

function GlobalPicker({ app, name, type }: { app: App; name: string; type: GlobalType }) {
  const tb = type.toolbar;
  if (tb === undefined) return null;
  const { value: current, locked } = globalOf(name);
  return (
    <ToolSelect
      label={tb.title ?? name}
      title={locked ? t('Set by this story (globals)') : type.description}
      showLabel={tb.title !== undefined}
      items={toolbarItems(type).map((it) => ({ value: JSON.stringify(it.value), title: it.title }))}
      value={JSON.stringify(current)}
      disabled={locked}
      onChange={(v) => {
        const value: unknown = JSON.parse(v);
        updateChoice(name, value);
        app.setGlobals({ [name]: value });
      }}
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

function Tools({ app, area }: { app: App; area: 'start' | 'end' }) {
  return visibleTools(app.context(), area).flatMap((tool) => {
    const content = contentOf(tool, app);
    return (Array.isArray(content) ? content : [content]).map((item, i) => (
      <Shown key={`${tool.id} ${String(i)}`} content={item} />
    ));
  });
}

/** A core toolbar button, unless `setConfig({ toolbar: { <id>: { hidden: true } } })` hides it. */
function Core({ id, children }: { id: string; children: ComponentChildren }) {
  return getConfig().toolbar?.[id]?.hidden === true ? null : children;
}

export function Toolbar({ app }: { app: App }) {
  const story = state.viewMode !== 'docs';
  const sidebarShown = state.sidebarOpen && !state.fullscreen;
  // The bar at the bottom has the buttons of the sidebar and the panel
  const bar = hasBottomBar();
  return (
    <>
      {bar ? null : (
        <Core id="sidebar">
          <ToolButton
            icon={<PanelLeftIcon />}
            label={`${t('Toggle sidebar')} [${shortcutLabel('toggleNav')}]`}
            onClick={() => toggleSidebar(app)}
            active={sidebarShown}
          />
          <ToolSeparator />
        </Core>
      )}
      <Tools app={app} area="start" />
      {feature('toolbars')
        ? Object.entries(state.globalTypes).map(([name, type]) => (
            <GlobalPicker key={name} app={app} name={name} type={type} />
          ))
        : null}
      <span class={s['spacer']} />
      {state.renderMs === undefined ? null : (
        <Core id="renderTime">
          <span title={story ? t('Render time') : t('Render time of the whole page')}>
            <Badge>{`${String(state.renderMs)} ms`}</Badge>
          </span>
        </Core>
      )}
      <Tools app={app} area="end" />
      {canCompare() ? (
        <Core id="compare">
          <ToolButton
            icon={<CompareIcon />}
            label={t('Compare before and after')}
            onClick={() => toggleCompare(app)}
            active={state.compare !== undefined}
          />
        </Core>
      ) : null}
      <Core id="remount">
        <ToolButton
          icon={<ReloadIcon />}
          label={`${t('Remount component')} [${shortcutLabel('remount')}]`}
          onClick={() => app.post({ type: 'rerun' })}
        />
      </Core>
      <Core id="fullscreen">
        <ToolButton
          icon={<ExpandIcon />}
          label={`${t('Go full screen')} [${shortcutLabel('fullScreen')}]`}
          onClick={() => toggleFullscreen(app)}
          active={state.fullscreen}
        />
      </Core>
      <Core id="eject">
        <ToolButton
          icon={<ExternalIcon />}
          label={t('Open canvas in new tab')}
          onClick={() => {
            globalThis.open(iframeUrl(), '_blank');
          }}
        />
      </Core>
      <Core id="copy">
        <ToolButton
          icon={<LinkIcon />}
          label={t('Copy link')}
          onClick={() => void copy(location.href, t('Link copied'))}
        />
      </Core>
      {selectedFile() === undefined ? null : (
        <Core id="open-in-editor">
          <ToolButton
            icon={<PencilIcon />}
            label={`${t('Open in editor')} [${shortcutLabel('openInEditor')}]`}
            onClick={openSelectedInEditor}
          />
        </Core>
      )}
      {story && !bar ? (
        <Core id="addons">
          <ToolButton
            icon={onRight() ? <PanelRightIcon /> : <PanelBottomIcon />}
            label={`${t('Toggle addons panel')} [${shortcutLabel('togglePanel')}]`}
            onClick={() => togglePanel(app)}
            active={state.panelOpen}
          />
        </Core>
      ) : null}
    </>
  );
}
