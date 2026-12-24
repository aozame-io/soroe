/** Files as Chrome gives them, kept in memory. */
import type { FileHandle } from '../src/platform';

export type FakeFile = FileHandle & {
  text: string;
  changed: number;
  /** What the reader answers when the browser asks whether the app may write. */
  allowed: PermissionState;
  gone: boolean;
};

export function fakeFile(name: string, text: string): FakeFile {
  const file: FakeFile = {
    name,
    text,
    changed: 1,
    allowed: 'granted',
    gone: false,
    async getFile() {
      if (file.gone) throw new DOMException('gone', 'NotFoundError');
      return new File([file.text], name, { lastModified: file.changed });
    },
    requestPermission: async () => file.allowed,
    async createWritable() {
      let next = '';
      return {
        async write(more) {
          next += more;
        },
        async close() {
          file.text = next;
          file.changed += 1;
        },
      };
    },
  };
  return file;
}

export const drawing = (text: string): string =>
  `<mxfile><diagram id="p" name="Page-1"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="a" value="${text}" vertex="1" parent="1"><mxGeometry x="40" y="40" width="120" height="60" as="geometry"/></mxCell></root></mxGraphModel></diagram></mxfile>`;
