<script lang="ts">
  import Page from '#lib/components/Page.svelte'
  import PageHeader from '#lib/components/PageHeader.svelte'
  import { Check, Gamepad2, Library, Sparkles } from '@lucide/svelte'
  import { mediaTypes } from '@mediajack/core'
  import { Card } from '#lib/components/ui/card'
  import { items } from '#lib/media-state'
  import TypeSymbol from '#lib/components/TypeSymbol.svelte'
  import { mediaColor } from '#lib/media-style'
  import { cn } from '#lib/utils'

  const statLabel = 'mt-[5px] text-[12px] text-muted-foreground'
  const panelHeading = 'mb-[11px] font-display text-[17px] font-semibold'
  const rowHeader = 'flex items-center gap-[9px]'
  const rowName = 'text-[13px] font-medium'
  const rowCount = 'ml-auto text-[12px] text-muted-foreground'

  $: inProgress = $items.filter((item) => item.statusBase === 'active').length
  $: completed = $items.filter((item) => item.statusBase === 'finished').length
  $: totalHours = $items.reduce((sum, item) => sum + (item.timeHours ?? 0), 0)
  $: completedThisYear = $items.filter((item) => item.finishedOn?.slice(0, 4) === String(new Date().getFullYear())).length
  $: statusCounts = [...new Set($items.map((item) => item.statusName))]
    .map((status) => ({ status, count: $items.filter((item) => item.statusName === status).length }))
  $: statCards = [
    { icon: Library, label: 'In your library', value: $items.length, detail: 'across games, shows and movies', tone: 'bg-[rgba(255,79,157,0.17)] text-pink' },
    { icon: Sparkles, label: 'In progress', value: inProgress, detail: 'currently playing or watching', tone: 'bg-[rgba(40,230,193,0.15)] text-mint' },
    { icon: Check, label: 'Completed', value: completed, detail: 'finished and filed away', tone: 'bg-[rgba(119,181,255,0.16)] text-[#77b5ff]' },
    { icon: Gamepad2, label: 'Hours played', value: totalHours.toLocaleString(), detail: 'logged across your games', tone: 'bg-[rgba(255,174,27,0.16)] text-[#ffae1b]' },
  ]

  const note = 'mt-[17px] text-[12px] leading-[1.55] text-[#9790bb]'
</script>

<Page>
  <PageHeader eyebrow="A little look back" title="Stats" description="Your media life, at a glance." />
  <div class="grid grid-cols-4 gap-[13px] max-laptop:grid-cols-2 max-tablet:gap-[9px]">
    {#each statCards as card}
      <Card class="grid min-h-[165px] content-start gap-1.5 rounded-[14px] border-[#423783] bg-transparent bg-[linear-gradient(150deg,rgba(41,34,86,0.9),rgba(29,25,62,0.92))] p-[18px] max-tablet:min-h-[145px] max-tablet:p-[13px]">
        <span class={cn('grid size-[35px] place-items-center rounded-[10px]', card.tone)}><card.icon size={19} /></span>
        <span class={statLabel}>{card.label}</span>
        <strong class="font-display text-[29px] leading-none">{card.value}</strong>
        <small class="text-[11px] text-[#a6a0c9]">{card.detail}</small>
      </Card>
    {/each}
  </div>
  <div class="mt-[15px] grid grid-cols-[minmax(0,1.3fr)_minmax(220px,0.7fr)] gap-3.5 max-tablet:grid-cols-1">
    <Card class="block p-[19px]">
      <h2 class={panelHeading}>By media type</h2>
      {#each mediaTypes as media}
        {@const count = $items.filter((item) => item.mediaType === media.id).length}
        {@const percent = $items.length ? Math.round((count / $items.length) * 100) : 0}
        <div class="mt-4 grid gap-2">
          <div class={rowHeader}><TypeSymbol type={media.id} /><strong class={rowName}>{media.label}</strong><span class={rowCount}>{count}</span></div>
          <div class="h-1.5 overflow-hidden rounded-full bg-[#34305a]"><span class={cn('block h-full rounded-[inherit]', mediaColor[media.id].bg)} style={`width: ${percent}%`}></span></div>
        </div>
      {/each}
    </Card>
    <Card class="block p-[19px]">
      <h2 class={panelHeading}>By status</h2>
      {#each statusCounts as entry}
        <div class="mt-4 grid gap-2">
          <div class={rowHeader}><strong class={rowName}>{entry.status}</strong><span class={rowCount}>{entry.count}</span></div>
        </div>
      {/each}
      {#if !$items.length}<p class={note}>Add items to see status counts.</p>{/if}
      <div><span class={statLabel}>Completed this year</span><strong>{completedThisYear}</strong></div>
    </Card>
  </div>
  <p class={note}>Stats are calculated from the items and sessions stored on this device.</p>
</Page>
