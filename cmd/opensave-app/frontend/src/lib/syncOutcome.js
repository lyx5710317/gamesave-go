// Manual syncs can finish on one peer while another needs a folder chosen on
// that device. Surface the actionable peer instead of a generic success toast.
export function peerRequiringSavePath(response) {
  for (const [peerId, result] of Object.entries(response?.results ?? {})) {
    if (result?.status === 'path_mapping_required') return result.peerName || peerId;
  }
  return '';
}

// Reports are per game. Any unresolved peer keeps that game out of the
// success count. A triggered peer pull has not finished on the other machine.
export function syncResult(response) {
  const peer = peerRequiringSavePath(response);
  if (peer) return { status: 'mapping', peer };
  const states = Object.values(response?.results ?? {}).map(row => row?.status);
  if (states.includes('conflict')) return { status: 'conflict' };
  if (states.includes('peer_missing')) return { status: 'missing' };
  if (states.some(s => !['updated', 'updated_bidirectional', 'deletions_synced', 'in_sync', 'triggered_peer_pull', 'queued'].includes(s))) {
    return { status: 'failed' };
  }
  if (response?.queued || states.some(s => ['queued', 'triggered_peer_pull'].includes(s))) return { status: 'pending' };
  return { status: states.length ? 'done' : 'offline' };
}

export async function syncGames(ids, request, record) {
  const counts = { done: 0, pending: 0, failed: 0 };
  // Bound concurrent transfers for large libraries.
  const queue = [...ids];
  async function worker() {
    while (queue.length) {
      const id = queue.shift();
      let result;
      try { result = syncResult(await request(id)); }
      catch { result = { status: 'failed' }; }
      record(id, result);
      const key = ['done', 'pending'].includes(result.status) ? result.status : 'failed';
      counts[key]++;
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  return counts;
}
