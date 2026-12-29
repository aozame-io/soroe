/**
 * `manifests/components.html`: the manifests in a form people can read (Storybook's manifest
 * debugger). Each component with its props, stories, snippets and the problems met reading them,
 * then the docs pages. A static page: no script, styled to follow the system's light or dark mode.
 */
import { escapeHtml } from '../request/escapeHtml';
import { REPORT_BASE_CSS, reportBadge, reportBadgeCss } from '../request/reportStyle';
import type { ComponentDocs, ComponentInfo, DocPage } from './build';

function props(c: ComponentInfo): string {
  if (c.apiDescription !== undefined) return `<pre>${escapeHtml(c.apiDescription)}</pre>`;
  const rows = Object.entries(c.reactDocgenTypescript?.props ?? {}).map(
    ([name, p]) =>
      `<tr><td><code>${escapeHtml(name)}${p.required ? '' : '?'}</code></td><td><code>${escapeHtml(p.type.raw ?? p.type.name)}</code></td><td>${escapeHtml(p.defaultValue?.value ?? '')}</td><td>${escapeHtml(p.description)}</td></tr>`,
  );
  if (rows.length === 0) return '<p class="muted">No props found.</p>';
  return `<table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
}

/** A part that the component's stories show with it (the meta's `subcomponents`). */
const subcomponent = (name: string, c: ComponentInfo): string => `<h4>${escapeHtml(name)}</h4>
${c.error === undefined ? '' : `<pre class="bad">${escapeHtml(`${c.error.name}: ${c.error.message}`)}</pre>`}
${c.description === undefined ? '' : `<p>${escapeHtml(c.description)}</p>`}
${props(c)}`;

function component(c: ComponentDocs): string {
  const warnings = c.stories.filter((s) => s.warning !== undefined).length;
  const badges = [
    c.error === undefined ? '' : reportBadge('danger', 'error'),
    warnings === 0
      ? ''
      : reportBadge('warning', `${String(warnings)} warning${warnings === 1 ? '' : 's'}`),
  ].join(' ');
  const stories = c.stories
    .map(
      (s) =>
        `<li><b>${escapeHtml(s.name)}</b> <code class="muted">${escapeHtml(s.id)}</code>${s.warning === undefined ? '' : `<div class="warn">${escapeHtml(s.warning)}</div>`}${s.snippet === undefined ? '' : `<pre>${escapeHtml(s.snippet)}</pre>`}</li>`,
    )
    .join('');
  return `<details><summary><b>${escapeHtml(c.name)}</b> <code class="muted">${escapeHtml(c.id)}</code> ${badges}</summary>
<p class="muted">${escapeHtml(c.path)}</p>
${c.error === undefined ? '' : `<pre class="bad">${escapeHtml(`${c.error.name}: ${c.error.message}`)}</pre>`}
${c.summary === undefined ? '' : `<p><i>${escapeHtml(c.summary)}</i></p>`}
${c.description === undefined ? '' : `<p>${escapeHtml(c.description)}</p>`}
${c.import === undefined ? '' : `<pre>${escapeHtml(c.import)}</pre>`}
${props(c)}
${Object.entries(c.subcomponents ?? {})
  .map(([name, sub]) => subcomponent(name, sub))
  .join('')}
<ul>${stories}</ul>
${c.docs.map((d) => `<p>Docs: <b>${escapeHtml(d.title)}</b> <code class="muted">${escapeHtml(d.id)}</code></p>`).join('')}
</details>`;
}

export async function componentsHtml(
  components: ComponentDocs[],
  docs: DocPage[],
): Promise<string> {
  const doc = docs
    .map(
      (d) =>
        `<details><summary><b>${escapeHtml(d.title)}</b> <code class="muted">${escapeHtml(d.id)}</code></summary><p class="muted">${escapeHtml(d.path)}</p><pre>${escapeHtml(d.content)}</pre></details>`,
    )
    .join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Manifests</title>
<style>
${REPORT_BASE_CSS}${await reportBadgeCss()}
body { max-width: 960px; margin: 0 auto; }
details { border: 1px solid var(--soroe-border); border-radius: var(--soroe-radius-m); background: var(--soroe-surface); padding: 8px 12px; margin: 8px 0; }
summary { cursor: pointer; }
pre { background: var(--soroe-surface-hover); padding: 8px; border-radius: var(--soroe-radius-s); overflow: auto; }
table { width: 100%; }
td, th { border-bottom: 1px solid var(--soroe-border); padding: 4px 8px; text-align: left; vertical-align: top; }
.muted { color: var(--soroe-text-muted); }
.warn { color: var(--soroe-warning); }
.bad { color: var(--soroe-danger); }
</style>
</head>
<body>
<h1>Manifests</h1>
<p>The data AI agents read: <a href="components.json">components.json</a>, <a href="docs.json">docs.json</a>.</p>
<h2>Components (${String(components.length)})</h2>
${components.map(component).join('\n')}
<h2>Docs (${String(docs.length)})</h2>
${doc}
</body>
</html>
`;
}
