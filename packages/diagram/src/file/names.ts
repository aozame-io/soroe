/** The names of forms in `.drawio` files, and the style that a new thing of each form gets there. */
import { NAME, parseStyle, type StyleMap } from './style';

const WRAPS = 'whiteSpace=wrap;html=1;';
const named = (shape: string, rest = ''): string => `shape=${shape};${WRAPS}${rest}`;

/** Our name → the style of a new one, as draw.io reads it. */
const STYLES: Readonly<Record<string, string>> = {
  rectangle: `rounded=0;${WRAPS}`,
  ellipse: `ellipse;${WRAPS}`,
  rhombus: `rhombus;${WRAPS}`,
  triangle: `triangle;${WRAPS}`,
  doubleEllipse: named('doubleEllipse', 'perimeter=ellipsePerimeter;'),
  hexagon: named('hexagon', 'perimeter=hexagonPerimeter2;fixedSize=1;size=20;'),
  parallelogram: named('parallelogram', 'perimeter=parallelogramPerimeter;fixedSize=1;size=20;'),
  trapezoid: named('trapezoid', 'perimeter=trapezoidPerimeter;fixedSize=1;size=20;'),
  step: named('step', 'perimeter=stepPerimeter;fixedSize=1;size=20;'),
  cylinder: named('cylinder3', 'boundedLbl=1;backgroundOutline=1;size=15;'),
  cloud: named('cloud', 'perimeter=ellipsePerimeter;'),
  document: named('document', 'boundedLbl=1;'),
  process: named('process', 'backgroundOutline=1;size=0.1;'),
  internalStorage: named('internalStorage', 'backgroundOutline=1;'),
  dataStorage: named('dataStorage', 'fixedSize=1;size=20;'),
  manualInput: named('manualInput', 'size=20;'),
  offPageConnector: named('offPageConnector', 'size=0.25;'),
  delay: named('delay'),
  tape: named('tape', 'size=0.2;'),
  note: named('note', 'backgroundOutline=1;darkOpacity=0.05;size=20;'),
  card: named('card', 'size=20;'),
  cube: named(
    'cube',
    'boundedLbl=1;backgroundOutline=1;darkOpacity=0.05;darkOpacity2=0.1;size=20;',
  ),
  callout: named('callout', 'perimeter=calloutPerimeter;size=20;position=0.5;base=20;'),
  person: 'shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;outlineConnect=0;',
  text: `text;strokeColor=none;fillColor=none;align=center;verticalAlign=middle;${WRAPS}`,
  line: 'line;strokeWidth=2;html=1;',
  image: 'shape=image;html=1;verticalLabelPosition=bottom;verticalAlign=top;imageAspect=0;',
  group: 'group;',
  swimlane: `swimlane;${WRAPS}`,
};
export const LINE_STYLE =
  'edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;';

export const styleOfNew = (shape: string): string =>
  Object.hasOwn(STYLES, shape) ? (STYLES[shape] ?? '') : named(shape);

/** Other names in the files for a form of ours. */
const SAME: Readonly<Record<string, string>> = {
  cylinder2: 'cylinder',
  cylinder3: 'cylinder',
  datastore: 'cylinder',
  note2: 'note',
  process2: 'process',
  umlActor: 'person',
  actor: 'person',
  label: 'rectangle',
  icon: 'image',
  rect2: 'rectangle',
  ext: 'rectangle',
};

export function shapeOf(style: StyleMap): string {
  const name = style.get('shape') ?? style.get(NAME) ?? 'rectangle';
  return Object.hasOwn(SAME, name) ? (SAME[name] ?? name) : name;
}

/** What the name of a style before the keys stands for. */
const DEFAULTS: Readonly<Record<string, StyleMap>> = Object.fromEntries(
  Object.entries({
    text: 'fillColor=none;strokeColor=none;align=left;verticalAlign=top;',
    edgeLabel: 'fillColor=none;strokeColor=none;fontSize=11;labelBackgroundColor=default;',
    group: 'fillColor=none;strokeColor=none;verticalAlign=top;',
    swimlane: 'verticalAlign=top;fontStyle=1;startSize=23;',
    line: 'strokeWidth=4;verticalAlign=top;verticalLabelPosition=bottom;labelBackgroundColor=default;',
    image: 'fillColor=none;strokeColor=none;verticalAlign=top;verticalLabelPosition=bottom;',
    icon: 'fillColor=none;strokeColor=none;verticalAlign=top;verticalLabelPosition=bottom;',
    label: 'align=left;fontStyle=1;rounded=1;',
  }).map(([name, style]) => [name, parseStyle(style)]),
);

/** Looks a key up: in the style, then in what the name before it stands for. */
export function lookup(style: StyleMap): (key: string) => string | undefined {
  const name = style.get(NAME) ?? (style.get('shape') === 'image' ? 'image' : '');
  const standard = Object.hasOwn(DEFAULTS, name) ? DEFAULTS[name] : undefined;
  return (key) => style.get(key) ?? standard?.get(key);
}

/** The numbers of a form that its drawing goes by, under the same names as in the files. */
export const PARAMS = [
  'size',
  'arcSize',
  'position',
  'position2',
  'base',
  'dx',
  'dy',
  'startSize',
] as const;
/** `1` when `size` is a length, and else it is a part of the width or height. */
export const FIXED = 'fixedSize';
/** Which way the form points, as quarter turns from the one it is drawn in. */
export const TURNS: readonly string[] = ['east', 'south', 'west', 'north'];
