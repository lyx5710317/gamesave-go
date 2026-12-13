import { writable } from 'svelte/store';

// index.html resolves the preference before the first paint.
export function createThemeStore(root = globalThis.document?.documentElement) {
  const { subscribe, set } = writable(root?.dataset.theme === 'light' ? 'light' : 'dark');
  return {
    subscribe,
    set(value) {
      const next = value === 'light' ? 'light' : 'dark';
      if (root) root.dataset.theme = next;
      set(next);
      try {
        globalThis.localStorage?.setItem('opensave.theme', next);
      } catch {
        // Keep the current session usable even when storage is blocked.
      }
    }
  };
}

export const theme = createThemeStore();
