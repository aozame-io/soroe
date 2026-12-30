import { currentLocale } from '../common/i18n';

const SITE = 'https://aozame-io.github.io/soroe/';
/** Folders of the site's translations. */
const FOLDERS = { en: '', ja: 'ja/', 'zh-CN': 'zh/' };

/** A page of the documentation site, in the UI's language. */
export const docsUrl = (page: string): string => `${SITE}${FOLDERS[currentLocale()]}${page}`;
