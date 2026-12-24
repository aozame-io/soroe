/** Files for the tests, put together from cells as draw.io writes them. */
import { deflateRawSync } from 'node:zlib';

export const cells = (inside: string): string =>
  `<mxGraphModel dx="800" dy="600" grid="1" gridSize="10" math="1" extra="kept"><root><mxCell id="0"/><mxCell id="1" parent="0"/>${inside}</root></mxGraphModel>`;
export const fileOf = (...pages: readonly string[]): string =>
  `<mxfile host="app" etag="abc">${pages.map((page, i) => `<diagram id="p${String(i)}" name="Page ${String(i + 1)}">${page}</diagram>`).join('')}</mxfile>`;
/** The short form of a page: percent-encoded, deflated, in base64. */
export const packed = (page: string): string =>
  deflateRawSync(encodeURIComponent(page)).toString('base64');

export const vertex = (
  id: string,
  value: string,
  style: string,
  place: string,
  more = '',
): string =>
  `<mxCell id="${id}" value="${value}" style="${style}" vertex="1" parent="1"${more}><mxGeometry ${place} as="geometry"/></mxCell>`;
export const BOX = 'x="0" y="0" width="120" height="60"';
/** Two shapes and a line between them. */
export const PAIR = [
  vertex('a', 'One', 'rounded=1;whiteSpace=wrap;html=1;', 'x="40" y="40" width="120" height="60"'),
  vertex(
    'b',
    'Two',
    'ellipse;whiteSpace=wrap;html=1;fillColor=#d6e8fb;',
    'x="300" y="40" width="100" height="60"',
  ),
  `<mxCell id="l" value="goes" style="edgeStyle=orthogonalEdgeStyle;html=1;" edge="1" parent="1" source="a" target="b"><mxGeometry relative="1" as="geometry"/></mxCell>`,
].join('');
