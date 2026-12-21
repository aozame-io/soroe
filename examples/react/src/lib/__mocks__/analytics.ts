import { fn } from '@soroe/soroe';

/** Catalog stand-in for `../analytics`: records calls instead of sending them. */
export const track = fn().mockName('track');
