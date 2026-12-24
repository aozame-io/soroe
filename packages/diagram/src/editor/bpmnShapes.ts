/** The shapes of BPMN in the list. Several are one form, with other signs. */
import type { Size } from '../canvas/view';
import { numbersOf, type WordOf, type WordParam } from '../shapes/bpmnWords';
import type { Params } from '../shapes/form';

type Words = { readonly [Name in WordParam]?: WordOf<Name> };
type Offered = { readonly form: string; readonly params: Params; readonly size: Size };

/** The words as the numbers that a shape has. */
export function paramsFor(words: Words): Params {
  const said = new Map<string, string | undefined>(Object.entries(words));
  return Object.fromEntries(numbersOf((name) => said.get(name)));
}

const event = (words: Words): Offered => ({
  form: 'bpmnEvent',
  params: paramsFor({ outline: 'standard', symbol: 'general', ...words }),
  size: { width: 50, height: 50 },
});
const task = (words: Words, flags: Params = {}): Offered => ({
  form: 'bpmnTask',
  params: { ...paramsFor(words), ...flags },
  size: { width: 120, height: 80 },
});
const gateway = (words: Words): Offered => ({
  form: 'bpmnGateway',
  params: paramsFor({ outline: 'none', symbol: 'none', ...words }),
  size: { width: 50, height: 50 },
});
const data = (words: Words): Offered => ({
  form: 'bpmnData',
  params: paramsFor(words),
  size: { width: 40, height: 60 },
});

/** The kinds of gateways, which the files say with one word or with an event in it. */
export const GATEWAY_KINDS = {
  exclusive: { gwType: 'exclusive', outline: 'none', symbol: 'none' },
  parallel: { gwType: 'parallel', outline: 'none', symbol: 'none' },
  inclusive: { gwType: 'none', outline: 'end', symbol: 'general' },
  event: { gwType: 'none', outline: 'catching', symbol: 'multiple' },
  complex: { gwType: 'complex', outline: 'none', symbol: 'none' },
} as const satisfies Readonly<Record<string, Words>>;
export type GatewayKind = keyof typeof GATEWAY_KINDS;

/** In the order of the list. */
export const BPMN_SHAPES: Readonly<Record<string, Offered>> = {
  bpmnStart: event({}),
  bpmnMessageStart: event({ symbol: 'message' }),
  bpmnTimerStart: event({ symbol: 'timer' }),
  bpmnCatch: event({ outline: 'catching', symbol: 'message' }),
  bpmnThrow: event({ outline: 'throwing', symbol: 'message' }),
  bpmnTimer: event({ outline: 'catching', symbol: 'timer' }),
  bpmnEnd: event({ outline: 'end' }),
  bpmnTerminate: event({ outline: 'end', symbol: 'terminate' }),
  bpmnTask: task({}),
  bpmnUserTask: task({ taskMarker: 'user' }),
  bpmnServiceTask: task({ taskMarker: 'service' }),
  bpmnSendTask: task({ taskMarker: 'send' }),
  bpmnReceiveTask: task({ taskMarker: 'receive' }),
  bpmnScriptTask: task({ taskMarker: 'script' }),
  bpmnSubprocess: task({}, { isLoopSub: 1 }),
  bpmnCall: task({ bpmnShapeType: 'call' }, { isLoopSub: 1 }),
  bpmnExclusive: gateway(GATEWAY_KINDS.exclusive),
  bpmnParallel: gateway(GATEWAY_KINDS.parallel),
  bpmnInclusive: gateway(GATEWAY_KINDS.inclusive),
  bpmnEventBased: gateway(GATEWAY_KINDS.event),
  bpmnComplex: gateway(GATEWAY_KINDS.complex),
  bpmnData: data({}),
  bpmnDataInput: data({ bpmnTransferType: 'input' }),
  bpmnDataOutput: data({ bpmnTransferType: 'output' }),
  bpmnConversation: { form: 'bpmnConversation', params: {}, size: { width: 60, height: 50 } },
};
