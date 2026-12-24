/** The words of the part that makes guides on the screen. They are part of `Words`, by way of ./wordsGuide.ts. */
export type GuideEditorWords = {
  guideEdit: string;
  guideSteps: string;
  /** Over an empty list. */
  guideNoSteps: string;
  guideAdd: string;
  /** The title of a step before anyone has written one. */
  guideNewStep: string;
  guideTry: string;
  guideOtherSide: string;
  guideTitle: string;
  guideText: string;
  guidePlace: string;
  /** The step is in the middle of the window. */
  guideNoPlace: string;
  guideChoose: string;
  guideRemovePlace: string;
  /** What the step is about is not on the screen while it is edited. */
  guideNotHere: string;
  /** What the step is about is found only by where it is in the page. */
  guideWeak: string;
  guideGoesOn: string;
  guideOnNext: string;
  guideOnPress: string;
  guideOnFill: string;
  guideSide: string;
  guideSideAuto: string;
  guideAbove: string;
  guideBelow: string;
  guideBefore: string;
  guideAfter: string;
  guideRemove: string;
  guideRemoved: string;
  /** What to do while something on the page is chosen. */
  guidePick: string;
  guidePickHelp: string;
  guideWithoutPlace: string;
};

export const enGuideEditor: GuideEditorWords = {
  guideEdit: 'Edit the guide',
  guideSteps: 'Steps',
  guideNoSteps: 'Press “Add a step”, then what it is about on the screen.',
  guideAdd: 'Add a step',
  guideNewStep: 'New step',
  guideTry: 'Try from here',
  guideOtherSide: 'Move to the other side',
  guideTitle: 'Title',
  guideText: 'What to do, and why',
  guidePlace: 'Points at',
  guideNoPlace: 'Nothing: in the middle of the screen',
  guideChoose: 'Choose on the screen',
  guideRemovePlace: 'Point at nothing',
  guideNotHere: 'Not on the screen right now.',
  guideWeak:
    'This has no name of its own, so the guide may lose it when the screen changes. Ask a developer to give it an id.',
  guideGoesOn: 'Goes on when they',
  guideOnNext: 'press Next',
  guideOnPress: 'press it themselves',
  guideOnFill: 'have filled it in',
  guideSide: 'Card',
  guideSideAuto: 'Where there is room',
  guideAbove: 'Above',
  guideBelow: 'Below',
  guideBefore: 'Before it',
  guideAfter: 'After it',
  guideRemove: 'Remove this step',
  guideRemoved: 'Step removed.',
  guidePick: 'Press what this step is about.',
  guidePickHelp: 'With Shift, a press opens menus and dialogs as usual.',
  guideWithoutPlace: 'Nothing on the screen',
};

export const jaGuideEditor: GuideEditorWords = {
  guideEdit: 'ガイドの編集',
  guideSteps: '手順',
  guideNoSteps: '「手順を追加」を押してから、画面で説明したい場所を押してください。',
  guideAdd: '手順を追加',
  guideNewStep: '新しい手順',
  guideTry: 'ここから試す',
  guideOtherSide: '反対側に移す',
  guideTitle: '見出し',
  guideText: 'すること、その理由',
  guidePlace: '指す場所',
  guideNoPlace: 'なし（画面の中央に出す）',
  guideChoose: '画面で選ぶ',
  guideRemovePlace: '場所を指さない',
  guideNotHere: 'いまの画面にはありません。',
  guideWeak:
    'この場所には固有の名前がないため、画面が変わると見失うことがあります。開発者に id を付けてもらってください。',
  guideGoesOn: '次に進むとき',
  guideOnNext: '「次へ」を押したら',
  guideOnPress: 'その場所を自分で押したら',
  guideOnFill: '入力が済んだら',
  guideSide: 'カードの位置',
  guideSideAuto: '空いている所',
  guideAbove: '上',
  guideBelow: '下',
  guideBefore: '前',
  guideAfter: '後ろ',
  guideRemove: 'この手順を削除',
  guideRemoved: '手順を削除しました。',
  guidePick: 'この手順で説明する場所を押してください。',
  guidePickHelp: 'Shift を押しながら押すと、メニューやダイアログをいつもどおり開けます。',
  guideWithoutPlace: '場所を指さない',
};

export const zhHansGuideEditor: GuideEditorWords = {
  guideEdit: '编辑引导',
  guideSteps: '步骤',
  guideNoSteps: '点击“添加步骤”，然后点击画面上要说明的位置。',
  guideAdd: '添加步骤',
  guideNewStep: '新步骤',
  guideTry: '从此处试运行',
  guideOtherSide: '移到另一侧',
  guideTitle: '标题',
  guideText: '要做什么，以及原因',
  guidePlace: '指向的位置',
  guideNoPlace: '无（显示在画面中央）',
  guideChoose: '在画面上选择',
  guideRemovePlace: '不指向任何位置',
  guideNotHere: '当前画面上没有。',
  guideWeak: '此处没有自己的名称，画面变化后引导可能会找不到它。请让开发人员为它添加 id。',
  guideGoesOn: '何时继续',
  guideOnNext: '点击“下一步”后',
  guideOnPress: '亲自点击该位置后',
  guideOnFill: '填写完成后',
  guideSide: '卡片位置',
  guideSideAuto: '有空间的地方',
  guideAbove: '上方',
  guideBelow: '下方',
  guideBefore: '前面',
  guideAfter: '后面',
  guideRemove: '删除此步骤',
  guideRemoved: '已删除步骤。',
  guidePick: '请点击此步骤要说明的位置。',
  guidePickHelp: '按住 Shift 点击，可照常打开菜单和对话框。',
  guideWithoutPlace: '不指向任何位置',
};
