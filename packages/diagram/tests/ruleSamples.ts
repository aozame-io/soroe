/** What the tests of style rules share. */
import { BOX, cells, fileOf } from './samples';

const quoted = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
export const carried = (id: string, attrs: string, style = 'html=1;', place = BOX): string =>
  `<object id="${id}" ${attrs}><mxCell style="${style}" vertex="1" parent="1"><mxGeometry ${place} as="geometry"/></mxCell></object>`;
const FAR = 'x="300" y="0" width="120" height="60"';
const LINE = `<object id="l" label="" state="late"><mxCell style="html=1;" edge="1" parent="1" source="a" target="b"><mxGeometry relative="1" as="geometry"/></mxCell></object>`;
export const withRules = (rules: unknown, inside: string): string =>
  fileOf(
    cells(inside).replace(
      '<mxCell id="0"/>',
      `<UserObject label="" styleRules="${quoted(typeof rules === 'string' ? rules : JSON.stringify(rules))}" id="0"><mxCell/></UserObject>`,
    ),
  );
export const RED = { fillColor: '#f8cecc' };
export const LATE = { property: 'state', op: '=', value: 'late', style: RED } as const;
export const LOAD = {
  property: 'load',
  op: 'scale',
  min: 0,
  max: 100,
  colors: ['#000000', '#ffffff'],
  target: 'fillColor',
} as const;
export const THREE =
  carried('a', 'label="One" state="late" load="50"') +
  carried('b', 'label="Two" state="done" load="10" tags="x y"', 'html=1;', FAR) +
  LINE;
