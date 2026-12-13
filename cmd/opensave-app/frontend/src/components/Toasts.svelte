<script>
  import { toasts } from '../lib/stores.js';
</script>

<div class="toasts" role="status" aria-live="polite">
  {#each $toasts as t (t.id)}
    <div class="toast {t.kind}">{t.message}</div>
  {/each}
</div>

<style>
  .toasts {
    position: fixed;
    bottom: 40px;
    pointer-events: none;
    right: 20px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    z-index: 100;
  }
  .toast {
    padding: 11px 16px;
    background: var(--bg-raised);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius);
    font-size: 0.88rem;
    max-width: 380px;
    box-shadow: 0 6px 24px var(--shadow);
    animation: slide-in 0.18s ease-out;
  }
  .toast.success {
    border-color: var(--success-border);
  }
  .toast.error {
    border-color: var(--danger-border);
  }
  @keyframes slide-in {
    from {
      transform: translateX(30px);
      opacity: 0;
    }
    to {
      transform: none;
      opacity: 1;
    }
  }
</style>
