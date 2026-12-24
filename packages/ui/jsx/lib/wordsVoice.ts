/** The words of the parts that record and play sound. They are part of `Words` (./words.ts). */
export type VoiceWords = {
  /** Recorder */
  record: string;
  /** Said when it starts, and shown beside the time. */
  recording: string;
  /** Said when it ends, with how long it is: `Recorded, 0:12`. */
  recorded: (time: string) => string;
  recordAgain: string;
  deleteRecording: string;
  /** Why the microphone gave nothing, and what to do next. */
  micDenied: string;
  micMissing: string;
  micBusy: string;
  micUnsupported: string;
  micFailed: string;
  /** VoiceCall: the states, the buttons, and what is said for `listening` while the microphone is muted. */
  voiceStart: string;
  voiceEnd: string;
  voiceConnecting: string;
  voiceListening: string;
  voiceThinking: string;
  voiceSpeaking: string;
  voiceMuted: string;
  muteMic: string;
};

export const enVoice: VoiceWords = {
  record: 'Record',
  recording: 'Recording',
  recorded: (time) => `Recorded, ${time}`,
  recordAgain: 'Record again',
  deleteRecording: 'Delete the recording',
  micDenied:
    'The microphone is not allowed. Allow it for this site in the settings of the browser, then try again.',
  micMissing: 'No microphone was found. Connect one, then try again.',
  micBusy: 'The microphone could not be used. Close other apps that use it, then try again.',
  micUnsupported: 'This browser cannot record here. Open the page over https, in a newer browser.',
  micFailed: 'The recording could not start. Try again.',
  voiceStart: 'Start talking',
  voiceEnd: 'End',
  voiceConnecting: 'Connecting',
  voiceListening: 'Listening',
  voiceThinking: 'Thinking',
  voiceSpeaking: 'Speaking',
  voiceMuted: 'Muted',
  muteMic: 'Mute',
};

export const jaVoice: VoiceWords = {
  record: '録音',
  recording: '録音中',
  recorded: (time) => `録音しました。${time}`,
  recordAgain: '録音し直す',
  deleteRecording: '録音を消す',
  micDenied:
    'マイクが許可されていません。ブラウザーの設定でこのサイトのマイクを許可してから、もう一度試してください。',
  micMissing: 'マイクが見つかりません。マイクをつないでから、もう一度試してください。',
  micBusy:
    'マイクを使えませんでした。マイクを使っているほかのアプリを閉じてから、もう一度試してください。',
  micUnsupported:
    'このブラウザーではここで録音できません。https のページを、新しいブラウザーで開いてください。',
  micFailed: '録音を始められませんでした。もう一度試してください。',
  voiceStart: '話し始める',
  voiceEnd: '終了',
  voiceConnecting: '接続しています',
  voiceListening: '聞いています',
  voiceThinking: '考えています',
  voiceSpeaking: '話しています',
  voiceMuted: 'ミュート中',
  muteMic: 'ミュート',
};

export const zhHansVoice: VoiceWords = {
  record: '录音',
  recording: '正在录音',
  recorded: (time) => `已录音，${time}`,
  recordAgain: '重新录音',
  deleteRecording: '删除录音',
  micDenied: '麦克风未获允许。请在浏览器设置中允许此网站使用麦克风，然后重试。',
  micMissing: '未找到麦克风。请连接麦克风后重试。',
  micBusy: '无法使用麦克风。请关闭正在使用麦克风的其他应用，然后重试。',
  micUnsupported: '此浏览器无法在这里录音。请用较新的浏览器通过 https 打开页面。',
  micFailed: '无法开始录音。请重试。',
  voiceStart: '开始对话',
  voiceEnd: '结束',
  voiceConnecting: '正在连接',
  voiceListening: '正在聆听',
  voiceThinking: '正在思考',
  voiceSpeaking: '正在说话',
  voiceMuted: '已静音',
  muteMic: '静音',
};
