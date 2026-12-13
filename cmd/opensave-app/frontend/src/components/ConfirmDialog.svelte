<script>
  import { confirmRequest, answerConfirm } from '../lib/stores.js';
  import { backdropClose } from '../lib/backdrop.js';
  import { t } from '../lib/i18n.js';

  let confirmBtn;

  // Focus the primary action as soon as the dialog appears so Enter/Escape
  // work immediately, like a native dialog would.
  $: if ($confirmRequest && confirmBtn) confirmBtn.focus();

  function onKeydown(e) {
    if (!$confirmRequest) return;
    if (e.key === 'Escape') answerConfirm(false);
    if (e.key === 'Enter') answerConfirm(true);
  }
</script>

<svelte:window on:keydown={onKeydown} />

{#if $confirmRequest}
  <div class="backdrop" use:backdropClose={() => answerConfirm(false)} role="presentation">
    <div class="modal card" role="alertdialog" aria-modal="true" aria-label={$confirmRequest.title ?? $t('dialog.title')}>
      <h3>{$confirmRequest.title ?? $t('dialog.title')}</h3>
      <p class="message">{$confirmRequest.message}</p>
      <div class="actions">
        <button class="btn" on:click={() => answerConfirm(false)}>{$confirmRequest.cancelText ?? $t('dialog.cancel')}</button>
        <button
          class="btn primary"
          class:danger={$confirmRequest.danger}
          bind:this={confirmBtn}
          on:click={() => answerConfirm(true)}
        >
          {$confirmRequest.confirmText ?? $t('dialog.confirm')}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: var(--scrim);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 96; /* above the conflict modal (90) — confirms are always the top question */
    padding: 32px;
  }
  .modal {
    width: min(440px, 100%);
    background: var(--bg-raised);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    padding: 22px 24px 20px;
    box-shadow: 0 18px 50px var(--shadow);
  }
  h3 {
    margin: 0 0 10px;
    font-size: 1.05rem;
  }
  .message {
    color: var(--text-dim);
    font-size: 0.92rem;
    line-height: 1.5;
    margin: 0 0 18px;
    word-break: break-word;
  }
  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
  }
  .btn.danger {
    color: var(--on-danger);
    background: var(--danger-fill);
    border-color: var(--danger-fill);
  }
  .btn.danger:hover {
    background: var(--danger-fill-hover);
  }
</style>
