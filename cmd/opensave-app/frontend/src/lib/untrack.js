import { get } from 'svelte/store';
import { api } from './api.js';
import { t } from './i18n.js';
import { askConfirm, toast } from './stores.js';

// Freeze the exact selection before opening the dialog. A live library update
// can add a game while the user is deciding whether to reset tracking.
export async function confirmUntrack(selection, reset = false) {
  const ids = [...selection];
  const count = ids.length;
  if (!count) return false;
  const tr = get(t);
  if (!await askConfirm(tr(reset ? 'settings.reset.confirmMessage' : 'home.untrack.message', { count }), {
    title: tr(reset ? 'settings.reset.confirmTitle' : 'home.untrack.title'),
    confirmText: tr(reset ? 'settings.reset.confirmAction' : 'home.untrack.confirm', { count }),
    danger: true
  })) return false;

  try {
    const result = await api.post('/api/games/untrack-bulk', { ids });
    if (result?.untracked !== count) {
      toast(tr('home.untrack.partial', { done: result?.untracked ?? 0, count }), 'error');
      return false;
    }
    toast(tr(reset ? 'settings.reset.success' : 'home.untrack.success', { count }), 'success');
    return true;
  } catch {
    toast(tr('settings.error.reset'), 'error');
    return false;
  }
}
