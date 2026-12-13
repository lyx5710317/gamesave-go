<script>
  import { native } from '../lib/api.js';
  import { PRODUCT_NAME } from '../lib/branding.js';
  import logoUrl from '../assets/logo.png';
  import { t } from '../lib/i18n.js';
  import { theme } from '../lib/theme.js';

  $: themeLabel = $t($theme === 'dark' ? 'titlebar.switchLight' : 'titlebar.switchDark');
</script>

<div class="titlebar" role="banner" style="--wails-draggable: drag" on:dblclick={() => native.toggleMaximise()}>
  <div class="brand">
    <img class="logo" src={logoUrl} alt="" draggable="false" />
    <span class="title">{PRODUCT_NAME}</span>
  </div>
  <div class="controls" style="--wails-draggable: no-drag">
    <button
      type="button"
      class="theme-switch"
      aria-label={themeLabel}
      title={themeLabel}
      on:dblclick|stopPropagation
      on:click={() => theme.set($theme === 'dark' ? 'light' : 'dark')}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        {#if $theme === 'dark'}
          <circle cx="12" cy="12" r="4"/>
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>
        {:else}
          <path d="M20.8 14.3A9 9 0 0 1 9.7 3.2a9 9 0 1 0 11.1 11.1Z"/>
        {/if}
      </svg>
    </button>
    <button on:click={() => native.minimise()} title={$t('titlebar.minimise')} aria-label={$t('titlebar.minimise')}>
      <svg width="10" height="10" viewBox="0 0 10 10"><line x1="1" y1="5.5" x2="9" y2="5.5" stroke="currentColor" stroke-width="1.2"/></svg>
    </button>
    <button on:click={() => native.toggleMaximise()} title={$t('titlebar.maximise')} aria-label={$t('titlebar.maximise')}>
      <svg width="10" height="10" viewBox="0 0 10 10"><rect x="1.5" y="1.5" width="7" height="7" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>
    </button>
    <button class="close" on:click={() => native.close()} title={$t('common.close')} aria-label={$t('common.close')}>
      <svg width="10" height="10" viewBox="0 0 10 10"><path d="M1.5 1.5 L8.5 8.5 M8.5 1.5 L1.5 8.5" stroke="currentColor" stroke-width="1.2"/></svg>
    </button>
  </div>
</div>

<style>
  .titlebar {
    height: var(--titlebar-h);
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: var(--bg-sidebar);
    border-bottom: 1px solid var(--border);
    padding-left: 10px;
    flex-shrink: 0;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .logo {
    width: 18px;
    height: 18px;
    border-radius: 5px;
  }
  .title {
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--text-dim);
    letter-spacing: 0.02em;
  }
  .controls {
    display: flex;
    height: 100%;
  }
  .controls button {
    width: 44px;
    height: 100%;
    border: none;
    background: transparent;
    color: var(--text-dim);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .controls button:hover {
    background: var(--bg-hover);
    color: var(--text);
  }
  .controls button.theme-switch:hover {
    background: var(--accent-soft);
    color: var(--accent);
  }
  .controls button:focus-visible {
    outline-offset: -3px;
  }
  .controls button.close:hover {
    background: var(--danger-fill);
    color: var(--on-danger);
  }
</style>
