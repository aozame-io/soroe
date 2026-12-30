/** Layout parameters of the URL, custom parameters and `layoutCustomisations`, as in Storybook. */
import { beforeAll, describe, expect, test } from 'bun:test';

import { customParams, layoutParams, previewSrc } from '../../src/ui/manager/urlParams';
import { setupDom } from '../support/dom';
import {
  $,
  bootManager,
  entry,
  key,
  managerConfigScript,
  path,
  type Boot,
} from '../support/managerBoot';

setupDom(managerConfigScript());

let booted: Boot;
const cls = (name: string): boolean => $('#app').classList.contains(name);

beforeAll(async () => {
  booted = await bootManager({
    url: '/?path=/story/button--primary&full=1&nav=0&panel=right&addonPanel=storybook/actions/panel&shortcuts=false&theme=dark&id=nope',
    entries: [entry('Button', 'Primary'), entry('Landing', 'Page', { type: 'docs' })],
    register: (api) => {
      api.setOptions({
        layoutCustomisations: {
          showSidebar: (state, shown) => (state.storyId === 'landing--page' ? false : shown),
          showToolbar: (state) => (state.viewMode === 'docs' ? false : undefined),
          showPanel: (state, shown) => {
            if (state.storyId === 'landing--page') throw new Error('broken customisation');
            return shown;
          },
        },
      });
    },
  });
});

describe('URL parameters', () => {
  test('parsing (Storybook values: 1 / true / 0 / false)', () => {
    expect(layoutParams('?full=true&nav=1&panel=0&shortcuts=0&addonPanel=')).toEqual({
      full: true,
      nav: true,
      panel: false,
      shortcuts: false,
      addonPanel: undefined,
    });
    expect(layoutParams('?panel=bottom&full=maybe')).toMatchObject({
      panel: 'bottom',
      full: undefined,
    });
    expect(layoutParams('?panel=wide').panel).toBeUndefined();
    expect(customParams('?path=/story/a&x=1&flag&%E2%9C%93=y&viewMode=docs')).toEqual([
      'x=1',
      'flag=',
      '%E2%9C%93=y',
    ]);
    expect(customParams('?%E0%A4%A=1')).toEqual(['%E0%A4%A=1']);
    expect(previewSrc('?path=/story/a')).toBe('iframe.html');
    expect(previewSrc('?path=/story/a&theme=dark')).toBe('iframe.html?theme=dark');
  });

  test('set the starting layout, are not stored, and leave the URL', () => {
    expect(cls('no-sidebar')).toBe(true); // full=1
    expect(cls('panel-right')).toBe(true);
    expect(localStorage.getItem('soroe:panelPosition')).toBeNull();
    expect(booted.api.getIsFullscreen()).toBe(true);
    expect(booted.api.getSelectedPanel()).toBe('actions');
    expect(location.search).toBe('?path=/story/button--primary&theme=dark');
    // custom parameters reach the preview
    expect($('#storybook-preview-iframe').getAttribute('src')).toBe('iframe.html?theme=dark');
  });

  test('shortcuts=false turns the shortcuts off', () => {
    key('Escape');
    expect(cls('no-sidebar')).toBe(true); // Escape (exit full screen) is a shortcut too
    booted.api.toggleFullscreen(false);
    expect(cls('no-sidebar')).toBe(true); // nav=0
    expect(booted.api.getIsNavShown()).toBe(false);
    booted.api.toggleNav(true);
    expect(booted.api.getIsNavShown()).toBe(true);
  });
});

describe('layoutCustomisations', () => {
  test('decide per story, fall back to the user choice, and survive a throwing function', () => {
    expect(cls('no-toolbar')).toBe(false);
    expect(cls('no-panel')).toBe(false);
    expect(booted.api.getIsPanelShown()).toBe(true);
    booted.api.selectStory('landing--page');
    expect(path()).toBe('/docs/landing--page');
    expect(cls('no-sidebar')).toBe(true);
    expect(cls('no-toolbar')).toBe(true);
    booted.api.selectStory('button--primary');
    expect(cls('no-sidebar')).toBe(false);
    expect(cls('no-toolbar')).toBe(false);
  });
});
