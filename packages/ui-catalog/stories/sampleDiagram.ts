import { diagramFromText, newDiagram, readDrawio, type Diagram } from '@soroe/diagram/preact';

const box = (id: string, text: string, style: string, place: string): string =>
  `<mxCell id="${id}" value="${text}" style="${style}html=1;whiteSpace=wrap;" vertex="1" parent="1"><mxGeometry ${place} as="geometry"/></mxCell>`;
const line = (id: string, from: string, to: string, text = '', style = ''): string =>
  `<mxCell id="${id}" value="${text}" style="edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;${style}" edge="1" parent="1" source="${from}" target="${to}"><mxGeometry relative="1" as="geometry"/></mxCell>`;

const page = (name: string, cells: readonly string[]): string =>
  `<diagram id="${name}" name="${name}"><mxGraphModel grid="1" gridSize="10"><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells.join('')}</root></mxGraphModel></diagram>`;

const SIGN_IN = page('Sign in', [
  box(
    'start',
    'Open the app',
    'ellipse;fillColor=#d6e8fb;strokeColor=#1f5fbf;',
    'x="60" y="20" width="140" height="60"',
  ),
  box('form', 'Email and password', 'rounded=1;', 'x="60" y="130" width="140" height="60"'),
  box(
    'right',
    'Correct?',
    'rhombus;fillColor=#fbf3c0;strokeColor=#8a6d00;',
    'x="75" y="240" width="110" height="90"',
  ),
  box('code', 'Code from the phone', 'rounded=1;', 'x="280" y="255" width="140" height="60"'),
  box(
    'users',
    'Users',
    'shape=cylinder3;boundedLbl=1;size=12;fillColor=#e6defa;strokeColor=#6b3fc4;',
    'x="310" y="120" width="80" height="80"',
  ),
  box(
    'home',
    'Home',
    'ellipse;fillColor=#d8f0dc;strokeColor=#1e7a3c;',
    'x="280" y="380" width="140" height="60"',
  ),
  line('a', 'start', 'form'),
  line('b', 'form', 'right'),
  line('c', 'form', 'users', 'look up', 'dashed=1;'),
  line('d', 'right', 'code', 'yes'),
  line('e', 'code', 'home'),
  line('f', 'right', 'form', 'no', 'exitX=0;exitY=0.5;entryX=0;entryY=0.5;'),
]);
const TABLES = page('Tables', [
  box('user', 'user', 'rounded=0;', 'x="40" y="40" width="120" height="60"'),
  box('order', 'order', 'rounded=0;', 'x="280" y="40" width="120" height="60"'),
  line(
    'has',
    'user',
    'order',
    '',
    'startArrow=ERmandOne;endArrow=ERzeroToMany;endFill=0;startFill=0;endSize=10;startSize=10;',
  ),
]);

/** A flow of a sign-in, and a second page with two tables. */
export const signIn: Diagram = await readDrawio(`<mxfile>${SIGN_IN}${TABLES}</mxfile>`);
export const empty: Diagram = newDiagram();

const inLane = (cell: string, lane: string): string =>
  cell.replace('parent="1"', `parent="${lane}"`);
const lane = (id: string, text: string, fill: string, place: string): string =>
  box(id, text, `swimlane;horizontal=0;startSize=30;rounded=1;fillColor=${fill};`, place);
const ORDER = page('Order', [
  lane('shop', 'Customer', '#d6e8fb', 'x="40" y="40" width="600" height="110"'),
  inLane(box('cart', 'Cart', 'rounded=1;', 'x="60" y="30" width="110" height="50"'), 'shop'),
  inLane(box('pay', 'Pay', 'rounded=1;', 'x="230" y="30" width="110" height="50"'), 'shop'),
  inLane(box('got', 'Received', 'ellipse;', 'x="460" y="30" width="110" height="50"'), 'shop'),
  lane('store', 'Warehouse', '#d8f0dc', 'x="40" y="170" width="600" height="110"'),
  inLane(box('pack', 'Pack', 'rounded=1;', 'x="230" y="30" width="110" height="50"'), 'store'),
  inLane(box('send', 'Send', 'rounded=1;', 'x="460" y="30" width="110" height="50"'), 'store'),
  inLane(line('m', 'cart', 'pay'), 'shop'),
  inLane(line('n', 'pack', 'send'), 'store'),
  line('o', 'pay', 'pack', 'paid'),
  line('p', 'send', 'got'),
]);
const life = (id: string, text: string, x: number): string =>
  box(id, text, 'shape=umlLifeline;size=40;', `x="${String(x)}" y="20" width="120" height="300"`);
/** A message at a height, given as a part of the lifelines. */
const message = (id: string, ends: [string, string], text: string, at: number, back = ''): string =>
  line(id, ...ends, text, `exitX=0.5;exitY=${String(at)};entryX=0.5;entryY=${String(at)};${back}`);
const BACK = 'dashed=1;endArrow=open;';
const SEQUENCE = page('Sign-in', [
  life('page', 'Page', 20),
  life('api', 'API', 240),
  life('store', 'Users', 460),
  message('ask', ['page', 'api'], 'sign in', 0.3),
  message('find', ['api', 'store'], 'find user', 0.45),
  message('user', ['store', 'api'], 'user', 0.6, BACK),
  message('done', ['api', 'page'], 'session', 0.75, BACK),
]);
/** What a page, a server and its data say to each other. */
export const sequence: Diagram = await readDrawio(`<mxfile>${SEQUENCE}</mxfile>`);

/** An order on its way through two lanes. */
export const order: Diagram = await readDrawio(`<mxfile>${ORDER}</mxfile>`);

const AROUND = page('Around shapes', [
  ...['Shop', 'Orders', 'Mail', 'Stock', 'Accounts', 'Reports'].map((name, i) =>
    box(
      name,
      name,
      'rounded=1;',
      `x="${String(40 + (i % 3) * 190)}" y="${String(60 + Math.floor(i / 3) * 150)}" width="110" height="60"`,
    ),
  ),
  line('a', 'Shop', 'Mail', '', 'soroeAround=1;'),
  line('b', 'Stock', 'Reports', '', 'soroeAround=1;strokeColor=#1f5fbf;'),
  line('c', 'Shop', 'Accounts', '', 'soroeAround=1;strokeColor=#1e7a3c;'),
]);
/** Lines whose ends have other shapes in between. */
export const around: Diagram = await readDrawio(`<mxfile>${AROUND}</mxfile>`);

export const fromText: Diagram = diagramFromText(`flowchart LR
  order[Order] --> paid{Paid?}
  subgraph shop [In the shop]
    stock[(Stock)] --> pack[Pack it]
  end
  paid -- yes --> stock
  paid -- no --> wait([Remind them])
  wait -.-> paid
  pack ==> sent((Sent))`);

const cellsOf = (row: string, texts: readonly string[], style: string): string[] =>
  texts.map((text, i) =>
    inLane(
      box(
        `${row}-${String(i)}`,
        text,
        `shape=partialRectangle;strokeColor=inherit;fillColor=none;${style}`,
        `x="${String(i * 130)}" width="130" height="40"`,
      ),
      row,
    ),
  );
const PRICES = page('Prices', [
  box(
    'prices',
    'Prices',
    'shape=table;startSize=36;container=1;collapsible=0;childLayout=tableLayout;tableRender=collapsed;fontStyle=1;fillColor=#d6e8fb;strokeColor=#1f5fbf;',
    'x="40" y="40" width="520" height="196"',
  ),
  ...[
    ['', 'Free', 'Team', 'Company'],
    ['People', '1', '20', 'No limit'],
    ['Drawings', '3', 'No limit', 'No limit'],
    ['Help', 'By mail', 'By mail', 'By phone'],
  ].map((texts, i) => {
    const id = `row${String(i)}`;
    const style =
      'shape=tableRow;horizontal=0;startSize=0;strokeColor=inherit;fillColor=none;collapsible=0;dropTarget=0;';
    const place = `y="${String(36 + i * 40)}" width="520" height="40"`;
    const cells = cellsOf(id, texts, i === 0 ? 'fontStyle=1;fillColor=#eef5fd;' : '');
    return inLane(box(id, '', style, place), 'prices') + cells.join('');
  }),
]);
/** What three plans have, in a table. */
export const prices: Diagram = await readDrawio(`<mxfile>${PRICES}</mxfile>`);

const known = (id: string, attrs: string, style: string, place: string): string =>
  `<object id="${id}" ${attrs}><mxCell style="rounded=1;whiteSpace=wrap;html=1;${style}" vertex="1" parent="1"><mxGeometry ${place} width="160" height="70" as="geometry"/></mxCell></object>`;
const SERVICES = page('Services', [
  known(
    'shop',
    'label="Shop&lt;br&gt;%owner%" owner="Mika" tier="1" placeholders="1" tooltip="%owner% looks after it" link="https://example.com/shop"',
    'fillColor=#d6e8fb;strokeColor=#1f5fbf;',
    'x="40" y="40"',
  ),
  known(
    'pay',
    'label="Payment&lt;br&gt;%owner%" owner="Ren" tier="1" placeholders="1" tooltip="Shows its own page" link="data:page/id,Payment"',
    'fillColor=#d8f0dc;strokeColor=#1e7a3c;',
    'x="300" y="40"',
  ),
  line('uses', 'shop', 'pay'),
]);
const PAYMENT = page('Payment', [
  known(
    'back',
    'label="Back to the services" link="data:page/id,Services"',
    'fillColor=#e6defa;strokeColor=#6b3fc4;',
    'x="40" y="40"',
  ),
]);
/** Services with their owners as data, one with a link to a site and one with a link to the second page. */
export const services: Diagram = await readDrawio(`<mxfile>${SERVICES}${PAYMENT}</mxfile>`);

const DRAWN = 'sketch=1;whiteSpace=wrap;html=1;';
const FLOWING = 'edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;flowAnimation=1;';
/** A plan drawn by hand, with what goes from one part to the next. */
export const drawn: Diagram = await readDrawio(
  `<mxfile><diagram id="d" name="Plan"><mxGraphModel grid="1"><root><mxCell id="0"/><mxCell id="1" parent="0"/>
  <mxCell id="shop" value="Shop" style="${DRAWN}rounded=1;fillColor=#9cc4f0;strokeColor=#1f5fbf;strokeWidth=2;" vertex="1" parent="1"><mxGeometry x="40" y="60" width="140" height="80" as="geometry"/></mxCell>
  <mxCell id="queue" value="Orders" style="shape=cylinder3;${DRAWN}size=12;fillStyle=cross-hatch;fillColor=#f5c98a;strokeColor=#a15c00;strokeWidth=2;" vertex="1" parent="1"><mxGeometry x="300" y="50" width="100" height="100" as="geometry"/></mxCell>
  <mxCell id="stock" value="Stock" style="ellipse;${DRAWN}fillStyle=dots;fillColor=#8fd0a8;strokeColor=#1c7a45;strokeWidth=2;" vertex="1" parent="1"><mxGeometry x="520" y="60" width="140" height="80" as="geometry"/></mxCell>
  <mxCell id="mail" value="Mail" style="${DRAWN}fillStyle=solid;fillColor=#e6defa;strokeColor=#6b3fc4;strokeWidth=2;" vertex="1" parent="1"><mxGeometry x="280" y="230" width="140" height="70" as="geometry"/></mxCell>
  <mxCell id="toQueue" value="" style="${FLOWING}flowAnimationType=dot;flowAnimationCount=2;strokeColor=#1f5fbf;" edge="1" parent="1" source="shop" target="queue"><mxGeometry relative="1" as="geometry"/></mxCell>
  <mxCell id="toStock" value="" style="${FLOWING}strokeColor=#a15c00;strokeWidth=2;" edge="1" parent="1" source="queue" target="stock"><mxGeometry relative="1" as="geometry"/></mxCell>
  <mxCell id="toMail" value="" style="${FLOWING}flowAnimationType=ring;strokeColor=#6b3fc4;" edge="1" parent="1" source="queue" target="mail"><mxGeometry relative="1" as="geometry"/></mxCell>
  </root></mxGraphModel></diagram></mxfile>`,
);
