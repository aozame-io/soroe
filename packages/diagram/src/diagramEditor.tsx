/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useId, useRef, useState } from '#jsx';
import { Notice, useLocale } from '#soroe-ui';

import { cx } from './cx';
import { describe } from './describe';
import { DiagramBar } from './diagramBar';
import { download, OPENED, openedFile, type DownloadKind, type Failure } from './downloads';
import { createEchoes } from './echoes';
import { createStage, type Stage } from './editor/stage';
import { filesOf, type FieldEvent } from './events';
import type { OwnShape } from './file/library';
import { FormatPanel } from './formatPanel';
import { newDiagram, type Diagram } from './model';
import { PageTabs } from './pageTabs';
import { printDiagram } from './printing';
import { SearchBar } from './searchBar';
import { ShapesPanel } from './shapesPanel';
import { wordsOf, type DiagramOwnWords } from './words';

import s from './diagram.module.css';

export type DiagramEditorProps = {
  /** What the drawing is, in a few words: the name of the editor for screen readers. */
  label: string;
  /** The drawing, as `readDiagram` or `newDiagram` gives it. Another one than the editor passed to `onChange` last is opened anew, without a way back to the one before. */
  diagram?: Diagram;
  /** The drawing to begin with, when the editor keeps it itself. */
  defaultDiagram?: Diagram;
  /** An edit was made: once for each step that can be undone, not while something is dragged. */
  onChange?: (diagram: Diagram) => void;
  /** Ctrl+S or ⌘S on the drawing, and “Save” in the menu. Left out, there is no such item, and the key is the browser's. */
  onSave?: (diagram: Diagram) => void;
  /** “Open” in the menu, when the app has a way of its own to choose a file. Left out, a file from the device is opened. */
  onOpen?: () => void;
  /** The shapes of the reader's own below the list of shapes, when the app keeps them. */
  ownShapes?: readonly OwnShape[];
  /** The reader's own shapes to begin with, when the editor keeps them itself. */
  defaultOwnShapes?: readonly OwnShape[];
  /** A shape was kept, or taken out of them. */
  onOwnShapesChange?: (shapes: readonly OwnShape[]) => void;
  /** Templates of the app, before ours in the window that the File menu opens. `drawing` is the text of a `.drawio` file. */
  templates?: readonly OwnShape[];
  /** The name of the files that are downloaded, without the end such as `.drawio`. */
  name?: string;
  /** To look at: it can be moved, zoomed and downloaded, not changed. */
  readOnly?: boolean;
  /** A locale for the words, such as `ja`. Left out, that of `UiProvider`, then of the page. */
  locale?: string;
  /** Words of your own in place of ours: `{ save: 'Publish' }`. */
  words?: DiagramOwnWords;
  /** For its place on the page, such as the height. */
  className?: string | undefined;
};

type Panels = { shapes: boolean; format: boolean; narrow: boolean };

/**
 * Draws diagrams: shapes that are joined by lines, on one page or several. It has a form of its own for files, and opens
 * and saves the `.drawio` files of diagrams.net; what is in such a file that it does not know stays in it.
 */
export function DiagramEditor(props: DiagramEditorProps) {
  const { label, diagram, defaultDiagram, name = 'diagram', readOnly = false, className } = props;
  const locale = useLocale(props.locale);
  const words = wordsOf(locale, props.words);
  const helpId = useId();
  const hostRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<Stage | undefined>(undefined);
  const [, setVersion] = useState(0);
  const [panels, setPanels] = useState<Panels>({
    shapes: true,
    format: true,
    narrow: false,
  });
  // How often it was asked for since it was opened: again puts the focus back into its field
  const [searches, setSearches] = useState(0);
  const [mapped, setMapped] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  // What went wrong with a file, until the next one
  const [failed, setFailed] = useState<Failure | undefined>(undefined);
  const [kept, setKept] = useState<readonly OwnShape[]>(props.defaultOwnShapes ?? []);
  // What the editor calls later is what the app passes now
  const latestRef = useRef({
    props,
    words,
    shown: diagram ?? defaultDiagram,
    given: diagram,
    echoes: createEchoes(),
  });
  useEffect(() => {
    latestRef.current.props = props;
    latestRef.current.words = words;
  });

  useEffect(() => {
    const host = hostRef.current;
    if (host === null) return undefined;
    const now = latestRef.current;
    const first = now.shown ?? newDiagram(now.words.pageName(1));
    let before: readonly unknown[] = [];
    const made = createStage(host, {
      diagram: first,
      fixed: now.props.readOnly === true,
      classes: { paper: s['paper'], over: s['over'], field: s['field'] },
      words: () => ({ newText: now.words.newText, typing: now.words.typing }),
      save() {
        const { onSave } = now.props;
        return onSave === undefined ? undefined : () => onSave(made.editor.diagram());
      },
      search: () => setSearches((times) => times + 1),
      whole: host.closest('section'),
      noPicture: () => setFailed('noPicture'),
      onChange(next) {
        now.shown = next;
        now.echoes.told(next);
        now.props.onChange?.(next);
      },
      onState() {
        // The panels show nothing of a drag that is going on, so they are not drawn with it
        const { history, view, tool, fixed } = made.editor.state();
        const next = [history, view.scale, tool, fixed];
        if (next.every((value, i) => value === before[i])) return;
        before = next;
        setVersion((version: number) => version + 1);
      },
    });
    now.shown = made.editor.diagram();
    setStage(made);
    const { width } = host.ownerDocument.documentElement.getBoundingClientRect();
    const own = host.parentElement?.getBoundingClientRect().width ?? width;
    if (own < NARROW) setPanels({ shapes: false, format: false, narrow: true });
    return () => {
      made.destroy();
    };
  }, []);
  useEffect(() => {
    // The panels have just taken their room, or made some: before that, the drawing would jump under the mouse
    stage?.commands.fit();
    stage?.appear();
  }, [stage, panels.narrow]);
  useEffect(() => {
    stage?.editor.set({ fixed: readOnly });
  }, [stage, readOnly]);
  useEffect(() => {
    const now = latestRef.current;
    // hono/jsx runs an effect again though nothing it names has changed
    if (diagram === undefined || stage === undefined || diagram === now.given) return;
    now.given = diagram;
    if (now.echoes.isBack(diagram) || diagram === now.shown) return;
    now.shown = diagram;
    stage.editor.open(diagram);
    stage.commands.fit();
  }, [stage, diagram]);

  useEffect(() => {
    stage?.mapOn(mapRef.current ?? undefined);
  }, [stage, mapped]);

  const open = async (event: FieldEvent): Promise<void> => {
    const [file] = filesOf(event);
    if (file === undefined || stage === undefined) return;
    const next = await openedFile(file);
    setFailed(typeof next === 'string' ? next : undefined);
    if (typeof next === 'string') return;
    stage.editor.open(next);
    stage.commands.fit();
    const now = latestRef.current;
    now.shown = stage.editor.diagram();
    now.echoes.told(now.shown);
    now.props.onChange?.(now.shown);
  };
  const save = async (kind: DownloadKind): Promise<void> => {
    if (stage === undefined) return;
    const now = stage.editor.diagram();
    setFailed(await download(kind, now, now.pages.indexOf(stage.editor.page()), name));
  };
  /** Where there is no room for both beside the drawing, one takes the place of the other. */
  const toggle = (which: 'shapes' | 'format'): void => {
    setPanels((before: Panels) => ({
      ...before,
      ...(before.narrow ? { shapes: false, format: false } : {}),
      [which]: !before[which],
    }));
  };
  /** Where the list lies over the drawing, it makes way for what was just put there. */
  const added = (): void => {
    if (panels.narrow) setPanels((before: Panels) => ({ ...before, shapes: false }));
  };
  const { onSave } = props;
  const editor = stage?.editor;

  return (
    <section
      className={cx(s['editor'], panels.narrow && s['is-narrow'], className)}
      aria-label={label}
    >
      <DiagramBar
        stage={stage}
        words={words}
        locale={locale}
        readOnly={readOnly}
        templates={props.templates ?? []}
        narrow={panels.narrow}
        shapes={panels.shapes}
        format={panels.format}
        map={mapped}
        onMap={() => setMapped(!mapped)}
        onSearch={() => setSearches((times) => times + 1)}
        onShapes={() => toggle('shapes')}
        onFormat={() => toggle('format')}
        onOpen={props.onOpen ?? (() => fileRef.current?.click())}
        onSave={
          onSave === undefined
            ? undefined
            : () => {
                if (stage !== undefined) onSave(stage.editor.diagram());
              }
        }
        onDownload={(kind) => {
          void save(kind);
        }}
        onPrint={() => {
          if (stage !== undefined) printDiagram(stage.editor.diagram(), name);
        }}
      />
      <input
        ref={fileRef}
        type="file"
        accept={OPENED}
        hidden
        onChange={(event: FieldEvent) => {
          void open(event);
        }}
      />
      {failed === undefined ? null : (
        <Notice tone="danger" alert onClose={() => setFailed(undefined)}>
          {words[failed]}
        </Notice>
      )}
      <div className={s['body']}>
        {readOnly || !panels.shapes ? null : (
          <ShapesPanel
            className={s['shapes']}
            stage={stage}
            words={words}
            name={name}
            own={props.ownShapes ?? kept}
            onOwn={(shapes) => {
              setKept(shapes);
              props.onOwnShapesChange?.(shapes);
            }}
            onAdded={added}
            onFailed={setFailed}
          />
        )}
        {/* The drawing is put in here by editor/stage.ts: nothing is drawn inside */}
        <div
          ref={hostRef}
          className={s['canvas']}
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the drawing takes the keyboard: it goes through the shapes and moves them
          tabIndex={0}
          role="application"
          aria-label={words.canvas}
          aria-describedby={readOnly ? undefined : helpId}
        />
        <div className={s['over-canvas']}>
          {searches > 0 && stage !== undefined ? (
            <SearchBar
              asked={searches}
              stage={stage}
              words={words}
              onClose={() => {
                setSearches(0);
                hostRef.current?.focus({ preventScroll: true });
              }}
            />
          ) : null}
          {/* For a mouse or a finger; the keyboard has the arrow keys and “Show everything” */}
          {mapped ? <div ref={mapRef} className={s['map']} aria-hidden="true" /> : null}
        </div>
        {readOnly || !panels.format || stage === undefined || editor === undefined ? null : (
          <aside className={s['format']} aria-label={words.format}>
            <FormatPanel editor={editor} commands={stage.commands} words={words} />
          </aside>
        )}
      </div>
      {editor === undefined ? null : <PageTabs editor={editor} words={words} readOnly={readOnly} />}
      <div className={s['said']} id={helpId}>
        {words.canvasHelp}
      </div>
      <div className={s['said']} role="status">
        {editor === undefined || editor.selection().length === 0 ? '' : describe(editor, words)}
      </div>
    </section>
  );
}
/** Below this width the panels lie over the drawing, and are closed at first. */
const NARROW = 720;
