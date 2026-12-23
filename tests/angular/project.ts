/** A small Angular workspace on disk, for the tests of the plugin and of the preset. */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const CARD = [
  `import { Component, Input, type OnInit } from '@angular/core';`,
  `import { Greeter } from './greeter';`,
  `/** A card. */`,
  `@Component({ selector: 'app-card', templateUrl: './card.html', styleUrls: ['./card.scss'] })`,
  `export class CardComponent implements OnInit {`,
  `  /** The heading. */`,
  `  @Input() heading = 'Card';`,
  `  constructor(private readonly greeter: Greeter) {}`,
  `  ngOnInit(): void {}`,
  `}`,
  '',
].join('\n');

const FILES: Record<string, string> = {
  'angular.json': JSON.stringify({
    projects: {
      lib: { projectType: 'library', architect: { build: { options: { styles: ['lib.css'] } } } },
      app: {
        projectType: 'application',
        sourceRoot: 'src',
        architect: {
          build: {
            options: {
              styles: [
                'src/styles.css',
                { input: 'src/lazy.css', inject: false },
                { input: 'src/extra.css' },
                7,
              ],
              polyfills: ['zone.js'],
              assets: [
                'src/assets',
                'src/missing',
                { input: 'public', output: '/static' },
                { glob: '*.ico' },
                'src',
              ],
              stylePreprocessorOptions: { includePaths: ['src/theme'] },
            },
          },
        },
      },
    },
  }),
  'src/styles.css': 'body { margin: 0 }\n',
  'src/extra.css': 'p { margin: 0 }\n',
  'src/assets/logo.txt': 'logo',
  'public/robots.txt': 'x',
  'src/theme/_tokens.scss': '$brand: #0a7;\n',
  'src/card.html': '<h3>{{ heading }}</h3>\n',
  'src/card.scss': `@use 'tokens';\nh3 { color: tokens.$brand; }\n`,
  'src/card.ts': CARD,
  'src/greeter.ts': `import { Injectable } from '@angular/core';\n@Injectable({ providedIn: 'root' })\nexport class Greeter {}\n`,
};

/** Writes the workspace to a new folder; `extra` files go on top. Returns the folder and its removal. */
export async function angularWorkspace(
  extra: Record<string, string> = {},
  inRepo = false,
): Promise<{ root: string; remove: () => Promise<void> }> {
  // Inside the repository when Sass has to be found (it is looked up from the project's folder)
  const base = inRepo
    ? join(import.meta.dir, '../../examples/angular/.tmp-')
    : join(tmpdir(), 'soroe-angular-test-');
  const root = await mkdtemp(base);
  await Promise.all(
    Object.entries({ ...FILES, ...extra }).map(([name, text]) => Bun.write(join(root, name), text)),
  );
  return {
    root,
    remove: async () => {
      await rm(root, { recursive: true, force: true });
    },
  };
}
