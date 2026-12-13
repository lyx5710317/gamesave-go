import { get } from 'svelte/store';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createLibraryViewStore } from './libraryView.js';

describe('game library layout', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('starts in Grid and remembers each choice on this device', () => {
    const values = new Map([['opensave.theme', 'light'], ['opensave.locale', 'zh-CN']]);
    vi.stubGlobal('localStorage', {
      getItem: key => values.get(key),
      setItem: (key, value) => values.set(key, value)
    });
    const view = createLibraryViewStore();
    expect(get(view)).toBe('grid');
    view.set('covers');
    const reopened = createLibraryViewStore();
    expect(get(reopened)).toBe('covers');
    reopened.set('grid');
    expect(get(createLibraryViewStore())).toBe('grid');
    expect(Object.fromEntries(values)).toEqual({
      'opensave.theme': 'light', 'opensave.locale': 'zh-CN', 'opensave.libraryView': 'grid'
    });
  });

  it('falls back to Grid on corrupt input and rejects unsupported modes', () => {
    const setItem = vi.fn();
    vi.stubGlobal('localStorage', { getItem: () => 'unknown', setItem });
    const view = createLibraryViewStore();
    expect(get(view)).toBe('grid');
    view.set('covers');
    view.set('unknown');
    expect(get(view)).toBe('covers');
    expect(setItem).toHaveBeenCalledTimes(1);
  });

  it('keeps switching in memory when storage is blocked', () => {
    const denied = () => { throw new Error('Storage unavailable'); };
    vi.stubGlobal('localStorage', { getItem: denied, setItem: denied });
    const view = createLibraryViewStore();
    expect(get(view)).toBe('grid');
    view.set('covers');
    expect(get(view)).toBe('covers');
    view.set('grid');
    expect(get(view)).toBe('grid');
  });
});
