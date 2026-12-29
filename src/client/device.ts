/**
 * What kind of device the browser runs on, by what it says about itself: the width of a window does not
 * tell, nor does the pointer in use (a phone can have a mouse). The names are those of `type` in what
 * `deviceOf` of `@najimu/ui/dom` returns, which takes this file's place once a version of Najimu has it.
 */
export type Device = 'phone' | 'tablet' | 'desktop';

export function deviceOf({
  userAgent,
  maxTouchPoints,
}: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>): Device {
  if (/iPhone|iPod/u.test(userAgent)) return 'phone';
  if (userAgent.includes('Android')) return userAgent.includes('Mobile') ? 'phone' : 'tablet';
  // Safari on an iPad says that it is a Mac, but no Mac has a touch screen
  const isIpad = userAgent.includes('iPad') || (userAgent.includes('Mac') && maxTouchPoints > 1);
  return isIpad ? 'tablet' : 'desktop';
}
