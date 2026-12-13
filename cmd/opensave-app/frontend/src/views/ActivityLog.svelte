<script>
  import { snapshotsOf } from '../lib/navigation.js';
  import { api } from '../lib/api.js';
  import { syncGames } from '../lib/syncOutcome.js';
  import { logEntries, games, gameList, navigate, toast, recordSync, deviceHistory, batchBusy } from '../lib/stores.js';
  import { locale, t } from '../lib/i18n.js';
  import CloudUploadActivity from '../components/CloudUploadActivity.svelte';

  export let params = {};
  let currentTab = params.tab ?? 'all';
  let limit = 30;
  $: localRows = $gameList.flatMap(game => snapshotsOf(game).map(s => ({ ...s, game })))
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

  async function retry(id) {
    if ($batchBusy || !$games[id]) return;
    $batchBusy = true;
    try {
      await syncGames([id], gameId => api.post(`/api/games/${gameId}/sync`), (gameId, result) => {
        recordSync(gameId, result);
        toast($t('sync.' + result.status, result), result.status === 'done' ? 'success' : result.status === 'pending' ? 'info' : 'error');
      });
    } finally { $batchBusy = false; }
  }

  const colors = { info: 'var(--text-dim)', warn: 'var(--warn)', error: 'var(--danger)', success: 'var(--success)' };
  const levelKeys = {
    info: 'activity.levels.info',
    warn: 'activity.levels.warn',
    error: 'activity.levels.error',
    success: 'activity.levels.success'
  };
  const fmtTime = (timestamp, language) => new Date(timestamp).toLocaleTimeString(language);

  // Stick to the bottom as new entries arrive. Implemented as an action
  // (node is a local, uninstrumented reference): assigning scrollTop on a
  // bind:this variable would $$invalidate it and loop the reactive flush
  // forever, freezing the app.
  function autoscroll(node, _count) {
    const toBottom = () => queueMicrotask(() => (node.scrollTop = node.scrollHeight));
    toBottom();
    return { update: toBottom };
  }
</script>

<div class="head">
  <h2 class="page-title">{$t('activity.title')}</h2>
  <div class="activity-tabs pill-tabs" role="group" aria-label={$t('activity.title')}>
    {#each ['all', 'local', 'cloud', 'devices', 'log'] as id}
      <button class:active={currentTab === id} aria-pressed={currentTab === id}
        on:click={() => currentTab = id}>{$t('activity.' + id)}</button>
    {/each}
  </div>
</div>

{#if currentTab === 'devices' || currentTab === 'all'}
  <section class="card events">
    <h3>{$t('activity.devices')}</h3>
    <p class="hint">{$t('activity.deviceHint')}</p>
    {#each $deviceHistory.slice(0, currentTab === 'all' ? 4 : 100) as row, index}
      <div class="event">
        <div>
          <strong>{$games[row.gameId]?.name ?? $t('activity.unknown')}</strong>
          <p class="hint">{new Date(row.at).toLocaleString($locale)}{row.peer ? ' · ' + row.peer : ''}</p>
        </div>
        <span class:failed={!['done','running','pending'].includes(row.status)}>{$t('sync.' + row.status, row)}</span>
        {#if $games[row.gameId] && ['failed','offline'].includes(row.status) && $deviceHistory.findIndex(r => r.gameId === row.gameId) === index}
          <button class="btn small" disabled={$batchBusy} on:click={() => retry(row.gameId)}>{$t('activity.retry')}</button>
        {/if}
      </div>
    {:else}
      <p class="hint">{$t('activity.empty.title')}</p>
    {/each}
    {#if currentTab === 'all' && $deviceHistory.length > 4}
      <button class="btn small" on:click={() => currentTab = 'devices'}>{$t('activity.more')}</button>
    {/if}
  </section>
{/if}

{#if currentTab === 'cloud' || currentTab === 'all'}
  <CloudUploadActivity onActivityPage />
{/if}

{#if currentTab === 'local' || currentTab === 'all'}
  <section class="card events">
    <h3>{$t('activity.local')}</h3>
    <p class="hint">{$t('activity.localHint')}</p>
    {#each localRows.slice(0, currentTab === 'all' ? 4 : limit) as snap}
      <div class="event">
        <div>
          <strong>{snap.game.name}</strong>
          <p class="hint">{new Date(snap.timestamp).toLocaleString($locale)} · {snap.branch}</p>
        </div>
        <span>{$t(snap.isSystemAuto ? 'game.auto' : 'activity.manual')}</span>
        <button class="btn small" on:click={() => navigate('game', { gameId: snap.game.id, fromActivity: currentTab })}>{$t('game.snapshots')} →</button>
      </div>
    {:else}
      <p class="hint">{$t('game.noSnapshots')}</p>
    {/each}
    {#if localRows.length > (currentTab === 'all' ? 4 : limit)}
      <button class="btn small" on:click={() => currentTab === 'all' ? currentTab = 'local' : limit += 30}>{$t('activity.more')}</button>
    {/if}
  </section>
{/if}

{#if currentTab === 'log' || currentTab === 'all'}
  {#if currentTab === 'all'}<h3>{$t('activity.log')}</h3>{/if}
<div class="card log" use:autoscroll={$logEntries.length}>
  {#if $logEntries.length === 0}
    <div class="empty"><h3>{$t('activity.empty.title')}</h3><p>{$t('activity.empty.body')}</p></div>
  {:else}
    {#each $logEntries as entry}
      <div class="line">
        <span class="time">{fmtTime(entry.timestamp, $locale)}</span>
        <span class="level" style="color: {colors[entry.level] ?? 'var(--text-dim)'}">
          {levelKeys[entry.level] ? $t(levelKeys[entry.level]) : entry.level}
        </span>
        <span class="msg">{entry.message}</span>
      </div>
    {/each}
  {/if}
</div>
{/if}

<style>
  .events { margin: 0 0 14px; }
  .events h3 { font-size: 1.03rem; }
  .events .hint { margin: 5px 0; color: var(--text-faint); font-size: 0.85rem; }
  .event { display: flex; gap: 12px; align-items: center; font-size: 0.85rem; border-top: 1px solid var(--border); padding: 10px 0 5px; }
  .event > div { flex: 1; overflow-wrap: anywhere; }
  .event span { max-width: 50%; color: var(--text-dim); }
  .event .failed { color: var(--danger); }
  .head {
    margin-bottom: 18px;
  }
  .activity-tabs { margin-top: 16px; }
  .activity-tabs button { padding: 8px 14px; }
  .log {
    height: calc(100vh - var(--titlebar-h) - var(--statusbar-h) - 172px);
    overflow-y: auto;
    font-family: 'Cascadia Code', 'Consolas', monospace;
    font-size: 0.8rem;
    padding: 14px;
  }
  .line {
    display: flex;
    gap: 10px;
    padding: 2px 0;
    align-items: baseline;
  }
  .time {
    color: var(--text-faint);
    flex-shrink: 0;
  }
  .level {
    width: 56px;
    flex-shrink: 0;
    font-weight: 600;
  }
  .msg {
    color: var(--text);
    word-break: break-word;
    user-select: text;
  }
</style>
