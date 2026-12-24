/** Formulas for the diagram editor: how a circle's area is found. */
import { readDrawio, type Diagram } from '@soroe/diagram/preact';

const step = (id: string, text: string, y: number, height: number, style = ''): string =>
  `<mxCell id="${id}" value="${text}" style="rounded=1;whiteSpace=wrap;html=1;fontSize=16;${style}" vertex="1" parent="1"><mxGeometry x="60" y="${String(y)}" width="300" height="${String(height)}" as="geometry"/></mxCell>`;
const then = (id: string, from: string, to: string): string =>
  `<mxCell id="${id}" style="endArrow=block;html=1;" edge="1" parent="1" source="${from}" target="${to}"><mxGeometry relative="1" as="geometry"/></mxCell>`;

export const circle: Diagram = await readDrawio(
  `<mxfile><diagram id="m" name="Circle"><mxGraphModel grid="1" math="1"><root><mxCell id="0"/><mxCell id="1" parent="0"/>
  ${[
    step('a', String.raw`Cut the circle into rings of the width \(dr\)`, 40, 70),
    step('b', String.raw`One ring has the area \(2\pi r\,dr\)`, 160, 60),
    step(
      'c',
      String.raw`All of them: $$\int_0^R 2\pi r\,dr = \pi R^2$$`,
      270,
      110,
      'fillColor=#d5e8d4;',
    ),
    then('ab', 'a', 'b'),
    then('bc', 'b', 'c'),
  ].join('')}</root></mxGraphModel></diagram></mxfile>`,
);
