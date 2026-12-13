<script>
  export let label;
  export let primary = false;
  let trigger;
  let open = false;
  let above = false;

  function toggle() {
    const rect = trigger.getBoundingClientRect();
    above = rect.bottom + 170 > window.innerHeight && rect.top > 170;
    open = !open;
  }

  function dismiss(node) {
    const outside = event => {
      if (!node.contains(event.target) && !trigger.contains(event.target)) open = false;
    };
    const escape = event => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        open = false;
        trigger.focus();
      }
    };
    const select = event => {
      if (event.target.closest('button')) open = false;
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape, true);
    node.addEventListener('click', select);
    return { destroy() {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape, true);
      node.removeEventListener('click', select);
    }};
  }
</script>

<div class="actions">
  <button bind:this={trigger} class="btn" class:primary class:small={!primary} title={label} aria-label={label} aria-expanded={open} on:click={toggle}>
    {#if primary}
      <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 8h12M8 2v12"/></svg>
      {label}
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>
    {:else}
      <svg width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="2" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="14" cy="8" r="1.5"/></svg>
    {/if}
  </button>
  {#if open}
    <div class="menu" class:above use:dismiss><slot /></div>
  {/if}
</div>

<style>
  .actions { position: relative; display: flex; }
  .menu {
    position: absolute;
    z-index: 12;
    right: 0;
    top: calc(100% + 6px);
    min-width: 156px;
    width: max-content;
    background: var(--bg-raised);
    border: 1px solid var(--border-strong);
    border-radius: 12px;
    padding: 5px;
    box-shadow: 0 8px 24px var(--shadow);
  }
  .above { top: auto; bottom: calc(100% + 6px); }
  .menu :global(.btn) {
    display: flex;
    justify-content: flex-start;
    width: 100%;
    background: transparent;
    border: none;
  }
  .menu :global(.btn:hover) { background: var(--bg-hover); }
</style>
