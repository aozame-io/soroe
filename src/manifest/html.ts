/**
 * `manifests/components.html`: the manifests in a form people can read (Storybook's manifest
 * debugger). Each component with its props, stories, snippets and the problems met reading them,
 * then the docs pages. A static page: no script, styled to follow the system's light or dark mode.
 */
import type { ComponentDocs, ComponentInfo, DocPage } from './build';

const esc = (s: string): string =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

function props(c: ComponentInfo): string {
  if (c.apiDescription !== undefined) return `<pre>${esc(c.apiDescription)}</pre>`;
  const rows = Object.entries(c.reactDocgenTypescript?.props ?? {}).map(
    ([name, p]) =>
      `<tr><td><code>${esc(name)}${p.required ? '' : '?'}</code></td><td><code>${esc(p.type.raw ?? p.type.name)}</code></td><td>${esc(p.defaultValue?.value ?? '')}</td><td>${esc(p.description)}</td></tr>`,
  );
  if (rows.length === 0) return '<p class="muted">No props found.</p>';
  return `<table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
}

/** A part that the component's stories show with it (the meta's `subcomponents`). */
const subcomponent = (name: string, c: ComponentInfo): string => `<h4>${esc(name)}</h4>
${c.error === undefined ? '' : `<pre class="bad">${esc(`${c.error.name}: ${c.error.message}`)}</pre>`}
${c.description === undefined ? '' : `<p>${esc(c.description)}</p>`}
${props(c)}`;

function component(c: ComponentDocs): string {
  const warnings = c.stories.filter((s) => s.warning !== undefined).length;
  const badges = [
    c.error === undefined ? '' : '<span class="bad">error</span>',
    warnings === 0
      ? ''
      : `<span class="warn">${String(warnings)} warning${warnings === 1 ? '' : 's'}</span>`,
  ].join(' ');
  const stories = c.stories
    .map(
      (s) =>
        `<li><b>${esc(s.name)}</b> <code class="muted">${esc(s.id)}</code>${s.warning === undefined ? '' : `<div class="warn">${esc(s.warning)}</div>`}${s.snippet === undefined ? '' : `<pre>${esc(s.snippet)}</pre>`}</li>`,
    )
    .join('');
  return `<details><summary><b>${esc(c.name)}</b> <code class="muted">${esc(c.id)}</code> ${badges}</summary>
<p class="muted">${esc(c.path)}</p>
${c.error === undefined ? '' : `<pre class="bad">${esc(`${c.error.name}: ${c.error.message}`)}</pre>`}
${c.summary === undefined ? '' : `<p><i>${esc(c.summary)}</i></p>`}
${c.description === undefined ? '' : `<p>${esc(c.description)}</p>`}
${c.import === undefined ? '' : `<pre>${esc(c.import)}</pre>`}
${props(c)}
${Object.entries(c.subcomponents ?? {})
  .map(([name, sub]) => subcomponent(name, sub))
  .join('')}
<ul>${stories}</ul>
${c.docs.map((d) => `<p>Docs: <b>${esc(d.title)}</b> <code class="muted">${esc(d.id)}</code></p>`).join('')}
</details>`;
}

export function componentsHtml(components: ComponentDocs[], docs: DocPage[]): string {
  const doc = docs
    .map(
      (d) =>
        `<details><summary><b>${esc(d.title)}</b> <code class="muted">${esc(d.id)}</code></summary><p class="muted">${esc(d.path)}</p><pre>${esc(d.content)}</pre></details>`,
    )
    .join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Manifests</title>
<style>
:root { color-scheme: light dark; font: 14px/1.5 system-ui, sans-serif; }
body { max-width: 960px; margin: 2rem auto; padding: 0 1rem; }
details { border: 1px solid #8884; border-radius: 6px; padding: .5rem .75rem; margin: .5rem 0; }
summary { cursor: pointer; }
pre { background: #8881; padding: .5rem; border-radius: 4px; overflow: auto; }
table { border-collapse: collapse; width: 100%; }
td, th { border-bottom: 1px solid #8884; padding: .25rem .5rem; text-align: left; vertical-align: top; }
.muted { opacity: .7; }
.warn { color: #b26b00; }
.bad { color: #c62828; }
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
