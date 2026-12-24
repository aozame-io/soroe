/** The words for the hand-drawn look and for what moves along lines. */
import type { Flow, SketchFill } from './model';

export type EffectWords = {
  sketch: string;
  sketchFill: string;
  sketchFills: Readonly<Record<SketchFill, string>>;
  flow: string;
  flows: Readonly<Record<'none' | Flow['as'], string>>;
  flowReverse: string;
  /** The buttons that stop what moves, and let it go on. */
  flowOff: string;
  flowOn: string;
};
const en: EffectWords = {
  sketch: 'Hand-drawn',
  sketchFill: 'Filling',
  sketchFills: {
    hachure: 'Hatched',
    'cross-hatch': 'Cross-hatched',
    zigzag: 'Zigzag',
    'zigzag-line': 'Zigzag lines',
    dashed: 'Dashes',
    dots: 'Dots',
    solid: 'Solid',
  },
  flow: 'Flow',
  flows: { none: 'None', dash: 'Dashes', dot: 'Dots', ring: 'Rings' },
  flowReverse: 'Flows backward',
  flowOff: 'Stop the flow',
  flowOn: 'Let it flow',
};
const ja: EffectWords = {
  sketch: '手書き風',
  sketchFill: '塗り方',
  sketchFills: {
    hachure: '斜線',
    'cross-hatch': '格子の斜線',
    zigzag: 'ジグザグ',
    'zigzag-line': 'ジグザグの線',
    dashed: '破線',
    dots: '点',
    solid: '塗りつぶし',
  },
  flow: '流れ',
  flows: { none: 'なし', dash: '破線', dot: '点', ring: '輪' },
  flowReverse: '逆向きに流す',
  flowOff: '流れを止める',
  flowOn: '流れを動かす',
};
const zh: EffectWords = {
  sketch: '手绘风格',
  sketchFill: '填充方式',
  sketchFills: {
    hachure: '斜线',
    'cross-hatch': '交叉斜线',
    zigzag: '之字形',
    'zigzag-line': '之字形线条',
    dashed: '虚线',
    dots: '圆点',
    solid: '纯色',
  },
  flow: '流动',
  flows: { none: '无', dash: '虚线', dot: '圆点', ring: '圆环' },
  flowReverse: '反向流动',
  flowOff: '停止流动',
  flowOn: '继续流动',
};
export const EFFECT_WORDS = { en, ja, zh };
