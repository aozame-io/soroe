/** What a failed `Bun.build` throws, with the bundler's messages as text. */
export class BuildError extends Error {
  readonly messages: string[];

  constructor(messages: string[]) {
    super(messages.join('\n'));
    this.name = 'BuildError';
    this.messages = messages;
  }
}

/** An option the CLI was given wrongly: said in one line, with no stack trace. */
export class UsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UsageError';
  }
}

export function formatLog(l: BuildMessage | ResolveMessage): string {
  const pos = l.position
    ? `${l.position.file}:${l.position.line}:${l.position.column}\n  ${l.position.lineText}\n`
    : '';
  return `${pos}${l.message}`;
}
