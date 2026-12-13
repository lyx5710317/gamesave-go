// REST + WebSocket client for the embedded OpenSave daemon.

import { PRODUCT_NAME } from './branding.js';

let baseURL = '';

/** Resolve the daemon address from the Wails-bound Go method. */
export async function initApi() {
  // In `wails dev` / browser the binding may be absent — fall back to the
  // default daemon port.
  try {
    const info = await window.go.main.App.DaemonAddr();
    if (info.error) throw new Error(info.error);
    baseURL = `http://${info.addr}`;
  } catch (e) {
    if (e.message && !String(e.message).includes('undefined')) throw e;
    baseURL = 'http://127.0.0.1:8383';
  }

  // Prove the API is reachable from THIS webview before declaring the app
  // ready. Without this, a blocked/broken local connection renders the
  // whole UI as endless "Loading…" panels and "Failed to fetch" toasts
  // with no explanation.
  let lastErr;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      await request('GET', '/api/status');
      return baseURL;
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 700));
    }
  }
  throw new Error(
    `The window can't reach ${PRODUCT_NAME}'s background service at ${baseURL} (${lastErr?.message ?? 'no response'}). ` +
      `This is usually another program blocking local connections (firewall/antivirus), or a leftover ${PRODUCT_NAME} process still running — ` +
      `check the system tray and Task Manager, then hit Retry.`
  );
}

async function request(method, path, body) {
  const opts = { method, headers: {} };
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(baseURL + path, opts);
  const data = res.status === 204 ? {} : await res.json().catch(() => {
    if (res.ok) throw new Error(`${method} ${path} returned invalid JSON`);
    return null;
  });
  if (!res.ok) {
    const error = new Error(data?.error || `${method} ${path} failed (${res.status})`);
    error.status = res.status;
    if (typeof data?.code === 'string' && /^[a-z][a-z0-9_]{0,63}$/.test(data.code)) {
      error.code = data.code;
    }
    throw error;
  }
  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body ?? {}),
  patch: (path, body) => request('PATCH', path, body),
  del: (path) => request('DELETE', path)
};

/**
 * Cover-art URL served through the local daemon proxy (which caches and has
 * reliable internet), instead of hotlinking Steam's CDN from the webview.
 * Returns '' when there's no App ID. `portrait` fetches the tall library art.
 */
export function coverURL(appId, portrait = false) {
  if (!appId) return '';
  return `${baseURL}/api/cover?appId=${encodeURIComponent(appId)}${portrait ? '&portrait=1' : ''}`;
}

/** Best cover for a tracked game: a user's custom URL wins; otherwise the
 *  proxied Steam art for its App ID. */
export function gameCover(game, portrait = false) {
  const custom = game?.coverUrl;
  if (custom && !custom.includes('steamstatic.com')) return custom;
  return coverURL(game?.appId, portrait);
}

/** Open the live-update WebSocket; onMessage receives {type, data}. */
export function connectWS(onMessage, onState) {
  let ws = null;
  let closed = false;

  const connect = () => {
    ws = new WebSocket(baseURL.replace('http', 'ws') + '/ws');
    ws.onopen = () => onState?.(true);
    ws.onmessage = (ev) => {
      try {
        onMessage(JSON.parse(ev.data));
      } catch {}
    };
    ws.onclose = () => {
      onState?.(false);
      if (!closed) setTimeout(connect, 2000);
    };
  };
  connect();

  return () => {
    closed = true;
    ws?.close();
  };
}

// ── Native bridges (no-ops outside Wails) ─────────────────────────────

const app = () => window.go?.main?.App;

// Fallback metadata for `wails dev` / browser preview where the Go binding
// is absent.
//
// The version is deliberately not a number. It used to say 2.0.0 and was
// "kept loosely in sync" with AppInfo(), which meant three releases later a
// dev build still announced itself as 2.0.0 — a plausible number, so believed.
// "dev" cannot go stale and cannot be mistaken for a release.
const FALLBACK_INFO = {
  name: PRODUCT_NAME,
  version: 'dev',
  tagline: 'Local-first game save backup and sync',
  license: 'MIT',
  copyright: '© 2026 Siva Prakash, OpenSave contributors & GameSave Go contributors',
  tech: 'Go + Wails'
};

export const native = {
  appInfo: () => app()?.AppInfo?.() ?? Promise.resolve(FALLBACK_INFO),
  checkUpdate: () => app()?.CheckForUpdate?.() ?? Promise.resolve({ available: false }),
  changelog: () => app()?.Changelog?.() ?? Promise.resolve(''),
  changelogReleases: () => app()?.ChangelogReleases?.() ?? Promise.resolve([]),
  whatsNew: () => app()?.WhatsNew?.() ?? Promise.resolve([]),
  updateGreeting: () => app()?.UpdateGreeting?.() ?? Promise.resolve({}),
  installFromUrl: (url) => app()?.InstallUpdateFromURL?.(url) ?? Promise.resolve('not available in browser preview'),
  setTrayLocale: (language) => app()?.SetTrayLocale?.(language) ?? Promise.resolve(),
  selectDirectory: (title) => app()?.SelectDirectory(title ?? '') ?? Promise.resolve(''),
  // Reveals a folder in the system file manager. Resolves to '' on success,
  // or a message explaining why it couldn't be opened.
  openFolder: (path) => app()?.OpenFolder(path) ?? Promise.resolve(''),
  selectSaveSource: (title) => app()?.SelectSaveSource(title ?? '') ?? Promise.resolve(''),
  selectFile: (title) => app()?.SelectFile(title ?? '') ?? Promise.resolve(''),
  selectBackupFile: (title) => app()?.SelectBackupFile(title ?? '') ?? Promise.resolve(''),
  selectSaveFile: (title, name) => app()?.SelectSaveFile(title ?? '', name ?? '') ?? Promise.resolve(''),
  openExternal: (url) => app()?.OpenExternal(url),
  minimise: () => app()?.WindowMinimise(),
  toggleMaximise: () => app()?.WindowToggleMaximise(),
  close: () => app()?.WindowClose(),
  showWindow: () => app()?.ShowWindow(),
  isWails: () => !!app()
};
