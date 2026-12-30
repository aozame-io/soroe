/** What someone writes for a function arg in Controls, as it goes from the manager to the preview. */

/** What was written for an arg, and the error of its last call. */
export type WrittenCode = { text: string; error?: string | undefined };

/** Far more than anyone writes in a table, and no limit that is met by chance. */
export const MAX_CODE = 100_000;
