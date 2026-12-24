/** The words of the parts that ask the browser for something. They are part of `Words` (./words.ts). */
export type DeviceWords = {
  /** CopyButton */
  copy: string;
  copied: string;
  /** Why nothing was copied, and what to do next. */
  copyDenied: string;
  copyUnsupported: string;
  copyFailed: string;
  /** LocationButton */
  locate: string;
  /** Said when it is found. */
  located: string;
  /** Why there is no location, and what to do next. */
  locationDenied: string;
  locationUnavailable: string;
  locationTimeout: string;
  locationUnsupported: string;
  /** DeviceFrame: what turns it, how it is used, and how far it is turned. */
  turnDevice: (name?: string) => string;
  turnDeviceHow: string;
  deviceAngle: (tipped: number, turned: number) => string;
};

export const enDevice: DeviceWords = {
  copy: 'Copy',
  copied: 'Copied',
  copyDenied: 'The browser did not allow copying. Try again, or copy it by hand.',
  copyUnsupported:
    'This browser cannot copy it here. Copy it by hand, or open the page over https in a newer browser.',
  copyFailed: 'It could not be copied. Try again.',
  locate: 'Use current location',
  located: 'Location found',
  locationDenied:
    'The location is not allowed. Allow it for this site in the settings of the browser and of the device, then try again.',
  locationUnavailable:
    'The location could not be found. Turn on Wi-Fi or the location of the device, then try again.',
  locationTimeout: 'Finding the location took too long. Try again.',
  locationUnsupported:
    'This browser cannot tell the location here. Open the page over https, in a newer browser.',
  turnDevice: (name = 'the device') => `Turn ${name}`,
  turnDeviceHow: 'Drag or use the arrow keys to turn, double-click or Home for the front',
  deviceAngle: (tipped, turned) => `Turned ${String(turned)}°, tipped ${String(tipped)}°`,
};

export const jaDevice: DeviceWords = {
  copy: 'コピー',
  copied: 'コピーしました',
  copyDenied:
    'ブラウザーがコピーを許可しませんでした。もう一度試すか、手で選んでコピーしてください。',
  copyUnsupported:
    'このブラウザーではここでコピーできません。手で選んでコピーするか、https のページを新しいブラウザーで開いてください。',
  copyFailed: 'コピーできませんでした。もう一度試してください。',
  locate: '現在地を使う',
  located: '現在地が見つかりました',
  locationDenied:
    '位置情報が許可されていません。ブラウザーと端末の設定でこのサイトの位置情報を許可してから、もう一度試してください。',
  locationUnavailable:
    '現在地が見つかりませんでした。Wi-Fi か端末の位置情報をオンにしてから、もう一度試してください。',
  locationTimeout: '現在地を調べるのに時間がかかりすぎました。もう一度試してください。',
  locationUnsupported:
    'このブラウザーではここで現在地を調べられません。https のページを、新しいブラウザーで開いてください。',
  turnDevice: (name = '端末') => `${name}の向きを変える`,
  turnDeviceHow: 'ドラッグか矢印キーで向きを変える。ダブルクリックか Home で正面に戻す',
  deviceAngle: (tipped, turned) => `左右に ${String(turned)}°、上下に ${String(tipped)}°`,
};

export const zhHansDevice: DeviceWords = {
  copy: '复制',
  copied: '已复制',
  copyDenied: '浏览器不允许复制。请重试，或手动选中后复制。',
  copyUnsupported:
    '此浏览器无法在这里复制。请手动选中后复制，或用较新的浏览器通过 https 打开页面。',
  copyFailed: '无法复制。请重试。',
  locate: '使用当前位置',
  located: '已找到当前位置',
  locationDenied: '位置信息未获允许。请在浏览器和设备的设置中允许此网站使用位置信息，然后重试。',
  locationUnavailable: '未找到当前位置。请打开 Wi-Fi 或设备的定位功能，然后重试。',
  locationTimeout: '查找当前位置用时过长。请重试。',
  locationUnsupported: '此浏览器无法在这里获取位置。请用较新的浏览器通过 https 打开页面。',
  turnDevice: (name = '设备') => `转动${name}`,
  turnDeviceHow: '拖动或用方向键转动，双击或按 Home 键回到正面',
  deviceAngle: (tipped, turned) => `左右 ${String(turned)}°，上下 ${String(tipped)}°`,
};
