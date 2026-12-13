import { writable } from 'svelte/store';

const storageKey = 'opensave.libraryView';

export function createLibraryViewStore() {
  let initial = 'grid';
  try {
    if (globalThis.localStorage?.getItem(storageKey) === 'covers') initial = 'covers';
  } catch {
    // A restricted WebView may deny access to localStorage itself.
  }
  const view = writable(initial);
  return {
    subscribe: view.subscribe,
    set(mode) {
      if (mode !== 'grid' && mode !== 'covers') return;
      view.set(mode);
      try {
        globalThis.localStorage?.setItem(storageKey, mode);
      } catch {
        // The module-level store still remembers the choice across page changes.
      }
    }
  };
}

export const libraryView = createLibraryViewStore();
