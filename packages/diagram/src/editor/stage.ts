/**
 * The drawing on the screen, with everything that a pointer or a key does to it. It keeps its own elements inside
 * the one it is given, and knows no framework; the panels around it talk to `editor` and `commands`.
 */
import type { Point } from '../canvas/geometry';
import { holdGestures, type Drag } from '../canvas/gestures';
import { mark, paint } from '../canvas/marks';
import { toSheet, type Size } from '../canvas/view';
import { measuring } from '../draw/text';
import type { Diagram } from '../model';
import { holdClipboard } from './clipboard';
import { createCommands, type Commands, type Stamp } from './commands';
import { containerAt } from './containers';
import type { DragTools } from './drags';
import { holdFiles } from './dropping';
import { createEditor, type Editor } from './editor';
import { gridMarks } from './gridMarks';
import { pressKey } from './keys';
import { createMinimap, type Minimap } from './minimap';
import { overlayOf, type Guides } from './overlay';
import { isBeside } from './panelKeys';
import { meant, thingAt } from './picking';
import { picturesOf } from './pictures';
import { placing } from './placing';
import { aimAt } from './ports';
import { beginPress } from './pressing';
import { createSight } from './sight';
import { createTyping } from './typing';

type StageClasses = {
  paper: string | undefined;
  over: string | undefined;
  field: string | undefined;
};
export type StageOptions = {
  diagram: Diagram;
  fixed: boolean;
  classes: StageClasses;
  /** What a new text says, and the name of the field a text is typed in. */
  words: () => { newText: string; typing: string };
  onChange: (diagram: Diagram) => void;
  /** Something that the panels show is another now. */
  onState: () => void;
  save: () => (() => void) | undefined;
  /** Files were let go or pasted, and none of them is a picture that can be shown. */
  noPicture: () => void;
  /** Ctrl+F: the field to look for a text in. */
  search: () => void;
  /** The whole editor, with the panels. The keys with Ctrl work in all of it. */
  whole: HTMLElement | null;
};
export type Stage = {
  readonly editor: Editor;
  readonly commands: Commands;
  /** Shows what is dragged in from outside where it would land; `undefined` when it left again. */
  place: (what: Stamp, at: { clientX: number; clientY: number }, drops: boolean) => void;
  /** Puts the pictures among the files on the page. */
  addPictures: (files: readonly Blob[]) => void;
  /** Draws the small picture of the page there; nowhere with `undefined`. */
  mapOn: (place: HTMLElement | undefined) => void;
  /** Draws from now on: the place for the drawing has the size that it keeps. */
  appear: () => void;
  destroy: () => void;
};

const SVG = 'http://www.w3.org/2000/svg';
const isField = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest('textarea') !== null;

let count = 0;

export function createStage(host: HTMLElement, options: StageOptions): Stage {
  const page = host.ownerDocument;
  const { classes } = options;
  count += 1;
  const gridId = `soroe-diagram-grid-${String(count)}`;
  const [paper, over] = [classes.paper, classes.over].map((name) => {
    const svg = page.createElementNS(SVG, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    if (name !== undefined) svg.setAttribute('class', name);
    host.append(svg);
    return svg;
  });
  let guides: Guides = {};
  let touch = false;
  let isDragging = false;
  let hasAppeared = false;
  let frame = 0;
  let pressed: string | undefined;
  let map: Minimap | undefined;

  const sight = createSight();
  const draw = (): void => {
    frame = 0;
    if (paper === undefined || over === undefined || !hasAppeared) return;
    const { view, typing, fixed, tool } = editor.state();
    const scene = editor.scene();
    const shown = editor.page();
    const { scale } = view;
    const seen = sight(scene, view, screen());
    const transform = `scale(${String(scale)}) translate(${String(-view.x)} ${String(-view.y)})`;
    paint(
      paper,
      mark(
        'svg',
        { style: shown.background === undefined ? undefined : `background: ${shown.background}` },
        [
          ...(shown.grid ? gridMarks(view, shown.gridSize, gridId) : []),
          mark('g', { transform }, seen.marks, 'things'),
        ],
      ),
    );
    paint(
      over,
      mark('svg', {}, [
        overlayOf({
          scene,
          view,
          seen: seen.has,
          // What was undone a moment ago has no frame any more
          selection: editor.selection().filter((id) => scene.family.byId.has(id)),
          guides,
          handles: !fixed && !isDragging && typing === undefined && tool !== 'hand',
          touch,
        }),
      ]),
    );
    field.draw();
    map?.draw();
    Object.assign(host.dataset, { tool });
    options.onState();
  };
  let typed: string | undefined;
  const onDraw = (): void => {
    const { typing } = editor.state();
    if (typing !== typed) {
      // At once: the letter that began it is already on its way to the field
      typed = typing;
      page.defaultView?.cancelAnimationFrame(frame);
      draw();
      return;
    }
    frame ||= page.defaultView?.requestAnimationFrame(draw) ?? 0;
  };
  const editor = createEditor(options.diagram, {
    measure: measuring(page),
    onChange: options.onChange,
    onDraw,
  });
  editor.set({ fixed: options.fixed });
  const screen = (): Size => ({ width: host.clientWidth, height: host.clientHeight });
  const commands = createCommands(editor, { screen, newText: () => options.words().newText });
  const field = createTyping(host, editor, {
    className: classes.field,
    label: () => options.words().typing,
    done: () => {
      host.focus({ preventScroll: true });
    },
    next: (id, by) => {
      commands.typeNext(id, by);
    },
  });
  const tools: DragTools = {
    editor,
    guide(next) {
      guides = next;
      onDraw();
    },
  };

  /** The handles are away while something is dragged, and back when it ends in any way. */
  const during = (drag: Drag): Drag => {
    isDragging = true;
    const finish = (): void => {
      isDragging = false;
      onDraw();
    };
    return {
      move: drag.move,
      end(at, hasMoved) {
        drag.end(at, hasMoved);
        finish();
      },
      cancel() {
        drag.cancel();
        finish();
      },
    };
  };
  const gestures = holdGestures(host, {
    view: () => editor.state().view,
    setView(view) {
      editor.set({ view });
    },
    press(at) {
      if (isField(at.target)) return undefined;
      ({ touch } = at);
      Object.assign(host.dataset, { pointer: '' });
      host.focus({ preventScroll: true });
      pressed = thingAt(at.target);
      const answer = beginPress(tools, commands, at);
      return answer === undefined || 'pan' in answer ? answer : during(answer);
    },
    hover(at) {
      ({ touch } = at);
      const { tool, view, fixed } = editor.state();
      if (tool !== 'line' || fixed) return;
      const { over: target } = aimAt(editor.scene(), toSheet(view, at.at), { near: 0, grid: 0 });
      if (target !== guides.target) tools.guide({ target });
    },
  });

  const pointOf = (at: { clientX: number; clientY: number }): Point => {
    const box = host.getBoundingClientRect();
    return toSheet(editor.state().view, { x: at.clientX - box.left, y: at.clientY - box.top });
  };
  const stop = new AbortController();
  const { signal } = stop;
  host.addEventListener(
    'dblclick',
    (event) => {
      if (isField(event.target) || editor.state().fixed) return;
      const id =
        pressed === undefined ? undefined : meant(editor.scene(), pressed, editor.selection());
      if (id !== undefined) commands.type(id);
      else if (pressed === undefined) {
        commands.add('text', pointOf(event));
        const [added] = editor.selection();
        if (added !== undefined) commands.type(added);
      }
    },
    { signal },
  );
  const { whole, search } = options;
  (whole ?? host).addEventListener(
    'keydown',
    (event) => {
      if (isField(event.target)) return;
      const isHere = event.target instanceof Node && host.contains(event.target);
      const isShortcut = event.ctrlKey || event.metaKey;
      if (!isHere && !(isShortcut && isBeside(host, whole, event.target))) return;
      delete host.dataset['pointer'];
      const save = options.save();
      if (pressKey({ editor, commands, cancel: gestures.cancel, save, search }, event))
        event.preventDefault();
    },
    { signal },
  );
  const addPictures = async (files: readonly Blob[], point?: Point): Promise<void> => {
    const things = await picturesOf(files, page);
    if (signal.aborted || editor.state().fixed) return;
    if (things.length === 0) options.noPicture();
    else commands.stamp(things, point);
  };
  const onPictures = (files: readonly Blob[], point?: Point): void => {
    void addPictures(files, point);
  };
  holdClipboard(host, { editor, commands, onPictures, whole, signal });
  holdFiles(host, {
    over(at) {
      const isFree = at !== undefined && !editor.state().fixed;
      tools.guide({ home: isFree ? containerAt(editor.scene(), pointOf(at)) : undefined });
      return isFree;
    },
    drop(files, at) {
      host.focus({ preventScroll: true });
      onPictures(files, pointOf(at));
    },
    signal,
  });
  const resize = new ResizeObserver(onDraw);
  resize.observe(host);

  return {
    editor,
    commands,
    place: placing(host, tools, commands, pointOf),
    addPictures: onPictures,
    mapOn(place) {
      map?.destroy();
      map = place === undefined ? undefined : createMinimap(place, editor, screen);
      onDraw();
    },
    appear() {
      hasAppeared = true;
      onDraw();
    },
    destroy() {
      stop.abort();
      map?.destroy();
      gestures.destroy();
      resize.disconnect();
      field.destroy();
      page.defaultView?.cancelAnimationFrame(frame);
      paper?.remove();
      over?.remove();
    },
  };
}
