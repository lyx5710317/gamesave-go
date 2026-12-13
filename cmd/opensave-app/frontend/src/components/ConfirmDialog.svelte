<script>
  import { confirmRequest, answerConfirm } from '../lib/stores.js';
  import { backdropClose } from '../lib/backdrop.js';
  import { t } from '../lib/i18n.js';

  // Native modality keeps focus inside. Enter activates only the focused button.
  function show(node) {
    node.showModal();
    node.querySelector($confirmRequest.danger ? '.cancel' : '.primary').focus();
    return { destroy: () => node.close() };
  }

  function cancel() {
    answerConfirm(false);
  }
</script>

{#if $confirmRequest}
  <dialog class="backdrop" role="alertdialog" aria-label={$confirmRequest.title ?? $t('dialog.title')}
    use:show use:backdropClose={cancel} on:cancel|preventDefault={cancel}>
    <div class="modal card">
      <h3>{$confirmRequest.title ?? $t('dialog.title')}</h3>
      <p class="message">{$confirmRequest.message}</p>
      <div class="actions">
        <button class="btn cancel" on:click={cancel}>{$confirmRequest.cancelText ?? $t('dialog.cancel')}</button>
        {#if $confirmRequest.secondaryText}
          <button class="btn" on:click={() => answerConfirm('secondary')}>{$confirmRequest.secondaryText}</button>
        {/if}
        <button
          class="btn primary"
          class:danger={$confirmRequest.danger}
          on:click={() => answerConfirm(true)}
        >
          {$confirmRequest.confirmText ?? $t('dialog.confirm')}
        </button>
      </div>
    </div>
  </dialog>
{/if}

<style>
  .backdrop {
    width: 100%;
    height: 100%;
    max-width: none;
    max-height: none;
    margin: 0;
    border: 0;
    color: var(--text);
    position: fixed;
    inset: 0;
    background: var(--scrim);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 96; /* above the conflict modal (90) — confirms are always the top question */
    padding: 32px;
  }
  .backdrop::backdrop { background: transparent; }
  .modal {
    max-height: 100%;
    overflow: auto;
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
    white-space: pre-line;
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
