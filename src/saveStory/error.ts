/** A story the file editor leaves alone; the message is shown to the user. */
export class SaveStoryError extends Error {
  override name = 'SaveStoryError';
}
