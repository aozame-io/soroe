/** How `soroe test` prints one story's result. */
import { log } from '../../shared/log';
import type { IndexEntry } from '../../shared/types';
import type { StoryResult } from '../../ui/preview/recorder';

export function report(entry: IndexEntry, r: StoryResult): void {
  const name = `${entry.title} › ${entry.name}`;
  if (r.status === 'passed') {
    const notes = r.a11y.length > 0 ? log.dim(` (a11y: ${String(r.a11y.length)} to do)`) : '';
    console.log(`  ✓ ${name} ${log.dim(`${String(r.ms)} ms`)}${notes}`);
    return;
  }
  console.log(`  ✗ ${log.bold(name)}`);
  if (r.error !== undefined) console.log(`      ${r.error}`);
  (r.stack?.split('\n') ?? []).forEach((line) => {
    console.log(`        ${log.dim(line)}`);
  });
  const failedStep = r.steps.find((s) => s.status === 'failed');
  if (failedStep !== undefined) console.log(`      play step: ${failedStep.label}`);
  if (r.a11yMode === 'error') {
    r.a11y.forEach((v) => {
      console.log(`      a11y ${v.impact}: ${v.help} (${v.id}) ${log.dim(v.helpUrl)}`);
    });
  }
}
