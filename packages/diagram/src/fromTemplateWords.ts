/** The words of the window with the drawings to begin with, in each language. */
import type { TemplateKind } from './templates/template';

export type FromTemplateWords = {
  /** The item of the File menu, and the title of the window. */
  fromTemplate: string;
  fromTemplateHint: string;
  /** The title over those that the app brings. */
  ownTemplates: string;
  templateKinds: Readonly<Record<TemplateKind, string>>;
};

export const FROM_TEMPLATE_WORDS: Readonly<Record<'en' | 'ja' | 'zh', FromTemplateWords>> = {
  en: {
    fromTemplate: 'Insert a template',
    fromTemplateHint: 'It goes on this page, below what is there already.',
    ownTemplates: 'From this app',
    templateKinds: { flows: 'Flows', software: 'Software', plans: 'Ideas and plans' },
  },
  ja: {
    fromTemplate: 'ひな形から作る',
    fromTemplateHint: '選んだひな形は、このページにある図の下に入ります。',
    ownTemplates: 'このアプリのひな形',
    templateKinds: { flows: '流れ', software: 'ソフトウェア', plans: 'アイデアと計画' },
  },
  zh: {
    fromTemplate: '从模板创建',
    fromTemplateHint: '所选模板会放在本页现有内容的下方。',
    ownTemplates: '本应用的模板',
    templateKinds: { flows: '流程', software: '软件', plans: '想法与计划' },
  },
};
