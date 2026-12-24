/**
 * The styles of the rulers. They stand in a shadow root over the story, so that neither changes how
 * the other looks; `--k` is a pixel on the screen: the zoom of the canvas scales the whole page.
 */
import { THICKNESS } from './rulerSize';

export const RULER_CSS = `
:host { position: fixed; inset: 0; z-index: 2147483647; pointer-events: none; color-scheme: light;
  font: calc(12 * var(--k)) / 1.3 ui-monospace, Menlo, Consolas, monospace; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
button { all: unset; box-sizing: border-box; pointer-events: auto; cursor: pointer; }
button:focus-visible, .guide:focus-visible { outline: calc(2 * var(--k)) solid #ffd43b; outline-offset: calc(-2 * var(--k)); }
/* Over a story of any color: a dark line and a light one */
.guide:focus-visible { outline-color: #1d2330; box-shadow: 0 0 0 calc(2 * var(--k)) #ffd43b; }
.ruler, .corner { position: absolute; top: 0; left: 0; overflow: hidden; color: #fff; background: #1d2330; }
.top { width: 100%; height: calc(${String(THICKNESS)} * var(--k)); }
.left { width: calc(${String(THICKNESS)} * var(--k)); height: 100%; }
.corner { display: grid; place-items: center; width: calc(24 * var(--k)); height: calc(24 * var(--k)); }
.ruler svg { display: block; width: 100%; height: 100%; }
.ruler path { stroke: #aeb3bb; stroke-width: var(--k); }
.ruler text { fill: #fff; font-size: calc(12 * var(--k)); }
.shade { position: absolute; background: rgb(111 168 220 / 45%); }
.at { position: absolute; background: #ff8f87; }
.top .shade, .top .at { top: 0; bottom: 0; }
.left .shade, .left .at { left: 0; right: 0; }
.top .at { width: var(--k); }
.left .at { height: var(--k); }
.line { position: absolute; background: #c92a1f; box-shadow: 0 0 0 calc(0.5 * var(--k)) rgb(255 255 255 / 80%); }
.line.dashed { background: none; box-shadow: none; border: 0 dashed #c92a1f; }
.line.dashed.across { border-top-width: var(--k); }
.line.dashed.down { border-left-width: var(--k); }
.area { position: absolute; background: rgb(201 42 31 / 12%); border: var(--k) solid #c92a1f;
  box-shadow: 0 0 0 calc(0.5 * var(--k)) rgb(255 255 255 / 80%); }
.label { position: absolute; padding: 0 calc(4 * var(--k)); color: #fff; white-space: pre; background: #c92a1f;
  border-radius: calc(3 * var(--k)); }
.guide { position: absolute; pointer-events: auto; touch-action: none; }
.guide::before { position: absolute; content: ""; background: #0a6ebd; box-shadow: 0 0 0 calc(0.5 * var(--k)) rgb(255 255 255 / 80%); }
/* A guide starts below the ruler, so that it takes no room from the ruler's own target */
.guide.x { top: calc(${String(THICKNESS)} * var(--k)); bottom: 0; width: calc(11 * var(--k)); margin-left: calc(-5 * var(--k)); cursor: ew-resize; }
.guide.y { left: calc(${String(THICKNESS)} * var(--k)); right: 0; height: calc(11 * var(--k)); margin-top: calc(-5 * var(--k)); cursor: ns-resize; }
.guide.x::before { top: calc(-${String(THICKNESS)} * var(--k)); bottom: 0; left: calc(5 * var(--k)); width: var(--k); }
.guide.y::before { left: calc(-${String(THICKNESS)} * var(--k)); right: 0; top: calc(5 * var(--k)); height: var(--k); }
.guide .label { background: #0a6ebd; }
.guide.x .label { top: 0; left: calc(8 * var(--k)); }
.guide.y .label { top: calc(8 * var(--k)); left: 0; }
.hint { position: absolute; bottom: calc(12 * var(--k)); left: 50%; display: flex; gap: calc(8 * var(--k)); align-items: center;
  width: max-content; max-width: calc(100% - 48 * var(--k)); padding: calc(4 * var(--k)) calc(4 * var(--k)) calc(4 * var(--k)) calc(12 * var(--k));
  font-family: ui-sans-serif, system-ui, sans-serif; color: #fff; background: #1d2330; border-radius: calc(6 * var(--k)); transform: translateX(-50%); }
.hint button { display: grid; flex: none; place-items: center; width: calc(24 * var(--k)); height: calc(24 * var(--k)); }
`;
