/** The network of a small office, for the diagram editor. */
import { readDrawio, type Diagram } from '@soroe/diagram/preact';

const BELOW = 'verticalLabelPosition=bottom;verticalAlign=top;';
const LOOK = `html=1;${BELOW}outlineConnect=0;fillColor=#e8eef8;strokeColor=#3b5b8c;strokeWidth=2;`;
type Place = readonly [x: number, y: number, width: number, height: number];
const device = (id: string, text: string, name: string, [x, y, width, height]: Place): string =>
  `<mxCell id="${id}" value="${text}" style="shape=mxgraph.networks.${name};${LOOK}" vertex="1" parent="1"><mxGeometry x="${x}" y="${y}" width="${width}" height="${height}" as="geometry"/></mxCell>`;
/** Where a cable is plugged in: a part of the width and of the height. */
type Plug = readonly [x: number, y: number];
const LEFT: Plug = [0, 0.5];
const RIGHT: Plug = [1, 0.5];
const TOP: Plug = [0.5, 0];
const BOTTOM: Plug = [0.5, 1];
const cable = (from: string, to: string, [a, b]: Plug = RIGHT, [c, d]: Plug = LEFT): string =>
  `<mxCell id="${from}-${to}" value="" style="edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;endArrow=none;strokeColor=#3b5b8c;strokeWidth=2;exitX=${a};exitY=${b};entryX=${c};entryY=${d};" edge="1" parent="1" source="${from}" target="${to}"><mxGeometry relative="1" as="geometry"/></mxCell>`;

export const office: Diagram = await readDrawio(
  `<mxfile><diagram id="n" name="Office"><mxGraphModel grid="1"><root><mxCell id="0"/><mxCell id="1" parent="0"/>
  ${[
    device('net', 'Internet', 'cloud', [40, 110, 110, 70]).replace(BELOW, ''),
    device('wall', 'Firewall', 'firewall', [220, 105, 80, 80]),
    device('router', 'Router', 'router', [370, 115, 100, 60]),
    device('switch', '', 'switch', [540, 129, 100, 32]),
    device('web', 'Shop', 'web_server', [760, 10, 80, 80]),
    device('data', 'Orders', 'server_storage', [760, 130, 80, 80]),
    device('wifi', 'Wi-Fi', 'wireless_hub', [750, 270, 90, 68]),
    device('laptop', 'Laptops', 'laptop', [920, 265, 100, 66]),
    device('pc', 'Front desk', 'pc', [540, 270, 100, 80]),
    device('printer', 'Printer', 'printer', [380, 270, 90, 80]),
    cable('net', 'wall'),
    cable('wall', 'router'),
    cable('router', 'switch'),
    cable('switch', 'web'),
    cable('switch', 'data'),
    cable('switch', 'wifi', RIGHT, [0, 0.8]),
    cable('switch', 'pc', BOTTOM, TOP),
    cable('switch', 'printer', BOTTOM, TOP),
    cable('wifi', 'laptop', [1, 0.8], [0, 0.9]),
  ].join('')}</root></mxGraphModel></diagram></mxfile>`,
);
