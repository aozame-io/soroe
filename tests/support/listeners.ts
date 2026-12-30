/** プロセスに付いたシグナルの聞き手を、シグナルを送らずに動かし、外す（tests/build/cli.test.ts） */
type Listener = ReturnType<typeof process.listeners>[number];

export const runAll = (listeners: readonly Listener[]): void => {
  listeners.forEach((listener) => {
    (listener as () => void)();
  });
};

export const takeOff = (listeners: readonly Listener[]): void => {
  listeners.forEach((listener) => {
    process.off('SIGINT', listener as () => void);
    process.off('SIGTERM', listener as () => void);
  });
};
