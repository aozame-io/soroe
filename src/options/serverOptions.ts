/** The options of the config that are for the dev server. */

/** Storybook's `core` in main.ts. */
export type CoreOptions = {
  /**
   * More names the dev server and `soroe preview` answer to, such as the name a reverse proxy serves it under.
   * `.example.com` also covers every subdomain. This machine's own names (`localhost`), addresses and
   * the `--host` name are always allowed. `true` turns the check off (insecure): a website you visit
   * could then reach the dev server under a name of its own.
   */
  allowedHosts?: string[] | true | undefined;
  /** The dev server sends the two headers that give its pages `SharedArrayBuffer` (COOP and COEP). */
  crossOriginIsolated?: boolean | undefined;
};

/** Storybook's `security` in main.ts. */
export type SecurityOptions = {
  /**
   * Lets any website show the dev server in a frame. By default only pages of the dev server itself
   * and of `localhost` can. Static builds are never restricted.
   */
  insecureRemoteIframeEmbed?: boolean | undefined;
  /**
   * Accepted so that a main.ts can be copied, but without effect: the catalog UI and the canvas are
   * always on one origin and only talk to each other.
   */
  insecureIframeMessaging?: boolean | undefined;
};
