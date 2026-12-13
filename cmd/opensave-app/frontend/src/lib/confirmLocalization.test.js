import { afterEach, describe, expect, it } from 'vitest';
import { get } from 'svelte/store';
import { readFileSync } from 'node:fs';
import { guardNavigation, reviewChanges, view, navigate, askConfirm, answerConfirm, confirmRequest } from './stores.js';
import { locale, t, translate } from './i18n.js';

const initialLocale = get(locale);
afterEach(() => {
  answerConfirm(false);
  locale.set(initialLocale);
});

describe('shared confirmation localization', () => {
  it('keeps the active dialog when another operation asks for confirmation', async () => {
    const original = askConfirm('keep', { danger: true });
    expect(await askConfirm('second')).toBe(false);
    expect(get(confirmRequest).message).toBe('keep');
    answerConfirm(false);
    expect(await original).toBe(false);
  });

  it.each([[false, true, false], [true, false, false], ['secondary', false, true], [true, true, true]])(
    'guards drafts for choice %s and save outcome %s', async (choice, saved, canLeave) => {
      view.set({ name: 'settings', params: {} });
      let attempts = 0;
      const remove = guardNavigation(() => reviewChanges(() => { attempts++; return saved; }));
      try {
        const move = navigate('cloud');
        answerConfirm(choice);
        await move;
        expect(get(view).name).toBe(canLeave ? 'cloud' : 'settings');
        expect(attempts).toBe(choice === true ? 1 : 0);
      } finally { remove(); }
    }
  );

  it('leaves omitted labels to the reactive dialog instead of English defaults', async () => {
    locale.set('zh-CN');
    const result = askConfirm('test');
    const request = get(confirmRequest);
    expect(request.title).toBeNull();
    expect(request.confirmText).toBeNull();
    expect(request.cancelText).toBeNull();
    answerConfirm(false);
    expect(await result).toBe(false);
  });

  it('retains caller-supplied titles, actions and alternative cancellation labels', async () => {
    const result = askConfirm('test', { title: '验证', confirmText: '验证', cancelText: '保留云端', danger: true });
    expect(get(confirmRequest)).toMatchObject({ title: '验证', confirmText: '验证', cancelText: '保留云端', danger: true });
    answerConfirm(true);
    expect(await result).toBe(true);
  });

  it('provides complete defaults in both languages and reads the active language', () => {
    for (const language of ['en', 'zh-CN']) {
      for (const key of ['dialog.title', 'dialog.confirm', 'dialog.cancel']) {
        expect(translate(language, key)).not.toBe(key);
      }
    }
    locale.set('zh-CN');
    expect(get(t)('dialog.cancel')).toBe('取消');
    locale.set('en');
    expect(get(t)('dialog.cancel')).toBe('Cancel');
  });

  it('leaves Enter to the focused native button and starts dangerous actions on cancel', () => {
    const dialog = readFileSync(new URL('../components/ConfirmDialog.svelte', import.meta.url), 'utf8');
    expect(dialog).toContain('node.showModal()');
    expect(dialog).toContain("danger ? '.cancel' : '.primary'");
    expect(dialog).not.toMatch(/on:keydown|key === 'Enter'/);
  });

  it('isolates each game screen and stops failed untracking before cloud cleanup', () => {
    const app = readFileSync(new URL('../App.svelte', import.meta.url), 'utf8');
    const game = readFileSync(new URL('../views/GameDetail.svelte', import.meta.url), 'utf8');
    expect(app).toContain("{#key $view.name === 'game' ? $view.params.gameId");
    expect(game).toMatch(/if \(!await run\(\$t\('game.untracked'\).*\) return;/);
    expect(game).toContain('{:else if cloudFailed}');
  });

  it('previews cleanup without saving the settings form', () => {
    const settings = readFileSync(new URL('../views/Settings.svelte', import.meta.url), 'utf8');
    const cleanup = settings.slice(settings.indexOf('async function cleanUpSnapshots'), settings.indexOf('$: if ($settings'));
    expect(cleanup).not.toContain("post('/api/settings'");
    expect(cleanup).toMatch(/prune-preview[\s\S]*if \(!await askConfirm[\s\S]*preview: plan.preview/);
  });

  it('uses translated defaults for shared verification and password-removal dialogs', () => {
    const dialog = readFileSync(new URL('../components/ConfirmDialog.svelte', import.meta.url), 'utf8');
    expect(dialog).toContain("$confirmRequest.title ?? $t('dialog.title')");
    expect(dialog).toContain("$confirmRequest.confirmText ?? $t('dialog.confirm')");
    expect(dialog).toContain("$confirmRequest.cancelText ?? $t('dialog.cancel')");
    const cloud = readFileSync(new URL('../views/CloudBackup.svelte', import.meta.url), 'utf8');
    expect(cloud).toContain("askConfirm($t('cloud.verify.confirm')");
    expect(cloud).toContain("askConfirm($t('cloud.jianguoyun.disconnectConfirm')");
  });
});
