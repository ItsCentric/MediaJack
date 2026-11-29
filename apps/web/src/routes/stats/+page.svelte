<script lang="ts">
  import { Check, Gamepad2, Library, Sparkles } from '@lucide/svelte'
  import { mediaTypes } from '@mediajack/core'
  import { Card } from '#lib/components/ui/card'
  import { items } from '#lib/media-state'

  $: inProgress = $items.filter((item) => item.statusBase === 'active').length
  $: completed = $items.filter((item) => item.statusBase === 'finished').length
  $: totalHours = $items.reduce((sum, item) => sum + (item.timeHours ?? 0), 0)
  $: completedThisYear = $items.filter((item) => item.finishedOn?.slice(0, 4) === String(new Date().getFullYear())).length
  $: statusCounts = [...new Set($items.map((item) => item.statusName))]
    .map((status) => ({ status, count: $items.filter((item) => item.statusName === status).length }))
</script>

<section class="page-section">
  <header class="page-heading"><p class="eyebrow">A little look back</p><h1>Stats</h1><p class="page-description">Your media life, at a glance.</p></header>
  <div class="stats-grid">
    <Card class="stat-card"><span class="stat-icon pink"><Library size={19} /></span><span class="stat-label">In your library</span><strong>{$items.length}</strong><small>across games, shows and movies</small></Card>
    <Card class="stat-card"><span class="stat-icon green"><Sparkles size={19} /></span><span class="stat-label">In progress</span><strong>{inProgress}</strong><small>currently playing or watching</small></Card>
    <Card class="stat-card"><span class="stat-icon blue"><Check size={19} /></span><span class="stat-label">Completed</span><strong>{completed}</strong><small>finished and filed away</small></Card>
    <Card class="stat-card"><span class="stat-icon orange"><Gamepad2 size={19} /></span><span class="stat-label">Hours played</span><strong>{totalHours.toLocaleString()}</strong><small>logged across your games</small></Card>
  </div>
  <div class="stats-lower">
    <section class="panel media-breakdown"><h2>By media type</h2>
      {#each mediaTypes as media}
        {@const count = $items.filter((item) => item.mediaType === media.id).length}
        {@const percent = $items.length ? Math.round((count / $items.length) * 100) : 0}
        <div class="breakdown-row">
          <div><span class={`type-symbol type-${media.id}`}>{media.symbol}</span><strong>{media.label}</strong><span>{count}</span></div>
          <div class="breakdown-track"><span class={`bar-${media.id}`} style={`width: ${percent}%`}></span></div>
        </div>
      {/each}
    </section>
    <section class="panel media-breakdown">
      <h2>By status</h2>
      {#each statusCounts as entry}
        <div class="breakdown-row status-breakdown-row">
          <div><strong>{entry.status}</strong><span>{entry.count}</span></div>
        </div>
      {/each}
      {#if !$items.length}<p class="provider-note">Add items to see status counts.</p>{/if}
      <div class="year-completion"><span class="stat-label">Completed this year</span><strong>{completedThisYear}</strong></div>
    </section>
  </div>
  <p class="provider-note">Stats are calculated from the items and sessions stored on this device.</p>
</section>
