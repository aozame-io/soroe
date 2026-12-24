/** Why a file could not be shown. */

/**
 * `old`: a file of Office 97 to 2003 (`.xls`, `.doc`), which is another format. `large`: more than the
 * viewer unpacks, which also stops a small file that would unpack to fill the memory.
 */
export type OfficeErrorKind =
  | 'missing'
  | 'network'
  | 'invalid'
  | 'password'
  | 'old'
  | 'large'
  | 'unknown';

/** A failure with what the viewer says about it. `cause` is what was thrown below it. */
export class OfficeError extends Error {
  readonly kind: OfficeErrorKind;

  constructor(kind: OfficeErrorKind, message: string, cause?: unknown) {
    super(message, { cause });
    this.name = 'OfficeError';
    this.kind = kind;
  }
}

export const invalid = (message: string, cause?: unknown): OfficeError =>
  new OfficeError('invalid', message, cause);

export const officeError = (error: unknown): OfficeError =>
  error instanceof OfficeError
    ? error
    : new OfficeError('unknown', error instanceof Error ? error.message : String(error), error);
