/** The start of a PNG that says how large it is. */
export const png = (width: number, height: number): Uint8Array<ArrayBuffer> => {
  const file = new Uint8Array(40);
  const view = new DataView(file.buffer);
  view.setUint32(0, 0x89_50_4e_47);
  view.setUint32(12, 0x49_48_44_52);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return file;
};
