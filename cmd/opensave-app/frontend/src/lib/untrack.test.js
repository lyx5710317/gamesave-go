import { get } from 'svelte/store';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from './api.js';
import { answerConfirm, confirmRequest, toasts } from './stores.js';
import { confirmUntrack } from './untrack.js';

afterEach(() => {
  answerConfirm(false);
  toasts.set([]);
  vi.restoreAllMocks();
});

describe('bulk untracking', () => {
  it.each([true, false])('only posts the original IDs even after live updates (reset %s)', async reset => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ untracked: 2 });
    const selection = new Set(['one', 'two']);
    const pending = confirmUntrack(selection, reset);
    expect(get(confirmRequest).danger).toBe(true);
    expect(post).not.toHaveBeenCalled();
    selection.add('later');
    answerConfirm(true);
    expect(await pending).toBe(true);
    expect(post).toHaveBeenCalledWith('/api/games/untrack-bulk', { ids: ['one', 'two'] });
  });

  it('does nothing on empty or cancelled selections', async () => {
    const post = vi.spyOn(api, 'post');
    expect(await confirmUntrack([])).toBe(false);
    const pending = confirmUntrack(['one']);
    answerConfirm(false);
    expect(await pending).toBe(false);
    expect(post).not.toHaveBeenCalled();
  });

  it('keeps the selection open on partial success or request failure', async () => {
    vi.spyOn(api, 'post').mockResolvedValueOnce({ untracked: 1 }).mockRejectedValueOnce(new Error('offline'));
    for (let i = 0; i < 2; i++) {
      const pending = confirmUntrack(['one', 'two']);
      answerConfirm(true);
      expect(await pending).toBe(false);
      expect(get(toasts).at(-1).kind).toBe('error');
    }
  });
});
