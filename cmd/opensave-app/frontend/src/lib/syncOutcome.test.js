import { describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import { applyMessage, deviceHistory, recordSync, syncActivity, toasts } from './stores.js';
import { syncResult, syncGames, peerRequiringSavePath } from './syncOutcome.js';

describe('peerRequiringSavePath', () => {
  it('identifies the device that needs its save folder set', () => {
    expect(peerRequiringSavePath({ results: {
      ready: { status: 'updated', peerName: 'Desktop' },
      guest: { status: 'path_mapping_required', peerName: 'Windows VM' }
    } })).toBe('Windows VM');
  });

  it('uses the peer id when no name is available', () => {
    expect(peerRequiringSavePath({ results: {
      guest: { status: 'path_mapping_required' }
    } })).toBe('guest');
  });

  it('does not mistake a completed sync or unrelated error for a path choice', () => {
    expect(peerRequiringSavePath({ results: {
      ready: { status: 'in_sync' }, failed: { status: 'error' }
    } })).toBe('');
    expect(peerRequiringSavePath(null)).toBe('');
  });
});

it('counts queued requests, errors and mixed peer results independently', async () => {
  const rows = {};
  const ids = ['updated', 'error', 'queued', 'conflict', 'triggered_peer_pull', 'throw'];
  const totals = await syncGames(ids, async status => {
    if (status === 'throw') throw new Error('offline');
    if (status === 'queued') return { queued: true };
    return { results: { first: { status }, second: { status:'in_sync' } } };
  }, (id,row) => rows[id] = row.status);
  expect(totals).toEqual({ done:1, pending:2, failed:3 });
  expect(rows.conflict).toBe('conflict');
  expect(syncResult({ results:{} }).status).toBe('offline');
  expect(syncResult({ results:{ p:{ status:'path_mapping_required' } } })).toEqual({status:'mapping', peer:'p'});
  expect(syncResult({ results:{ p:{ status:'unknown' } } }).status).toBe('failed');
});

it('keeps a new sync result visible for its full display time', () => {
  vi.useFakeTimers();
  try {
    const data = { gameId: 'retry', data: {} };
    applyMessage({ type: 'sync-complete', data });
    vi.advanceTimersByTime(1000);
    applyMessage({ type: 'sync-start', data });
    vi.advanceTimersByTime(1000);
    expect(get(syncActivity).retry?.state).toBe('running');
    applyMessage({ type: 'sync-complete', data });
    vi.advanceTimersByTime(2000);
    expect(get(syncActivity).retry?.state).toBe('done');
    vi.advanceTimersByTime(2000);
    expect(get(syncActivity).retry).toBeUndefined();
  } finally {
    syncActivity.set({});
    vi.useRealTimers();
  }
});

it('keeps bounded device history and omits raw transport errors', () => {
  deviceHistory.set([]);
  for (let i = 0; i < 110; i++) recordSync('g' + i, { status:'done' });
  applyMessage({ type:'sync-start', data:{ gameId:'demo', data:{} } });
  applyMessage({ type:'sync-error', data:{ gameId:'demo', data:{ error:'synthetic-private-path' } } });
  expect(get(deviceHistory)).toHaveLength(100);
  expect(get(deviceHistory)[0]).toMatchObject({ gameId:'demo', status:'failed' });
  expect(JSON.stringify([get(deviceHistory), get(toasts)])).not.toContain('synthetic-private-path');
  applyMessage({ type:'sync-complete', data:{ gameId:'demo', data:{} } });
  expect(get(deviceHistory)[0].status).toBe('done');
});
