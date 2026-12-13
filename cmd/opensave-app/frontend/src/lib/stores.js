// Central app state, fed by the daemon's init dump + live WS updates.
import { writable, derived, get } from 'svelte/store';
import { libraryGames } from './navigation.js';
import { t } from './i18n.js';

export const view = writable({ name: 'home', params: {} });
export const settings = writable(null);
export const games = writable({});
export const peers = writable({});
export const discoveredPeers = writable([]);
export const pairingRequests = writable([]);
export const wanRoom = writable(null);
export const conflicts = writable({});
// Divergences in a game's EXTRA save locations, as a list: one game can
// have several folders disagreeing at once, so this cannot be keyed by
// game id the way whole-game conflicts are.
export const locationConflicts = writable([]);
export const logEntries = writable([]);
export const wsConnected = writable(false);
export const syncActivity = writable({}); // gameId -> {state, peerName, percentage, ...}

// Self-healing for the sync indicator: terminal events (sync-complete /
// sync-error) travel fire-and-forget, so a dropped one would leave a game
// showing "syncing… 0%" forever. Sweep entries that stopped receiving
// events — the backend's retry loop handles the actual re-sync.
const SYNC_STALE_MS = 3 * 60 * 1000; // no progress for 3 min = stalled
const SYNC_ERROR_LINGER_MS = 30 * 1000;
setInterval(() => {
  syncActivity.update((s) => {
    const now = Date.now();
    let changed = false;
    const copy = { ...s };
    for (const [gameId, entry] of Object.entries(copy)) {
      const age = now - (entry.at ?? 0);
      if (entry.state === 'running' && age > SYNC_STALE_MS) {
        delete copy[gameId];
        changed = true;
        recordSync(gameId, { status: 'failed' });
        toast(get(t)('sync.stalled', {name: get(games)[gameId]?.name ?? get(t)('activity.unknown')}), 'error');
      } else if ((entry.state === 'error' || entry.state === 'done') && age > SYNC_ERROR_LINGER_MS) {
        delete copy[gameId];
        changed = true;
      }
    }
    return changed ? copy : s;
  });
}, 30 * 1000);
export const toasts = writable([]);
export const cloudAuthEvent = writable(null); // {success, userEmail?, error?} from the OAuth callback
export const cloudUploadEvent = writable(null); // {gameId, done, total, current, complete} while sync-local runs
export const backupProgressEvent = writable(null); // {op, done, total, current, complete} while an .sscb export/import runs
export const conflictResolution = writable(null); // {gameId, resolution, branchName?, error?} when a background resolution finishes
export const appUpdate = writable(null); // {state: downloading|installing|restarting|error, percentage, error} during self-update
export const showAbout = writable(false); // About dialog visibility (shared so any surface can open it)
export const aboutChangelogOpen = writable(false); // open About with the changelog pre-expanded

export const gameList = derived(games, ($games) =>
  Object.values($games).sort((a, b) => a.name.localeCompare(b.name))
);

export const search = writable('');
export const sortOrder = writable('name');
export const library = derived([gameList, search, sortOrder], ([list, query, order]) => libraryGames(list, query, order));

export const deviceHistory = writable([]);
export const batchBusy = writable(false);
export function recordSync(gameId, result) {
  const row = { gameId, ...result, at: Date.now() };
  deviceHistory.update(items => [row, ...items.slice(0, 99)]);
}

export const conflictCount = derived(conflicts, ($c) => Object.keys($c).length);

let leaveGuard;
export function guardNavigation(check) {
  leaveGuard = check;
  return () => { if (leaveGuard === check) leaveGuard = null; };
}

export async function navigate(name, params = {}) {
  const current = get(view);
  if (get(confirmRequest)) return;
  if (current.name === name && name !== 'home' && name !== 'game') return;
  if (leaveGuard && !(await leaveGuard())) return;
  if (get(view) !== current) return;
  view.set({ name, params });
}

export async function reviewChanges(save) {
  const tr = get(t);
  const choice = await askConfirm(tr('edit.unsaved'), {
    title: tr('edit.title'), cancelText: tr('edit.stay'),
    secondaryText: tr('edit.discard'), confirmText: tr('edit.saveLeave')
  });
  if (choice === 'secondary') return true;
  return choice === true && await save();
}

// In-app confirmation dialog (replaces window.confirm, which renders as
// the bare WebView2 browser popup — jarringly non-native to the app).
// Usage: if (await askConfirm('Unpair "Laptop"?', { danger: true })) { … }
export const confirmRequest = writable(null); // {title, message, confirmText, cancelText, danger, resolve}
export function askConfirm(message, opts = {}) {
  return new Promise((resolve) => {
    if (get(confirmRequest)) return resolve(false);
    confirmRequest.set({
      secondaryText: opts.secondaryText,
      // Resolve omitted labels in the dialog's active language, including
      // language changes while it is open. Keep explicit caller labels.
      title: opts.title ?? null,
      message,
      confirmText: opts.confirmText ?? null,
      cancelText: opts.cancelText ?? null,
      danger: opts.danger ?? false,
      resolve
    });
  });
}
export function answerConfirm(result) {
  const req = get(confirmRequest);
  confirmRequest.set(null);
  req?.resolve(result);
}

let toastId = 0;
export function toast(message, kind = 'info') {
  const id = ++toastId;
  toasts.update((t) => [...t, { id, message, kind }]);
  // Errors stay long enough to actually read the reason.
  const ttl = kind === 'error' ? 9000 : 4200;
  setTimeout(() => toasts.update((t) => t.filter((x) => x.id !== id)), ttl);
}

// Turn a raw sync error into a plain-language reason.
function friendlySyncError(raw) {
  if (!raw) return '';
  const m = String(raw).toLowerCase();
  if (m.includes('no space') || m.includes('not enough space') || m.includes('enospc') || m.includes('disk full'))
    return get(t)('sync.storage');
  if (m.includes('permission') || m.includes('access is denied') || m.includes('eacces'))
    return get(t)('sync.permission');
  if (m.includes('timeout') || m.includes('connection') || m.includes('reset') || m.includes('eof') || m.includes('refused'))
    return get(t)('sync.connection');
  return '';
}

function reportResolution(data, name) {
  const tr = get(t);
  if (data.error) {
    toast(tr('sync.resolveFailed', { name, reason: friendlySyncError(data.error) }), 'error');
    return;
  }
  const key = data.resolution === 'merge-branch' ? 'sync.both' :
    data.resolution === 'keep-remote' ? 'sync.remote' : 'sync.local';
  toast(tr(key, { name, branch: data.branchName }), 'success');
}

/** Apply one WS message to the stores. */
export function applyMessage(msg) {
  const { type, data } = msg;
  switch (type) {
    case 'init':
      settings.set(data.settings ?? null);
      games.set(data.games ?? {});
      applyPeersPayload(data, true);
      logEntries.set(data.logHistory ?? []);
      break;
    case 'games-update':
      games.set(data ?? {});
      break;
    case 'peers-update':
      applyPeersPayload(data ?? {});
      break;
    case 'log':
      logEntries.update((l) => [...l.slice(-199), data]);
      break;
    case 'sync-start':
      recordSync(data.gameId, { status: 'running', peer: data.data?.peerName });
      syncActivity.update((s) => ({ ...s, [data.gameId]: { state: 'running', at: Date.now(), ...data.data } }));
      break;
    case 'sync-progress':
      syncActivity.update((s) => ({ ...s, [data.gameId]: { state: 'running', at: Date.now(), ...data.data } }));
      break;
    case 'sync-complete': {
      recordSync(data.gameId, { status: 'done', peer: data.data?.peerName });
      const completed = { state: 'done', at: Date.now(), ...data.data };
      syncActivity.update((s) => ({ ...s, [data.gameId]: completed }));
      setTimeout(
        () =>
          syncActivity.update((s) => {
            if (s[data.gameId] !== completed) return s;
            const copy = { ...s };
            delete copy[data.gameId];
            return copy;
          }),
        4000
      );
      break;
    }
    case 'sync-error': {
      recordSync(data.gameId, { status: 'failed', peer: data.data?.peerName });
      syncActivity.update((s) => ({ ...s, [data.gameId]: { state: 'error', at: Date.now(), ...data.data } }));
      const gameName = get(games)[data.gameId]?.name ?? get(t)('activity.unknown');
      const reason = friendlySyncError(data.data?.error);
      // Every failed sync is queued for automatic retry — reassure the user
      // they don't need to manually re-sync. The retry loop re-fails every
      // ~20s while the cause persists, so rate-limit the toast per game.
      const now = Date.now();
      if (now - (lastSyncErrorToast[data.gameId] ?? 0) > 60_000) {
        lastSyncErrorToast[data.gameId] = now;
        toast(get(t)('sync.autoRetry', { name: gameName, reason }), 'error');
      }
      break;
    }
    case 'conflict-resolved': {
      reportResolution(data, get(games)[data.gameId]?.name ?? get(t)('activity.unknown'));
      conflictResolution.set(data ?? null);
      break;
    }
    case 'location-conflict-resolved': {
      const game = get(games)[data.gameId]?.name ?? get(t)('activity.unknown');
      reportResolution(data, game + ' · ' + data.root);
      break;
    }
    case 'cloud-auth':
      cloudAuthEvent.set(data ?? null);
      break;
    case 'cloud-upload':
      cloudUploadEvent.set(data ?? null);
      break;
    case 'backup-progress':
      backupProgressEvent.set(data ?? null);
      break;
    case 'app-update':
      appUpdate.set(data ?? null);
      if (data?.state === 'error') {
        toast(get(t)('app.updateFailed', { error: data.error ?? '' }), 'error');
        setTimeout(() => appUpdate.set(null), 500);
      }
      break;
  }
}

const lastSyncErrorToast = {}; // gameId -> ms timestamp of last error toast

let wasWanConnected = false;

function applyPeersPayload(data, isInit = false) {
  if (data.peers !== undefined) peers.set(data.peers ?? {});
  if (data.discoveredPeers !== undefined) discoveredPeers.set(data.discoveredPeers ?? []);
  if (data.pairingRequests !== undefined) pairingRequests.set(data.pairingRequests ?? []);
  if (data.wanRoom !== undefined) {
    const room = data.wanRoom ?? null;
    wanRoom.set(room);
    // Toast the moment a relay connection is established — but not on the
    // initial state dump at app launch (already-connected is not news).
    const connected = !!room?.connected;
    if (connected && !wasWanConnected && !isInit) {
      toast(get(t)('sync.joined', { code: room.roomCode }), 'success');
    }
    wasWanConnected = connected;
  }
  if (data.conflicts !== undefined) conflicts.set(data.conflicts ?? {});
  if (data.locationConflicts !== undefined) locationConflicts.set(data.locationConflicts ?? []);
}
