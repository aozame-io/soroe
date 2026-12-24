/** Code that is run away from the app: a part of the index (../index.ts), which has no room for more lines. */
export { CodeRunner, type CodeRunnerProps } from './codeRunner';
export {
  runCode,
  type CodeError,
  type CodeLevel,
  type CodeLine,
  type CodeResult,
  type CodeRun,
  type CodeStatus,
  type RunCodeOptions,
} from './runCode';
export type { CodeAllow } from './sandboxPolicy';
