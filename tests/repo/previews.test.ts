/** Which previews of pull requests go to the site, and what the pull request is told (scripts/site/previews.ts). */
import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import {
  ArtifactList,
  artifactName,
  CHANNELS,
  comment,
  fitting,
  MARK,
  newest,
  previewed,
  PullRequestList,
  type Artifact,
} from '../../scripts/site/previews';
import { read } from '../../src/shared/model/read';
import { ChangedStories } from '../../src/shared/options/reviews';

const REPOSITORY = 'aozame-io/soroe';
const SHA = 'a'.repeat(40);

const artifact = (id: number, changed: object = {}, run: object = {}): Artifact[] =>
  read(ArtifactList, {
    artifacts: [
      {
        id,
        name: artifactName(7),
        expired: false,
        created_at: `2026-12-29T00:00:0${String(id)}Z`,
        workflow_run: {
          repository_id: 1,
          head_repository_id: 1,
          head_branch: 'topic',
          head_sha: SHA,
          ...run,
        },
        ...changed,
      },
    ],
  })?.artifacts ?? [];

describe('newest', () => {
  const find = (...given: Artifact[][]): number | undefined =>
    newest(given.flat(), artifactName(7), 'topic')?.id;

  test('takes the last one uploaded, in any order', () => {
    expect(find(artifact(2), artifact(3), artifact(1))).toBe(3);
  });

  test('takes nothing from a fork, another branch or another name, and nothing expired', () => {
    expect(
      find(
        artifact(1),
        artifact(2, {}, { head_repository_id: 2 }),
        artifact(3, {}, { head_branch: 'other' }),
        artifact(4, { name: artifactName(70) }),
        artifact(5, { expired: true }),
        artifact(6, { workflow_run: null }),
      ),
    ).toBe(1);
  });
});

test('previewed: the newest first, without forks and Dependabot', () => {
  const pull = (number: number, full_name = REPOSITORY, login = 'someone'): object => ({
    number,
    user: { login },
    head: { ref: 'topic', repo: { full_name } },
  });
  const open = read(PullRequestList, [
    pull(1),
    pull(2, 'other/soroe'),
    pull(3, REPOSITORY, 'dependabot[bot]'),
    { ...pull(4), head: { ref: 'topic', repo: null } },
    pull(5),
  ]);
  expect(previewed(open ?? [], REPOSITORY).map(({ number }) => Number(number))).toEqual([5, 1]);
});

test('fitting: one that is too large does not keep out the ones after it', () => {
  const sizes = (room: number): number[] =>
    fitting([{ bytes: 5 }, { bytes: 20 }, { bytes: 4 }, { bytes: 2 }], room).map(
      ({ bytes }) => bytes,
    );
  expect(sizes(10)).toEqual([5, 4]);
  expect(sizes(-1)).toEqual([]);
});

describe('comment', () => {
  const changed = (lists: object): ChangedStories | undefined =>
    read(ChangedStories, {
      since: 'origin/main',
      new: [],
      modified: [],
      affected: [],
      shared: [],
      unreachable: [],
      docs: [],
      ...lists,
    });

  test('links the list with its counts', () => {
    const body = comment(
      { pr: 7, sha: SHA },
      changed({ new: ['a--b'], modified: ['c--d', 'c--e'] }),
    );
    expect(body).toStartWith(MARK);
    expect(body).toContain('(https://aozame-io.github.io/soroe/pr/7/showcase/)');
    expect(body).toContain('/pr/7/showcase/?path=/review/)');
    expect(body).toContain('新しいストーリー 1、変わったかもしれないストーリー 2');
  });

  test('says so when no story changed, and keeps the link when the list cannot be read', () => {
    expect(comment({ pr: 7, sha: SHA }, changed({}))).not.toContain('/review/');
    expect(comment({ pr: 7, sha: SHA }, undefined)).toContain('/review/');
  });
});

describe('the workflows', () => {
  const workflow = async (name: string): Promise<string> =>
    Bun.file(join(import.meta.dir, `../../.github/workflows/${name}.yml`)).text();

  test('the one that runs the code of a pull request can only read', async () => {
    const preview = await workflow('preview');
    expect(preview).not.toMatch(/: write\b/u);
    expect(preview).not.toContain('secrets.');
    expect(preview).toContain('  pull_request:\n');
  });

  test('names and marks are those of scripts/site/previews.ts', async () => {
    expect(await workflow('preview')).toContain(
      `name: ${artifactName(7).replace('7', '$')}{{ github.event.pull_request.number }}`,
    );
    const site = await workflow('site');
    expect(site).toContain(`name: ${CHANNELS}\n`);
    // upload-artifact refuses the site's own files: some have a colon in their names
    expect(site).toContain(`path: $\{{ runner.temp }}/${CHANNELS}.tar\n`);
    expect(await workflow('pages')).toContain(`startswith("${MARK}")`);
  });

  test('every caller of pages.yml waits for the others', async () => {
    const callers = await Promise.all(['site', 'publish-preview'].map(workflow));
    callers.forEach((text) => {
      expect(text).toMatch(/group: pages\n\s+cancel-in-progress: false\n/u);
      expect(text).toContain('uses: $/.github/workflows/pages.yml');
    });
  });
});
