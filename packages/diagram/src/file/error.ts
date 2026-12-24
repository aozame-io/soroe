/** The text is no drawing: neither of the forms, or a damaged one. */
export class DiagramError extends Error {
  override name = 'DiagramError';
  /** The file was made by a later version of the editor, and is not read, so that nothing in it is lost. */
  readonly isNewer: boolean;
  constructor(message: string, options: ErrorOptions & { isNewer?: boolean } = {}) {
    super(message, options);
    this.isNewer = options.isNewer === true;
  }
}
