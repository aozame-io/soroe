/** A mocked module in the resolved config. Without Bun's types: `@soroe/soroe/vitest` reaches it. */
export type MockEntry = {
  /** As written (`./lib/session`, `uuid`); only used to pre-filter import specifiers. */
  spec: string;
  /** Absolute path of the real module. */
  path: string;
  /** Absolute path of the `__mocks__` file, when there is one. */
  replacement?: string | undefined;
  spy: boolean;
};
