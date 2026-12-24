/** The ids of the places in a document. `id` is that of the viewer: a page can have several. */

export const placeId = (id: string, place: string): string => `${id}-place-${place}`;
export const signId = (id: string, note: number): string => `${id}-sign-${note + 1}`;
export const noteId = (id: string, note: number): string => `${id}-note-${note + 1}`;
