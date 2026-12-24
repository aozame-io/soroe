/** Opening and saving: above all, that nothing on the disk or on the screen is lost without a yes. */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

import { newDiagram, readDrawio, writeDiagram } from '@soroe/diagram/preact';

import { flush, setupDom } from '../../../tests/dom';
import { platform } from '../src/platform';
import { createSession, type Session } from '../src/session';
import { wordsIn } from '../src/words';
import { drawing, fakeFile, type FakeFile } from './fakes';

setupDom();

let session: Session;
beforeEach(() => {
  session = createSession(wordsIn('en'));
});
afterEach(() => {
  delete platform().showOpenFilePicker;
  delete platform().showSaveFilePicker;
});

const abort = async (): Promise<never> => {
  throw new DOMException('closed', 'AbortError');
};
const launched = async (file: FakeFile): Promise<void> => {
  session.launch(file);
  await flush();
};
const editTo = async (text: string): Promise<void> => {
  session.edit(await readDrawio(drawing(text)));
};

describe('a file the app was started with', () => {
  test('is opened, and saved to the same file', async () => {
    const file = fakeFile('plan.drawio', drawing('One'));
    await launched(file);
    expect(session.state()).toMatchObject({ name: 'plan.drawio', edited: false });
    await editTo('Two');
    expect(session.state().edited).toBe(true);
    await session.save();
    expect(file.text).toContain('value="Two"');
    expect(session.state().edited).toBe(false);
    await editTo('Three');
    await session.save();
    expect(file.text).toContain('value="Three"');
  });

  test('is not edited any more once an undo is back at what was saved', async () => {
    await launched(fakeFile('plan.drawio', drawing('One')));
    const { opened } = session.state();
    await editTo('Two');
    session.edit(opened);
    expect(session.state().edited).toBe(false);
  });

  test('that is no drawing leaves the one that is open', async () => {
    await launched(fakeFile('plan.drawio', drawing('One')));
    const { opened } = session.state();
    await launched(fakeFile('broken.drawio', 'not a drawing'));
    expect(session.state()).toMatchObject({ name: 'plan.drawio', opened, failed: 'notOpened' });
    session.dismiss();
    expect(session.state().failed).toBeUndefined();
  });

  test('does not take the place of changes without a yes', async () => {
    await launched(fakeFile('plan.drawio', drawing('One')));
    await editTo('Two');
    const other = fakeFile('other.drawio', drawing('Other'));
    await launched(other);
    expect(session.state()).toMatchObject({ name: 'plan.drawio', question: { kind: 'discard' } });
    session.answer(false);
    expect(session.state()).toMatchObject({ name: 'plan.drawio', edited: true });
    await launched(other);
    session.answer(true);
    await flush();
    expect(session.state()).toMatchObject({ name: 'other.drawio', edited: false });
  });
});

describe('the two forms', () => {
  test('a file keeps its form, and the name chosen in “Save as” changes it', async () => {
    const own = fakeFile('plan.soroe', writeDiagram(newDiagram('One')));
    await launched(own);
    await editTo('Two');
    // What was edited came from a .drawio here: the name of the file decides all the same
    await session.save();
    expect(own.text).toContain('"type": "soroe-diagram"');
    const theirs = fakeFile('plan.drawio', '');
    const offered: string[] = [];
    platform().showSaveFilePicker = async ({ types }) => {
      offered.push(...types.flatMap(({ accept }) => Object.values(accept).flat()));
      return theirs;
    };
    await session.saveAs();
    expect(offered).toEqual(['.soroe', '.drawio']);
    expect(theirs.text).toContain('value="Two"');
    await session.saveAs();
    expect(offered.slice(2)).toEqual(['.drawio', '.soroe']);
  });

  test('a file of a newer version is not opened, and so never written over', async () => {
    const text = writeDiagram(newDiagram('One')).replace(/"version": \d+/u, '"version": 999');
    const file = fakeFile('later.soroe', text);
    await launched(file);
    expect(session.state()).toMatchObject({ failed: 'newer', name: undefined });
    expect(file.text).toBe(text);
  });
});

describe('saving', () => {
  test('asks when another program has changed the file', async () => {
    const file = fakeFile('plan.drawio', drawing('One'));
    await launched(file);
    await editTo('Two');
    file.text = drawing('Theirs');
    file.changed = 9;
    await session.save();
    expect(session.state().question?.kind).toBe('overwrite');
    session.answer(false);
    expect(file.text).toContain('Theirs');
    expect(session.state().edited).toBe(true);
    await session.save();
    session.answer(true);
    await flush();
    expect(file.text).toContain('Two');
    expect(session.state().edited).toBe(false);
  });

  test('without the permission says so, and keeps the changes', async () => {
    const file = fakeFile('plan.drawio', drawing('One'));
    file.allowed = 'denied';
    await launched(file);
    await editTo('Two');
    await session.save();
    expect(session.state()).toMatchObject({ failed: 'notSaved', edited: true });
    expect(file.text).toContain('One');
  });

  test('a file that was deleted is written again', async () => {
    const file = fakeFile('plan.drawio', drawing('One'));
    await launched(file);
    await editTo('Two');
    file.gone = true;
    const saving = session.save();
    file.gone = false;
    await saving;
    expect(session.state().edited).toBe(false);
  });

  test('what was edited while the file was written stays marked as edited', async () => {
    const file = fakeFile('plan.drawio', drawing('One'));
    await launched(file);
    await editTo('Two');
    const saving = session.save();
    // The second key press while the first is at work
    await session.save();
    await flush(0);
    await saving;
    await editTo('Three');
    expect(session.state().edited).toBe(true);
    expect(file.text).toContain('Two');
  });

  test('a new drawing asks where, and goes back there the next time', async () => {
    const file = fakeFile('new.soroe', '');
    let asked = 0;
    platform().showSaveFilePicker = async ({ suggestedName }) => {
      asked += 1;
      expect(suggestedName).toBe('Untitled.soroe');
      return file;
    };
    session.edit(newDiagram('One'));
    await session.save();
    await session.save();
    expect(asked).toBe(1);
    expect(file.text).toContain('"type": "soroe-diagram"');
    expect(session.state().name).toBe('new.soroe');
  });

  test('changes nothing when the window is closed', async () => {
    platform().showSaveFilePicker = abort;
    session.edit(newDiagram('One'));
    await session.saveAs();
    expect(session.state()).toMatchObject({ edited: true, failed: undefined, name: undefined });
  });

  test('a picture with a drawing in it is not written over: the drawing goes to a file of its own', async () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" content="${Bun.escapeHTML(drawing('One'))}"/>`;
    const file = fakeFile('plan.drawio.svg', svg);
    await launched(file);
    expect(session.state().name).toBe('plan.drawio.svg');
    const names: string[] = [];
    platform().showSaveFilePicker = async ({ suggestedName }) => {
      names.push(suggestedName);
      return abort();
    };
    await session.save();
    expect(names).toEqual(['plan.drawio']);
    expect(file.text).toBe(svg);
  });
});

describe('choosing a file', () => {
  test('opens the one that was chosen, and none when the window is closed', async () => {
    platform().showOpenFilePicker = abort;
    session.open();
    await flush();
    expect(session.state()).toMatchObject({ name: undefined, failed: undefined });
    platform().showOpenFilePicker = async () => [fakeFile('plan.drawio', drawing('One'))];
    session.open();
    await flush();
    expect(session.state().name).toBe('plan.drawio');
    session.create();
    expect(session.state().name).toBeUndefined();
  });

  test('says when the browser refuses', async () => {
    platform().showOpenFilePicker = async () => {
      throw new DOMException('no', 'SecurityError');
    };
    session.open();
    await flush();
    expect(session.state().failed).toBe('notOpened');
  });
});

describe('a browser that only gives and takes copies', () => {
  /** Stands in for the reader, who chooses these files or closes the window. */
  const choosing = (files: File[]): (() => void) => {
    const before = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'click');
    HTMLInputElement.prototype.click = function choose(this: HTMLInputElement) {
      Object.defineProperty(this, 'files', { value: files });
      this.dispatchEvent(new Event(files.length === 0 ? 'cancel' : 'change'));
    };
    return () => {
      if (before === undefined) Reflect.deleteProperty(HTMLInputElement.prototype, 'click');
      else Object.defineProperty(HTMLInputElement.prototype, 'click', before);
    };
  };

  test('opens a copy, and saves as a download', async () => {
    const back = choosing([new File([drawing('One')], 'copy.drawio')]);
    session.open();
    await flush();
    back();
    expect(session.state().name).toBe('copy.drawio');

    const saved: string[] = [];
    URL.createObjectURL = () => 'blob:1';
    HTMLAnchorElement.prototype.click = function save(this: HTMLAnchorElement) {
      saved.push(this.download);
    };
    await editTo('Two');
    await session.save();
    expect(saved).toEqual(['copy.drawio']);
    expect(session.state().edited).toBe(false);
  });

  test('opens nothing when the window is closed', async () => {
    const back = choosing([]);
    session.open();
    await flush();
    back();
    expect(session.state().name).toBeUndefined();
  });
});
