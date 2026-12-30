/**
 * Bundler plugin for the dev server, listed in the bunfig `soroe dev` generates
 * (devBunfig.ts): story files accept their own hot updates (storyHot.ts).
 */
import { decodeStories, STORIES_ENV } from '../bundler/devBunfig';
import { storyHotPlugin } from './storyHot';

const { root, globs } = decodeStories(process.env[STORIES_ENV]);

export default storyHotPlugin(root, globs);
