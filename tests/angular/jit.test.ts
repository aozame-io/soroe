/** What the Angular plugin writes into a source file before Angular's JIT compiler reads it. */
import { describe, expect, test } from 'bun:test';

import { aliasOf, angularClasses, jitSource, signalCall } from '../../src/compile/angular/jit';
import { blank } from '../../src/compile/docgen/blank';

const component = (body: string, meta = `selector: 'app-x', template: ''`): string =>
  `import { Component, input } from '@angular/core';\n@Component({ ${meta} })\nexport class X {\n${body}\n}\n`;

describe('signalCall', () => {
  test('reads the function, its type arguments and its arguments', () => {
    expect(signalCall(`input<string, number>('a', { alias: 'b' })`)).toEqual({
      fn: 'input',
      required: false,
      args: [`'a'`, `{ alias: 'b' }`],
      typeArgs: 'string, number',
    });
    expect(signalCall('input.required<() => void>()')).toEqual({
      fn: 'input',
      required: true,
      args: [],
      typeArgs: '() => void',
    });
    expect(signalCall('model(0)')?.fn).toBe('model');
  });

  test('is not fooled by other calls', () => {
    expect(signalCall(undefined)).toBeUndefined();
    expect(signalCall('inputs(1)')).toBeUndefined();
    expect(signalCall('input(1).something')).toBeUndefined();
    expect(signalCall('input<string>')).toBeUndefined();
    expect(signalCall('signal(1)')).toBeUndefined();
  });
});

describe('aliasOf', () => {
  test('reads a plain string alias only', () => {
    expect(aliasOf(`{ alias: 'shown' }`)).toBe('shown');
    expect(aliasOf(`{ transform: f, alias: "b" }`)).toBe('b');
    expect(aliasOf(`{ alias: name }`)).toBeUndefined();
    expect(aliasOf(`'text'`)).toBeUndefined();
    expect(aliasOf(undefined)).toBeUndefined();
  });
});

describe('jitSource', () => {
  test('signal inputs, outputs and models get their decorators', () => {
    const { code } = jitSource(
      component(
        [
          `  size = input('m');`,
          `  label = input.required<string>({ alias: 'text' });`,
          `  picked = output<string>();`,
          `  closed = output({ alias: 'done' });`,
          `  value = model(0);`,
          `  ticks = outputFromObservable(this.ticks$, { alias: 'tick' });`,
        ].join('\n'),
      ),
    );
    expect(code).toContain(
      `  @ɵsoroeInput({ isSignal: true, alias: "size", required: false }) size = input('m');`,
    );
    expect(code).toContain(
      `  @ɵsoroeInput({ isSignal: true, alias: "text", required: true }) label = input.required`,
    );
    expect(code).toContain(`  @ɵsoroeOutput("picked") picked = output<string>();`);
    expect(code).toContain(`  @ɵsoroeOutput("done") closed = output(`);
    expect(code).toContain(
      `  @ɵsoroeInput({ isSignal: true, alias: "value", required: false }) @ɵsoroeOutput("valueChange") value = model(0);`,
    );
    expect(code).toContain(`  @ɵsoroeOutput("tick") ticks = outputFromObservable(`);
    expect(code).toContain(
      `import { Input as ɵsoroeInput, Output as ɵsoroeOutput } from '@angular/core';`,
    );
  });

  test('signal queries get theirs, with the options kept', () => {
    const { code } = jitSource(
      component(
        [
          `  box = viewChild<ElementRef>('box');`,
          `  rows = viewChildren(Row, { read: ElementRef });`,
          `  head = contentChild.required(Head);`,
          `  items = contentChildren(Item);`,
          `  none = viewChild();`,
        ].join('\n'),
      ),
    );
    expect(code).toContain(`@ɵsoroeViewChild('box', { isSignal: true }) box`);
    expect(code).toContain(
      `@ɵsoroeViewChildren(Row, { ...({ read: ElementRef }), isSignal: true }) rows`,
    );
    expect(code).toContain(`@ɵsoroeContentChild(Head, { isSignal: true }) head`);
    expect(code).toContain(`@ɵsoroeContentChildren(Item, { isSignal: true }) items`);
    expect(code).toContain(`\n  none = viewChild();`);
  });

  test('leaves alone what is not a signal field, and what is already decorated', () => {
    const src = component(
      [
        `  @Input() old = input('x');`,
        `  static shared = input(1);`,
        `  plain = 3;`,
        `  later = input(1).toString();`,
        `  method() { return input(1); }`,
      ].join('\n'),
    );
    const out = jitSource(src);
    expect(out.code).toBe(src);
    expect(out.resources).toEqual([]);
  });

  test('a service or a pipe gets nothing; a directive does', () => {
    const src = `@Injectable()\nexport class S {\n  a = input(1);\n}\n@Directive({ selector: '[d]' })\nclass D {\n  b = input(2);\n}\n`;
    const { code } = jitSource(src);
    expect(code).toContain(`\n  a = input(1);`);
    expect(code).toContain(`required: false }) b = input(2);`);
  });

  test('the lines of the file stay where they were', () => {
    const src = component(`  a = input(1);\n\n  b = output();`, `templateUrl: './x.html'`);
    const before = src.split('\n');
    const after = jitSource(src).code.split('\n');
    expect(after[3]).toEndWith(before[3]?.trim() ?? '?');
    expect(after[4]).toBe('');
    expect(after[5]).toEndWith(before[5]?.trim() ?? '?');
    expect(after[6]).toBe('}');
    expect(after.findIndex((line) => line.startsWith('import { Input'))).toBeGreaterThan(6);
  });

  test('templateUrl, styleUrl and styleUrls become imports of the files', () => {
    const { code, resources } = jitSource(
      component(
        '',
        `selector: 'a', templateUrl: './a.html', styleUrl: "./a.css", styleUrls: ['./b.scss', \`./c.css\`]`,
      ),
    );
    expect(resources).toEqual([
      'template:./a.html',
      'style:./a.css',
      'style:./b.scss',
      'style:./c.css',
    ]);
    expect(code).toContain(
      `template: ɵsoroeResource0, styles: [ɵsoroeResource1], styles: [ɵsoroeResource2, ɵsoroeResource3]`,
    );
    expect(code).toContain(
      `import ɵsoroeResource0 from "soroe-angular-resource:template:./a.html";`,
    );
    expect(code).toContain(`import ɵsoroeResource3 from "soroe-angular-resource:style:./c.css";`);
  });

  test('the caller names the module of each file', () => {
    const { code } = jitSource(component('', `templateUrl: './a.html'`), (r) => `/tmp/${r}`);
    expect(code).toContain(`import ɵsoroeResource0 from "/tmp/template:./a.html";`);
  });

  test('a path that is not a plain string stays as written', () => {
    const src = component('', `templateUrl: path, styleUrls: [one, './b.css']`);
    const { code, resources } = jitSource(src);
    expect(resources).toEqual(['style:./b.css']);
    expect(code).toContain(`templateUrl: path, styles: [ɵsoroeResource0]`);
  });

  test('the words in a string or a comment are not code', () => {
    const src = `const text = "@Component({ templateUrl: './a.html' }) class A {}";\n// @Component({}) class B { a = input(1); }\n`;
    expect(jitSource(src)).toEqual({ code: src, classes: [], resources: [] });
  });
});

describe('angularClasses', () => {
  test('finds each decorated class, its body and what it extends', () => {
    const src = [
      `/** Doc. */`,
      `@Component({ selector: 'a', template: '<b>📝 {{ x }}</b>' })`,
      `@Other()`,
      `export default abstract class A<T extends object = {}> extends Base<T> implements OnInit {`,
      `  x = 1;`,
      `}`,
      `@Pipe({ name: 'p' }) class P {}`,
      `@NgModule({}) export class M {}`,
      `@Component({}) function notAClass() {}`,
      `@Injectable() class Broken`,
    ].join('\n');
    const found = angularClasses(src);
    expect(found.map((c) => [c.name, c.kind, c.heritage.trim()])).toEqual([
      ['A', 'Component', 'Base<T>'],
      ['P', 'Pipe', ''],
      ['M', 'NgModule', ''],
    ]);
    const [a] = found;
    expect(src.slice(a?.body[0], a?.body[1])).toBe('\n  x = 1;\n');
    expect(src.slice(a?.meta[0], a?.meta[1])).toBe(
      `{ selector: 'a', template: '<b>📝 {{ x }}</b>' }`,
    );
    expect(src.slice(a?.at)).toStartWith('@Component(');
  });

  test('a statement starts at its export', () => {
    const src = `export @Component({}) class A {}`;
    expect(angularClasses(src)[0]?.at).toBe(0);
  });
});

describe('blank', () => {
  test('a character outside the basic plane keeps its two positions', () => {
    const src = "const a = '📝👍🏽'; // 🙂\nconst b = 1;";
    const { code } = blank(src);
    expect(code).toHaveLength(src.length);
    expect(code.indexOf('const b')).toBe(src.indexOf('const b'));
  });
});
