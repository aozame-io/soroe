/**
 * Drawing for any framework or none: `@soroe/ui/draw`. `drawOnArea` is for an element of an app and a
 * drawing to keep, `drawOnPage` for the whole page while someone shows it. It knows nothing of the
 * components of Soroe UI.
 */
export { drawOnArea, type AreaBoard, type AreaTold } from './area';
export type { Board, Told } from './board';
export { drawOnPage } from './page';
export { historyKey, type Act, type Can, type Pen, type Tool } from './pen';
export type { Point, Shape, Stroke, Text } from './shapes';
export { drawingSvg } from './svg';
