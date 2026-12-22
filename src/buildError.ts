/** What a failed `Bun.build` throws, with the bundler's messages as text. */
export class BuildError extends Error {
  readonly messages: string[];

  constructor(messages: string[]) {
    super(messages.join('\n'));
    this.name = 'BuildError';
    this.messages = messages;
  }
}

export function formatLog(l: BuildMessage | ResolveMessage): string {
  const pos = l.position
    ? `${l.position.file}:${l.position.line}:${l.position.column}\n  ${l.position.lineText}\n`
    : '';
  return `${pos}${l.message}`;
}
