import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { get } from 'svelte/store';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createThemeStore } from './theme.js';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const bootstrap = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function start(storage) {
  const root = { dataset: { theme: html.match(/<html[^>]*data-theme="([^"]+)"/)[1] } };
  runInNewContext(bootstrap, { document: { documentElement: root }, localStorage: storage });
  return root;
}

describe('desktop appearance', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([null, '', 'system', 'unknown', 'dark'])('defaults to dark for %j', (value) => {
    const root = start({ getItem: () => value });
    expect(root.dataset.theme).toBe('dark');
    expect(get(createThemeStore(root))).toBe('dark');
  });

  it('restores light before mount and persists switches independently of language', () => {
    const values = new Map([['opensave.theme', 'light'], ['opensave.locale', 'zh-CN']]);
    const storage = { getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value) };
    vi.stubGlobal('localStorage', storage);
    const root = start(storage);
    expect(root.dataset.theme).toBe('light');
    const theme = createThemeStore(root);
    expect(get(theme)).toBe('light');
    theme.set('dark');
    expect(root.dataset.theme).toBe('dark');
    expect(get(createThemeStore(start(storage)))).toBe('dark');
    theme.set('light');
    expect(start(storage).dataset.theme).toBe('light');
    expect(values.get('opensave.locale')).toBe('zh-CN');
  });

  it('still switches in memory when storage is blocked', () => {
    const blocked = () => { throw new Error('Storage unavailable'); };
    const storage = { getItem: blocked, setItem: blocked };
    vi.stubGlobal('localStorage', storage);
    const root = start(storage);
    const theme = createThemeStore(root);
    expect(get(theme)).toBe('dark');
    theme.set('light');
    expect(get(theme)).toBe('light');
    expect(root.dataset.theme).toBe('light');
  });
});
