/** The shapes of the list, by the kind of diagram they belong to, and how one is found by its name. */
import { BPMN_SHAPES } from './editor/bpmnShapes';
import { LANE_ON_SIDE } from './editor/newShapes';
import { LANE_TABLE, TITLED_TABLE, UML_CLASS } from './editor/templates';
import { TABLE } from './shapes/tables';
import type { DiagramWords } from './words';
import { en } from './wordsEn';

export type Kind = keyof DiagramWords['shapeKinds'];

/** In each kind the most used first. No shape stands in two of them. */
export const OFFERED: readonly (readonly [Kind, readonly string[]])[] = [
  [
    'general',
    [
      'rectangle',
      'roundedRectangle',
      'ellipse',
      'rhombus',
      'text',
      'line',
      TABLE,
      'triangle',
      'hexagon',
      'parallelogram',
      'trapezoid',
      'cylinder',
      'cloud',
      'person',
      'note',
      'callout',
      'cube',
      'doubleEllipse',
      'star',
      'cross',
      'corner',
      'tee',
      'curlyBracket',
      'message',
    ],
  ],
  ['containers', ['swimlane', LANE_ON_SIDE, TITLED_TABLE, LANE_TABLE]],
  [
    'flowchart',
    [
      'terminator',
      'process',
      'document',
      'multiDocument',
      'manualInput',
      'manualOperation',
      'display',
      'delay',
      'loopLimit',
      'offPageConnector',
      'internalStorage',
      'dataStorage',
      'card',
      'tape',
      'orEllipse',
      'sumEllipse',
      'collate',
      'sortShape',
    ],
  ],
  [
    'uml',
    [
      UML_CLASS,
      'umlLifeline',
      'module',
      'folder',
      'umlFrame',
      'umlBoundary',
      'umlControl',
      'umlEntity',
      'umlDestroy',
    ],
  ],
  ['bpmn', Object.keys(BPMN_SHAPES)],
  [
    'network',
    [
      'netPc',
      'netLaptop',
      'netTablet',
      'netMobile',
      'netPhone',
      'netMonitor',
      'netTerminal',
      'netServer',
      'netWebServer',
      'netMailServer',
      'netDatabaseServer',
      'netProxyServer',
      'netRack',
      'netMainframe',
      'netStorage',
      'netNas',
      'netRouter',
      'netSwitch',
      'netHub',
      'netModem',
      'netWireless',
      'netLoadBalancer',
      'netFirewall',
      'netPatchPanel',
      'netBus',
      'netTower',
      'netDish',
      'netSatellite',
      'netUser',
      'netUsers',
      'netOffice',
      'netPrinter',
      'netScanner',
      'netProjector',
      'netCamera',
      'netFingerprint',
      'netLock',
      'netUnlocked',
      'netVirus',
      'netUps',
      'netUsb',
      'netGamepad',
    ],
  ],
  ['arrows', ['singleArrow', 'doubleArrow', 'step']],
];

const folded = (text: string): string => text.normalize('NFKC').toLowerCase();

/** The shapes that go by what was typed: by their name, by what they are used for, or by their English name. */
export function shapesFor(wanted: string, words: DiagramWords): string[] {
  const parts = folded(wanted).split(/\s+/u).filter(Boolean);
  return OFFERED.flatMap(([, shapes]) => shapes).filter((shape) => {
    const known = folded(
      [words, en]
        .flatMap(({ shapeNames, shapeUses }) => [shapeNames[shape], shapeUses[shape]])
        .join(' '),
    );
    return parts.every((part) => known.includes(part));
  });
}
