/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import {
  CopyIcon,
  ExpandIcon,
  FileIcon,
  LayersIcon,
  LineIcon,
  MapIcon,
  MoveIcon,
  PanelLeftIcon,
  PanelRightIcon,
  PauseIcon,
  PlayIcon,
  PointerIcon,
  RedoIcon,
  SearchIcon,
  TrashIcon,
  UndoIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from '#icons';
import { useId, useState } from '#jsx';
import { Menu, MenuItem, MenuSeparator, Tool, ToolButton, ToolSeparator } from '#soroe-ui';

import type { DownloadKind } from './downloads';
import type { ToolName } from './editor/editor';
import type { Stage } from './editor/stage';
import type { OwnShape } from './file/library';
import { formatOf } from './file/open';
import { FromTemplate } from './fromTemplate';
import { FromText } from './fromText';
import type { Thing } from './model';
import { languageOf, percentOf, type DiagramWords } from './words';

import s from './diagram.module.css';

const hasFlow = (thing: Thing): boolean => thing.kind === 'line' && thing.flow !== undefined;

export type DiagramBarProps = {
  stage: Stage | undefined;
  words: DiagramWords;
  locale: string;
  readOnly: boolean;
  /** The drawings to begin with that the app brings. */
  templates: readonly OwnShape[];
  /** Without room for everything on a line or two: no lines between the groups, and no hand, as a finger is one. */
  narrow: boolean;
  shapes: boolean;
  format: boolean;
  map: boolean;
  onMap: () => void;
  onSearch: () => void;
  onShapes: () => void;
  onFormat: () => void;
  onOpen: () => void;
  onSave: (() => void) | undefined;
  onDownload: (kind: DownloadKind) => void;
  onPrint: () => void;
};

const PICTURES: readonly DownloadKind[] = ['png', 'svg', 'drawio.png', 'drawio.svg'];

/** The bar above the drawing. */
export function DiagramBar(props: DiagramBarProps) {
  const { stage, words, locale, readOnly, narrow, shapes, format, onSave, onDownload } = props;
  const editor = stage?.editor;
  const commands = stage?.commands;
  const state = editor?.state();
  const count = editor?.selection().length ?? 0;
  const nothing = count === 0;
  // The form that the drawing came in is the first
  const isDrawio = editor !== undefined && formatOf(editor.diagram()) === 'drawio';
  const files: readonly DownloadKind[] = isDrawio ? ['drawio', 'json'] : ['json', 'drawio'];
  const fromTextId = useId();
  const fromTemplateId = useId();
  const [asked, setAsked] = useState(false);
  const between = narrow ? null : <ToolSeparator />;
  const tool = (name: ToolName, label: string, icon: typeof MoveIcon) => {
    const Icon = icon;
    return (
      <ToolButton
        icon={<Icon />}
        label={label}
        pressed={state === undefined ? name === 'select' : state.tool === name}
        onClick={() => editor?.set({ tool: name })}
      />
    );
  };
  return (
    <div className={s['bar']} role="group" aria-label={words.tools}>
      {readOnly ? null : (
        <ToolButton
          icon={<PanelLeftIcon />}
          label={words.shapes}
          pressed={shapes}
          onClick={props.onShapes}
        />
      )}
      <Menu label={words.file} icon={<FileIcon />}>
        {readOnly ? null : <MenuItem title={words.open} onClick={props.onOpen} />}
        {onSave === undefined || readOnly ? null : <MenuItem title={words.save} onClick={onSave} />}
        {readOnly ? null : (
          <>
            <MenuItem
              title={words.fromTemplate}
              opens={fromTemplateId}
              onClick={() => setAsked(true)}
            />
            <MenuItem title={words.fromText} opens={fromTextId} />
            <MenuSeparator />
          </>
        )}
        {files.map((kind) => (
          <MenuItem key={kind} title={words.downloads[kind]} onClick={() => onDownload(kind)} />
        ))}
        <MenuSeparator />
        {PICTURES.map((kind) => (
          <MenuItem key={kind} title={words.downloads[kind]} onClick={() => onDownload(kind)} />
        ))}
        <MenuSeparator />
        <MenuItem title={words.print} onClick={props.onPrint} />
      </Menu>
      {between}
      {tool('select', words.select, PointerIcon)}
      {narrow ? null : tool('hand', words.hand, MoveIcon)}
      {readOnly ? null : tool('line', words.line, LineIcon)}
      {between}
      {readOnly ? null : (
        <>
          <ToolButton
            icon={<UndoIcon />}
            label={words.undo}
            disabled={editor?.canUndo() !== true}
            onClick={() => editor?.undo()}
          />
          <ToolButton
            icon={<RedoIcon />}
            label={words.redo}
            disabled={editor?.canRedo() !== true}
            onClick={() => editor?.redo()}
          />
          {between}
          <ToolButton
            icon={<CopyIcon />}
            label={words.duplicate}
            disabled={nothing}
            onClick={() => commands?.duplicate()}
          />
          <ToolButton
            icon={<TrashIcon />}
            label={words.remove}
            disabled={nothing}
            onClick={() => commands?.remove()}
          />
          <Menu label={words.arrange} icon={<LayersIcon />}>
            <MenuItem title={words.toFront} onClick={() => commands?.arrange('front')} />
            <MenuItem title={words.forward} onClick={() => commands?.arrange('forward')} />
            <MenuItem title={words.backward} onClick={() => commands?.arrange('backward')} />
            <MenuItem title={words.toBack} onClick={() => commands?.arrange('back')} />
            <MenuSeparator />
            {count < 2 ? null : <MenuItem title={words.group} onClick={() => commands?.group()} />}
            {commands?.hasGroup() === true ? (
              <MenuItem title={words.ungroup} onClick={() => commands.ungroup()} />
            ) : null}
            {nothing ? null : <MenuItem title={words.lock} onClick={() => commands?.lock()} />}
            {commands?.hasLocked() === true ? (
              <MenuItem title={words.unlockAll} onClick={() => commands.unlockAll()} />
            ) : null}
          </Menu>
          {between}
        </>
      )}
      <span className={s['zoom']}>
        <ToolButton
          icon={<ZoomOutIcon />}
          label={words.zoomOut}
          onClick={() => commands?.zoomBy(-1)}
        />
        <Tool className={s['scale']} title={words.actualSize} onClick={() => commands?.zoomTo(1)}>
          {percentOf(state?.view.scale ?? 1, locale)}
        </Tool>
        <ToolButton
          icon={<ZoomInIcon />}
          label={words.zoomIn}
          onClick={() => commands?.zoomBy(1)}
        />
        <ToolButton icon={<ExpandIcon />} label={words.fit} onClick={() => commands?.fit()} />
        <ToolButton
          icon={<MapIcon />}
          label={words.map}
          pressed={props.map}
          onClick={props.onMap}
        />
        {editor?.page().things.some(hasFlow) === true ? (
          <ToolButton
            icon={state?.still === true ? <PlayIcon /> : <PauseIcon />}
            label={state?.still === true ? words.flowOn : words.flowOff}
            onClick={() => editor.set({ still: state?.still !== true })}
          />
        ) : null}
        <ToolButton icon={<SearchIcon />} label={words.search} onClick={props.onSearch} />
      </span>
      {readOnly ? null : (
        <>
          <span className={s['space']} />
          <ToolButton
            icon={<PanelRightIcon />}
            label={words.format}
            pressed={format}
            onClick={props.onFormat}
          />
          {stage === undefined ? null : (
            <>
              <FromTemplate
                id={fromTemplateId}
                stage={stage}
                words={words}
                language={languageOf(locale)}
                own={props.templates}
                shown={asked}
              />
              <FromText id={fromTextId} stage={stage} words={words} />
            </>
          )}
        </>
      )}
    </div>
  );
}
