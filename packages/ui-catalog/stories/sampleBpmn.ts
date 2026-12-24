/** A process in BPMN, for the diagram editor: an order from the message to the parcel. */
import { readDrawio, type Diagram } from '@soroe/diagram/preact';

type Place = readonly [x: number, y: number, width: number, height: number];
const cell = (id: string, text: string, style: string, [x, y, width, height]: Place): string =>
  `<mxCell id="${id}" value="${text}" style="${style}whiteSpace=wrap;html=1;" vertex="1" parent="1"><mxGeometry x="${x}" y="${y}" width="${width}" height="${height}" as="geometry"/></mxCell>`;
const flow = (id: string, from: string, to: string, text = ''): string =>
  `<mxCell id="${id}" value="${text}" style="edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;endArrow=blockThin;endFill=1;" edge="1" parent="1" source="${from}" target="${to}"><mxGeometry relative="1" as="geometry"/></mxCell>`;

const UNDER = 'verticalLabelPosition=bottom;verticalAlign=top;';
const EVENT = `shape=mxgraph.bpmn.event;perimeter=ellipsePerimeter;${UNDER}`;
const TASK = 'shape=mxgraph.bpmn.task2;rectStyle=rounded;size=10;';
const GATEWAY = `shape=mxgraph.bpmn.gateway2;perimeter=rhombusPerimeter;outline=none;symbol=none;${UNDER}`;

export const process: Diagram = await readDrawio(
  `<mxfile><diagram id="b" name="Order"><mxGraphModel grid="1"><root><mxCell id="0"/><mxCell id="1" parent="0"/>
  ${[
    cell('start', 'Order came', `${EVENT}outline=standard;symbol=message;`, [40, 175, 50, 50]),
    cell('look', 'Look in the store', `${TASK}taskMarker=user;`, [150, 160, 120, 80]),
    cell('there', 'All there?', `${GATEWAY}gwType=exclusive;`, [330, 175, 50, 50]),
    cell('pay', 'Take the money', `${TASK}taskMarker=service;`, [450, 160, 120, 80]),
    cell('pack', 'Pack it', `${TASK}taskMarker=manual;isLoopMultiSeq=1;`, [630, 160, 120, 80]),
    cell('done', 'Sent', `${EVENT}outline=end;symbol=general;`, [810, 175, 50, 50]),
    cell('buy', 'Order more', `${TASK}bpmnShapeType=call;isLoopSub=1;`, [295, 20, 120, 80]),
    cell('late', '', `${EVENT}outline=boundInt;symbol=timer;`, [398, 43, 34, 34]),
    cell('sorry', 'Tell the buyer', `${TASK}taskMarker=send;`, [630, 20, 120, 80]),
    cell('off', 'Called off', `${EVENT}outline=end;symbol=terminate;`, [810, 35, 50, 50]),
    flow('f1', 'start', 'look'),
    flow('f2', 'look', 'there'),
    flow('f3', 'there', 'pay', 'Yes'),
    flow('f4', 'pay', 'pack'),
    flow('f5', 'pack', 'done'),
    flow('f6', 'there', 'buy', 'No'),
    flow('f7', 'late', 'sorry'),
    flow('f8', 'sorry', 'off'),
  ].join('')}</root></mxGraphModel></diagram></mxfile>`,
);
