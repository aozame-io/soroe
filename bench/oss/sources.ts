// The pinned OSS repositories. Values only: the site's gallery page (site/.vitepress/theme/Gallery.ts) reads it in the browser.
export type Source = {
  url: string;
  sha: string;
  /** Folders to check out. Default: all. */
  sparse?: string[];
  /** patches/<name>, applied for every tool (reasons in README.md) */
  patch?: string;
  /** locks/<name> -> path in the repository: the lockfile that goes with the patch */
  lock?: [string, string];
};

/** Folder name under the work directory -> repository. */
export const SOURCES = {
  ark: {
    url: 'https://github.com/chakra-ui/ark',
    sha: 'ac93b5962b303a437766f231c315b064913d5af7',
    patch: 'ark.patch',
  },
  rs: {
    url: 'https://github.com/adobe/react-spectrum',
    sha: '8681744bb18261b58bbbd6293594f33b4084ff39',
    sparse: ['starters/tailwind', 'starters/docs', '.yarn'],
    patch: 'rac.patch',
    lock: ['rac-tw.yarn.lock', 'starters/tailwind/yarn.lock'],
  },
  radix: {
    url: 'https://github.com/radix-ui/primitives',
    sha: '72b4895e768dd6d54ba7e737413b0e48baad43a3',
    patch: 'radix.patch',
  },
  swc: {
    url: 'https://github.com/adobe/spectrum-web-components',
    sha: '60b3c22158f815825bfcf17b039b6bae8fc22b47',
  },
} satisfies Record<string, Source>;

export type SourceName = keyof typeof SOURCES;
