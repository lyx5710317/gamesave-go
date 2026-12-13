import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, gameCover, native } from './api.js';

afterEach(() => vi.unstubAllGlobals());

describe('library artwork', () => {
  it('uses the cached header by default and requests a poster in Covers', () => {
    const game = { appId: '42', coverUrl: 'https://cdn.cloudflare.steamstatic.com/steam/apps/42/header.jpg' };
    expect(gameCover(game)).toBe('/api/cover?appId=42');
    expect(gameCover(game, true)).toBe('/api/cover?appId=42&portrait=1');
  });

  it('prefers custom art in both layouts, including games without an App ID', () => {
    const custom = 'https://example.test/art.jpg';
    expect(gameCover({ appId: '42', coverUrl: custom })).toBe(custom);
    expect(gameCover({ appId: '42', coverUrl: custom }, true)).toBe(custom);
    expect(gameCover({ coverUrl: custom }, true)).toBe(custom);
  });

  it('leaves missing artwork to the title placeholder', () => {
    expect(gameCover({})).toBe('');
    expect(gameCover({}, true)).toBe('');
  });
});

describe('daemon HTTP responses', () => {
  it('uses the unrestricted save picker separately from the program picker', async () => {
    const SelectSaveSource = vi.fn(async () => 'fixture.sav');
    const SelectFile = vi.fn();
    vi.stubGlobal('window', { go: { main: { App: { SelectSaveSource, SelectFile } } } });
    expect(await native.selectSaveSource('Save')).toBe('fixture.sav');
    expect(SelectFile).not.toHaveBeenCalled();
  });

  it('rejects a successful HTTP status with a malformed body', async () => {
    vi.stubGlobal('fetch', async () => new Response('{"success":'));
    await expect(api.post('/fixture', {})).rejects.toThrow('invalid JSON');
  });

  it('preserves the status error when the daemon returns a null body', async () => {
    vi.stubGlobal('fetch', async () => new Response('null', { status: 500 }));
    await expect(api.get('/fixture')).rejects.toThrow('GET /fixture failed (500)');
  });

  it('preserves an application error and its code', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ error: 'unsafe save', code: 'restore_safety' }, { status: 409 }));
    await expect(api.get('/fixture')).rejects.toMatchObject({ message: 'unsafe save', code: 'restore_safety' });
  });
});
