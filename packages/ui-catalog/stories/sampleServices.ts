/** Services with how they are doing, for the diagram editor: the rules of the page color them by it. */
import { readDrawio, type Diagram, type Page, type Rule } from '@soroe/diagram/preact';

const service = (id: string, x: number, y: number, state: string, load: number): string =>
  `<object id="${id}" label="${id}&lt;br&gt;%load% %" placeholders="1" state="${state}" load="${String(load)}"><mxCell style="rounded=1;whiteSpace=wrap;html=1;" vertex="1" parent="1"><mxGeometry x="${String(x)}" y="${String(y)}" width="120" height="60" as="geometry"/></mxCell></object>`;
const calls = (from: string, to: string): string =>
  `<mxCell id="${from}-${to}" style="edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;" edge="1" parent="1" source="${from}" target="${to}"><mxGeometry relative="1" as="geometry"/></mxCell>`;

const rules: readonly Rule[] = [
  {
    property: 'state',
    op: '=',
    value: 'down',
    style: { fillColor: '#c0303d', fontColor: '#ffffff', strokeColor: '#7d1620', fontStyle: '1' },
  },
  {
    property: 'load',
    op: 'scale',
    min: 0,
    max: 100,
    colors: ['#d8f0dc', '#fbf3c0', '#f2a489'],
    target: 'fillColor',
  },
];
const drawn = await readDrawio(
  `<mxfile><diagram id="s" name="Services"><mxGraphModel grid="1"><root><mxCell id="0"/><mxCell id="1" parent="0"/>${[
    service('Website', 240, 40, 'up', 35),
    service('Orders', 40, 160, 'up', 92),
    service('Search', 240, 160, 'down', 0),
    service('Accounts', 440, 160, 'up', 12),
    service('Payments', 40, 280, 'up', 58),
    service('Mail', 440, 280, 'up', 74),
    calls('Website', 'Orders'),
    calls('Website', 'Search'),
    calls('Website', 'Accounts'),
    calls('Orders', 'Payments'),
    calls('Accounts', 'Mail'),
  ].join('')}</root></mxGraphModel></diagram></mxfile>`,
);
const colored = (page: Page): Page => ({ ...page, rules });
export const running: Diagram = {
  ...drawn,
  pages: drawn.pages.map(colored),
};
