import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { translate } from './i18n.js';
import { settingsChanges, libraryGames, snapshotDay, PRIMARY_NAV, SETTINGS_OWNED_VIEWS, primaryNavIsActive } from './navigation.js';

describe('Windows-first primary navigation', () => {
  it('focuses on the four everyday workflows in their intended order', () => {
    expect(PRIMARY_NAV.map((item) => item.id)).toEqual(['home', 'cloud', 'activity', 'settings']);
  });

  it('keeps device sync and the changelog out of the primary navigation', () => {
    const ids = PRIMARY_NAV.map((item) => item.id);
    expect(ids).not.toContain('devices');
    expect(ids).not.toContain('changelog');
    expect(SETTINGS_OWNED_VIEWS).toEqual(new Set(['settings', 'devices', 'changelog']));
  });

  it('keeps Settings highlighted while an advanced destination is open', () => {
    expect(primaryNavIsActive('devices', 'settings')).toBe(true);
    expect(primaryNavIsActive('changelog', 'settings')).toBe(true);
    expect(primaryNavIsActive('cloud', 'settings')).toBe(false);
    expect(primaryNavIsActive('cloud', 'cloud')).toBe(true);
  });

  it('keeps the library active in game details and groups all three add actions', () => {
    expect(primaryNavIsActive('game', 'home')).toBe(true);
    const home = readFileSync(new URL('../views/Home.svelte', import.meta.url), 'utf8');
    for (const key of ['home.addDevice', 'home.chooseFile', 'home.chooseFolder', 'home.autoScan']) {
      expect(home).toContain(key);
      expect(translate('zh-CN', key)).not.toBe(key);
    }
    expect(home).toContain('native.selectSaveSource');
    expect(home).toContain('for (const g of $library) libSelected.add(g.id)');
  });

  it('filters the library before sorting and finds the last backup across branches', () => {
    const games = [{ name:'A' }, { name:'Beta', branches: {
      main:{ snapshots:[{ timestamp:'2025-01-01' }] },
      other:{ snapshots:[{ timestamp:'2026-02-01' }] }
    }}];
    expect(libraryGames(games, '  bE ', 'name').map(g => g.name)).toEqual(['Beta']);
    expect(libraryGames(games, '', 'latest')[0]).toMatchObject({ name:'Beta', count:2, latest:Date.parse('2026-02-01') });
    expect(libraryGames(games, 'unknown', 'name')).toEqual([]);
    expect(snapshotDay('2025-12-31T23:59:55', new Date(2026, 0, 1))).toBe('yesterday');
    expect(snapshotDay('2026-01-01T09:00:00', new Date(2026, 0, 1))).toBe('today');
  });

  it('only submits changed fields and does not resend saved credentials', () => {
    const old = { deviceName:'test', cloudSync:{ enabled:true, password:'', headersConfigured:true } };
    expect(settingsChanges(old, { ...old, deviceName:'new' })).toEqual({deviceName:'new'});
    expect(settingsChanges(old, { ...old, cloudSync:{ ...old.cloudSync, enabled:false } })).toEqual({cloudSync:{enabled:false}});
    expect(settingsChanges(old, structuredClone(old))).toEqual({});
  });

  it('does not offer upstream sync-component builds as GameSave Go updates', () => {
    const devices = readFileSync(new URL('../views/Devices.svelte', import.meta.url), 'utf8');
    expect(devices).not.toContain('peer.hasNewerBuild');
    expect(devices).not.toContain('peer.appVersion');
    expect(devices).not.toContain('installFromPeer');
    expect(translate('zh-CN', 'settings.updates.source')).toContain('GameSave Go');
    expect(translate('en', 'settings.updates.source')).toContain('GameSave Go');
  });
});
