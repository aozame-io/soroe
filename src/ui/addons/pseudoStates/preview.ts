/**
 * Pseudo-states addon (preview). Forces `:hover`, `:focus`, … without a real pointer:
 *
 *   parameters: { pseudo: { hover: true } }                  // every element in the story
 *   parameters: { pseudo: { focus: ['#email', '.btn'] } }   // only these elements
 *   parameters: { pseudo: { hover: true, rootSelector: '#app' } }
 *
 * Works by adding class-based copies of every CSS rule that uses a pseudo-class (same-origin
 * stylesheets only; rules inside shadow roots are not rewritten).
 */
import type { PreviewApi } from '../../../previewApi';
import { isRecord } from '../../../shared/guards';
import type { StoryContext } from '../../../shared/types';
import { definePreviewAddon } from '../../../story/run/addon';
import { PSEUDO_STATES, rewriteSelector, type PseudoState } from './rewrite';
import { PSEUDO_GLOBAL, PSEUDO_KEYS } from './shared';

const seen = new WeakSet<CSSRule>();

function rewriteRules(rules: CSSRuleList, insert: (rule: string, index: number) => void): void {
  // Walk backwards so inserting after a rule does not shift the ones still to visit.
  // oxlint-disable-next-line no-restricted-syntax -- `rules` is live and grows while this walks it from the end
  for (let i = rules.length - 1; i >= 0; i -= 1) {
    const rule = rules[i];
    if (rule === undefined || seen.has(rule)) continue;
    seen.add(rule);
    if (rule instanceof CSSStyleRule) {
      const selector = rewriteSelector(rule.selectorText);
      if (selector !== undefined) {
        try {
          insert(`${selector} { ${rule.style.cssText} }`, i + 1);
          const added = rules[i + 1];
          if (added !== undefined) seen.add(added);
        } catch {
          // The browser rejected the rewritten selector (unsupported syntax): skip this rule.
        }
      }
      if (rule.cssRules.length > 0) {
        rewriteRules(rule.cssRules, (r, at) => {
          rule.insertRule(r, at);
        });
      }
    } else if (rule instanceof CSSGroupingRule) {
      rewriteRules(rule.cssRules, (r, at) => {
        rule.insertRule(r, at);
      });
    }
  }
}

function rewriteStyleSheets(): void {
  [...document.styleSheets].forEach((sheet) => {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      return; // cross-origin stylesheet
    }
    rewriteRules(rules, (r, at) => {
      sheet.insertRule(r, at);
    });
  });
}

type Targets = Partial<Record<PseudoState, true | string[]>>;

function targetsOf(ctx: StoryContext): { targets: Targets; rootSelector: string | undefined } {
  const param: unknown = ctx.parameters['pseudo'];
  const fromParam = isRecord(param) ? param : {};
  const fromGlobal: unknown = ctx.globals[PSEUDO_GLOBAL];
  const global = isRecord(fromGlobal) ? fromGlobal : {};
  const targets: Targets = {};
  PSEUDO_STATES.forEach((s) => {
    const key = PSEUDO_KEYS[s];
    const v = fromParam[key];
    if (global[key] === true || v === true) targets[s] = true;
    else if (typeof v === 'string') targets[s] = [v];
    else if (Array.isArray(v)) targets[s] = v.filter((x): x is string => typeof x === 'string');
  });
  const root = fromParam['rootSelector'];
  return { targets, rootSelector: typeof root === 'string' ? root : undefined };
}

const CLASS_RE = /^pseudo-[a-z-]+$/u;

function clearClasses(root: Element): void {
  [root, ...root.querySelectorAll('[class*="pseudo-"]')].forEach((el) => {
    el.classList.remove(...[...el.classList].filter((c) => CLASS_RE.test(c)));
  });
}

function applyTargets(root: Element, targets: Targets): void {
  Object.entries(targets).forEach(([state, target]) => {
    if (target === true) root.classList.add(`pseudo-${state}-all`);
    else
      target.forEach((sel) => {
        root.querySelectorAll(sel).forEach((el) => {
          el.classList.add(`pseudo-${state}`);
        });
      });
  });
}

function createApplier() {
  let observer: MutationObserver | undefined;
  let applied: Element | undefined;
  return {
    apply(ctx: StoryContext): void {
      this.reset();
      const { targets, rootSelector } = targetsOf(ctx);
      if (Object.keys(targets).length === 0) return;
      rewriteStyleSheets();
      const root =
        (rootSelector === undefined ? null : document.querySelector(rootSelector)) ??
        ctx.canvasElement;
      applied = root;
      applyTargets(root, targets);
      // Frameworks may replace nodes on re-render; put the per-element classes back.
      observer = new MutationObserver(() => {
        applyTargets(root, targets);
      });
      observer.observe(root, { childList: true, subtree: true });
    },
    reset(): void {
      observer?.disconnect();
      observer = undefined;
      if (applied !== undefined) clearClasses(applied);
      applied = undefined;
    },
  };
}

/** One per canvas of a docs page, where several stories share the page. */
const inDocs = new WeakMap<Element, ReturnType<typeof createApplier>>();

export default definePreviewAddon({
  decorators: [
    (Story, context) => {
      // Docs pages have no `onStoryRendered`: apply now, and the observer marks what gets rendered.
      if (context.viewMode === 'docs') {
        const applier = inDocs.get(context.canvasElement) ?? createApplier();
        inDocs.set(context.canvasElement, applier);
        applier.apply(context);
      }
      const story: unknown = Story();
      return story;
    },
  ],
  setup(api: PreviewApi) {
    const applier = createApplier();
    api.onStoryRendered((ctx) => {
      applier.apply(ctx);
    });
    api.onStoryCleanup(() => {
      applier.reset();
    });
  },
});
