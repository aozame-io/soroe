/** The words of the parts that use the camera. They are part of `Words` (./words.ts). */
export type CameraWords = {
  /** PhotoCamera and CodeScanner */
  openCamera: string;
  /** Said when the picture shows. */
  cameraOn: string;
  switchCamera: string;
  /** The light beside the lens: a switch. */
  cameraLight: string;
  /** Why there is no picture, and what to do next. */
  cameraDenied: string;
  cameraMissing: string;
  cameraBusy: string;
  cameraUnsupported: string;
  cameraFailed: string;
  /** PhotoCamera. `takePhoto` is with the words of the avatar. */
  photoTaken: string;
  usePhoto: string;
  retakePhoto: string;
  /** CodeScanner */
  scanCode: string;
  scanHint: string;
  /** Said once a code is read: `Read: 4901234567894`. */
  codeRead: (text: string) => string;
  scanUnsupported: string;
};

export const enCamera: CameraWords = {
  openCamera: 'Use the camera',
  cameraOn: 'The camera is on',
  switchCamera: 'Switch camera',
  cameraLight: 'Light',
  cameraDenied:
    'The camera is not allowed. Allow it for this site in the settings of the browser and of the device, then try again.',
  cameraMissing: 'No camera was found. Connect one, then try again.',
  cameraBusy:
    'The camera stopped, or another app is using it. Close the other app, then try again.',
  cameraUnsupported:
    'This browser cannot use the camera here. Open the page over https, in a newer browser.',
  cameraFailed: 'The camera did not start. Try again.',
  photoTaken: 'Photo taken',
  usePhoto: 'Use this photo',
  retakePhoto: 'Take it again',
  scanCode: 'Scan a code',
  scanHint: 'Hold the code inside the frame',
  codeRead: (text) => `Read: ${text}`,
  scanUnsupported: 'Codes cannot be read in this browser. Type what is written beside the code.',
};

export const jaCamera: CameraWords = {
  openCamera: 'カメラを使う',
  cameraOn: 'カメラが映っています',
  switchCamera: 'カメラを切り替える',
  cameraLight: 'ライト',
  cameraDenied:
    'カメラが許可されていません。ブラウザーと端末の設定でこのサイトのカメラを許可してから、もう一度試してください。',
  cameraMissing: 'カメラが見つかりませんでした。カメラをつないでから、もう一度試してください。',
  cameraBusy:
    'カメラが止まったか、ほかのアプリが使っています。ほかのアプリを閉じてから、もう一度試してください。',
  cameraUnsupported:
    'このブラウザーではここでカメラを使えません。https のページを、新しいブラウザーで開いてください。',
  cameraFailed: 'カメラを始められませんでした。もう一度試してください。',
  photoTaken: '写真を撮りました',
  usePhoto: 'この写真を使う',
  retakePhoto: '撮り直す',
  scanCode: 'コードを読み取る',
  scanHint: 'コードを枠の中に入れてください',
  codeRead: (text) => `読み取りました: ${text}`,
  scanUnsupported:
    'このブラウザーではコードを読み取れません。コードのそばに書いてある文字を入力してください。',
};

export const zhHansCamera: CameraWords = {
  openCamera: '使用相机',
  cameraOn: '相机已打开',
  switchCamera: '切换相机',
  cameraLight: '补光灯',
  cameraDenied: '相机未获允许。请在浏览器和设备的设置中允许此网站使用相机，然后重试。',
  cameraMissing: '未找到相机。请连接相机，然后重试。',
  cameraBusy: '相机已停止，或正被其他应用使用。请关闭其他应用，然后重试。',
  cameraUnsupported: '此浏览器无法在这里使用相机。请用较新的浏览器通过 https 打开页面。',
  cameraFailed: '相机未能启动。请重试。',
  photoTaken: '已拍照',
  usePhoto: '使用这张照片',
  retakePhoto: '重新拍摄',
  scanCode: '扫描码',
  scanHint: '请将码对准框内',
  codeRead: (text) => `已读取：${text}`,
  scanUnsupported: '此浏览器无法读取码。请输入码旁边印着的文字。',
};
