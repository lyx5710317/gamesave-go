import { render } from 'svelte/server';
import { afterEach, describe, expect, it } from 'vitest';
import { locale } from '../lib/i18n.js';
import { libraryView } from '../lib/libraryView.js';
import { games, search, sortOrder } from '../lib/stores.js';
import Home from './Home.svelte';

describe('home library', () => {
  afterEach(() => {
    games.set({});
    search.set('');
    sortOrder.set('name');
    libraryView.set('grid');
    locale.set('en');
  });

  it('renders the same filtered, backup-ordered games in both views', () => {
    games.set({
      a: { id: 'a', name: 'Train A', activeBranch: 'branch-a' },
      b: { id: 'b', name: 'Train B', activeBranch: 'branch-b', appId: '42',
        branches: { main: { snapshots: [{ timestamp: '2026-12-01T00:00:00Z' }] } } },
      c: { id: 'c', name: 'Other game' }
    });
    search.set('train');
    sortOrder.set('latest');
    locale.set('en');
    const grid = render(Home).body;
    expect(grid).toContain('aria-label="Library view"');
    expect(grid).toContain('branch-b');
    expect(grid).toContain('src="/api/cover?appId=42"');

    libraryView.set('covers');
    const covers = render(Home).body;
    expect(covers).not.toContain('branch-b');
    expect(covers).toContain('portrait=1');
    expect(covers).toContain('loading="lazy"');
    for (const html of [grid, covers]) {
      expect(html.match(/aria-label="Train [AB]"/g)).toEqual(['aria-label="Train B"', 'aria-label="Train A"']);
      expect(html).not.toContain('Other game');
      expect(html).toContain('Local backup');
      expect(html).toContain('No local snapshots');
    }
  });

  it('keeps the view switch for unmatched searches and hides it for a new library', () => {
    locale.set('zh-CN');
    expect(render(Home).body).not.toContain('游戏库显示方式');
    games.set({ a: { id: 'a', name: 'Test' } });
    search.set('unmatched');
    libraryView.set('covers');
    const empty = render(Home).body;
    expect(empty).toContain('游戏库显示方式');
    expect(empty).toContain('网格');
    expect(empty).toContain('封面');
    expect(empty).not.toContain('game-card');
  });
});
