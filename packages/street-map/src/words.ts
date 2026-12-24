/** The words of the map, in English, Japanese and Chinese. `words` of a component replaces any of them. */
import type { MapErrorKind } from './engine';

export type MapWords = {
  /** The name of the map itself, inside the part that has the name the app gave. */
  map: string;
  /** How to move it with the keyboard. */
  keys: string;
  zoomIn: string;
  zoomOut: string;
  /** The button that opens the list of the pins, and the name of the list. */
  list: string;
  closeList: string;
  /** The button at the end of a long list: `Show 50 more`. */
  more: (count: number) => string;
  /** The name of the pins on the map. */
  pins: string;
  /** Pins that lie close together: `12 places`. */
  group: (count: number) => string;
  close: string;
  here: string;
  /** `You are here, to within 20 m`. */
  hereWithin: (distance: string) => string;
  /** The name of the credits in the corner. */
  credits: string;
  loading: string;
  retry: string;
  /** A part of the map did not arrive. */
  gap: string;
  /** Why there is no map. */
  errors: Readonly<Record<MapErrorKind, string>>;
  /** On a `polite` map, when the wheel or one finger was used on it. */
  wheel: string;
  wheelMac: string;
  touch: string;
  /** Of `PlaceField`: how to put the pin, with the pointer and with the keyboard. */
  press: string;
  pressKeys: string;
  /** Its search. */
  searchField: string;
  search: string;
  searching: string;
  found: (count: number) => string;
  foundNothing: string;
  searchFailed: string;
  /** Its field of numbers, and what is wrong with them. */
  coordinates: string;
  wrongCoordinates: string;
  clear: string;
  /** The name of its pin. */
  chosen: string;
};

const en: MapWords = {
  map: 'Map',
  keys: 'The arrow keys move the map, + and − zoom.',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  list: 'List of places',
  closeList: 'Close the list',
  more: (count) => `Show ${count} more`,
  pins: 'Places on the map',
  group: (count) => `${count} places`,
  close: 'Close',
  here: 'You are here',
  hereWithin: (distance) => `You are here, to within ${distance}`,
  credits: 'Map data from',
  loading: 'Loading the map…',
  retry: 'Try again',
  gap: 'A part of the map could not be loaded.',
  errors: {
    webgl: 'This browser cannot show the map.',
    engine: 'The map could not be loaded.',
    map: 'The map could not be loaded. Check the connection and try again.',
  },
  wheel: 'Hold Ctrl and turn the wheel to zoom the map',
  wheelMac: 'Hold ⌘ and scroll to zoom the map',
  touch: 'Move the map with two fingers',
  press: 'Press the map to put the pin there.',
  pressKeys: 'Enter puts the pin in the middle of the map.',
  searchField: 'Address or name of the place',
  search: 'Search',
  searching: 'Searching…',
  found: (count) => (count === 1 ? '1 place found' : `${count} places found`),
  foundNothing: 'No place found',
  searchFailed: 'The search did not work. Try again.',
  coordinates: 'Latitude and longitude',
  wrongCoordinates: 'Write two numbers, such as 35.6812, 139.7671.',
  clear: 'Remove the pin',
  chosen: 'Chosen place',
};

const ja: MapWords = {
  map: '地図',
  keys: '矢印キーで地図が動き、+ と − で拡大・縮小します。',
  zoomIn: '拡大',
  zoomOut: '縮小',
  list: '場所の一覧',
  closeList: '一覧を閉じる',
  more: (count) => `あと ${count} 件を表示`,
  pins: '地図上の場所',
  group: (count) => `${count} か所`,
  close: '閉じる',
  here: '現在地',
  hereWithin: (distance) => `現在地（誤差 ${distance} 以内）`,
  credits: '地図データの提供元',
  loading: '地図を読み込んでいます…',
  retry: 'もう一度試す',
  gap: '地図の一部を読み込めませんでした。',
  errors: {
    webgl: 'このブラウザーでは地図を表示できません。',
    engine: '地図を読み込めませんでした。',
    map: '地図を読み込めませんでした。接続を確かめて、もう一度試してください。',
  },
  wheel: '地図を拡大するには Ctrl を押しながらホイールを回してください',
  wheelMac: '地図を拡大するには ⌘ を押しながらスクロールしてください',
  touch: '地図は 2 本の指で動かせます',
  press: '地図を押すと、そこにピンが付きます。',
  pressKeys: 'Enter キーで地図の中央にピンが付きます。',
  searchField: '住所か場所の名前',
  search: '検索',
  searching: '検索しています…',
  found: (count) => `${count} 件見つかりました`,
  foundNothing: '見つかりませんでした',
  searchFailed: '検索できませんでした。もう一度試してください。',
  coordinates: '緯度と経度',
  wrongCoordinates: '「35.6812, 139.7671」のように数字を 2 つ書いてください。',
  clear: 'ピンを外す',
  chosen: '選んだ場所',
};

const zh: MapWords = {
  map: '地图',
  keys: '用方向键移动地图，用 + 和 − 缩放。',
  zoomIn: '放大',
  zoomOut: '缩小',
  list: '地点列表',
  closeList: '关闭列表',
  more: (count) => `再显示 ${count} 个`,
  pins: '地图上的地点',
  group: (count) => `${count} 个地点`,
  close: '关闭',
  here: '当前位置',
  hereWithin: (distance) => `当前位置（误差在 ${distance} 以内）`,
  credits: '地图数据来源',
  loading: '正在加载地图…',
  retry: '重试',
  gap: '地图的一部分无法加载。',
  errors: {
    webgl: '此浏览器无法显示地图。',
    engine: '无法加载地图。',
    map: '无法加载地图。请检查网络连接后重试。',
  },
  wheel: '按住 Ctrl 并滚动滚轮可缩放地图',
  wheelMac: '按住 ⌘ 并滚动可缩放地图',
  touch: '用两根手指移动地图',
  press: '点按地图，即可在该处放置图钉。',
  pressKeys: '按 Enter 键可把图钉放在地图中央。',
  searchField: '地址或地点名称',
  search: '搜索',
  searching: '正在搜索…',
  found: (count) => `找到 ${count} 个地点`,
  foundNothing: '未找到地点',
  searchFailed: '搜索失败，请重试。',
  coordinates: '纬度和经度',
  wrongCoordinates: '请写两个数字，例如 35.6812, 139.7671。',
  clear: '移除图钉',
  chosen: '所选地点',
};

/** Words of the app's own: any of ours, and any of the reasons of a failure. */
export type MapOwnWords = Partial<Omit<MapWords, 'errors'>> & {
  errors?: Partial<MapWords['errors']>;
};

const KNOWN: Readonly<Record<string, MapWords>> = { en, ja, zh };

/** The words for a locale such as `ja-JP`, with the app's own in place of ours. English for what we do not know. */
export function wordsOf(locale: string, own: MapOwnWords | undefined): MapWords {
  const words = KNOWN[locale.split('-')[0]?.toLowerCase() ?? ''] ?? en;
  return own === undefined
    ? words
    : { ...words, ...own, errors: { ...words.errors, ...own.errors } };
}

/** `350 m`, `1.2 km`. */
export function distanceOf(meters: number, locale: string): string {
  const isFar = meters >= 1000;
  const shown = isFar ? meters / 1000 : Math.max(1, Math.round(meters));
  const options = {
    style: 'unit',
    unit: isFar ? 'kilometer' : 'meter',
    maximumFractionDigits: isFar && shown < 10 ? 1 : 0,
  } as const;
  try {
    return new Intl.NumberFormat(locale, options).format(shown);
  } catch {
    // A locale that `Intl` does not take
    return new Intl.NumberFormat('en', options).format(shown);
  }
}
