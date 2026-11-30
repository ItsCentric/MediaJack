<script lang="ts">
  import { Search, Plus, Grid2X2, List, Library, X } from '@lucide/svelte'
  import { builtInStatuses, formatOwnership, mediaLabel, mediaTypes, type MediaItem } from '@mediajack/core'
  import { Button } from '#lib/components/ui/button'
  import { Badge } from '#lib/components/ui/badge'
  import * as AlertDialog from '#lib/components/ui/alert-dialog'
  import * as Dialog from '#lib/components/ui/dialog'
  import * as Select from '#lib/components/ui/select'
  import EmptyState from '#lib/components/EmptyState.svelte'
  import Page from '#lib/components/Page.svelte'
  import PageHeader from '#lib/components/PageHeader.svelte'
  import Eyebrow from '#lib/components/Eyebrow.svelte'
  import { mediaColor, selectTriggerStyle, statusColor } from '#lib/media-style'
  import { cn } from '#lib/utils'
  import { addDialog, addItemToSelectedList, errorMessage, items, lists, moveToTrash, selectedMedia, selectedStatus } from '#lib/media-state'

  const gradients = [
    'linear-gradient(155deg, #f34175 0%, #812366 100%)',
    'linear-gradient(155deg, #328ff0 0%, #17377f 100%)',
    'linear-gradient(155deg, #ad5eef 0%, #48258c 100%)',
    'linear-gradient(155deg, #ffae1b 0%, #bf441b 100%)',
    'linear-gradient(155deg, #18d4ae 0%, #087b78 100%)',
    'linear-gradient(155deg, #75dc3c 0%, #16824a 100%)',
  ]

  let query = ''
  let viewMode: 'grid' | 'list' = 'grid'
  const sortOrders = ['Recently updated', 'Title A–Z', 'Rating']
  let sortOrder = 'Recently updated'
  let selectedItem: MediaItem | null = null
  let confirmingTrash = false

  $: statusNames = [...new Set(Object.entries(builtInStatuses)
    .filter(([type]) => $selectedMedia === 'all' || type === $selectedMedia)
    .flatMap(([, statuses]) => statuses.map((entry) => entry.name)))]
  $: if ($selectedStatus !== 'All' && !statusNames.includes($selectedStatus)) selectedStatus.set('All')
  $: filters = ['All', ...statusNames]
  $: filtered = $items.filter((item) => {
    const matchesMedia = $selectedMedia === 'all' || item.mediaType === $selectedMedia
    const matchesStatus = $selectedStatus === 'All' || item.statusName === $selectedStatus
    const needle = query.trim().toLocaleLowerCase()
    return matchesMedia && matchesStatus &&
      (!needle || item.title.toLocaleLowerCase().includes(needle) || item.franchise?.toLocaleLowerCase().includes(needle))
  })
  $: sorted = [...filtered].sort((a, b) => {
    if (sortOrder === 'Title A–Z') return a.title.localeCompare(b.title)
    if (sortOrder === 'Rating') return (b.rating ?? -1) - (a.rating ?? -1)
    return $items.indexOf(a) - $items.indexOf(b)
  })

  function coverStyle(index: number): string {
    return `background: ${gradients[index % gradients.length]}`
  }

  // Status pill: on the cover (positioned by the caller) and in the quick-detail dialog.
  const statusBadge = 'min-h-7 gap-[7px] rounded-[9px] px-2.5 py-0 text-[11px] leading-[calc(1/0.75)] font-bold whitespace-nowrap text-[#141322] max-tablet:min-h-[22px] max-tablet:gap-[5px] max-tablet:px-[7px]'
  const statusDot = 'size-[7px] rounded-full bg-[#141322]'
  const toolbarBorder = 'border border-[#51449c] bg-[#1d1940]'

  function openDetails(item: MediaItem): void {
    selectedItem = item
  }

  async function addToList(item: MediaItem, listId: string): Promise<void> {
    try {
      await addItemToSelectedList(listId, item)
    } catch (reason) {
      errorMessage.set(reason instanceof Error ? reason.message : 'Unable to add this item to the list.')
    }
  }

  async function removeItem(item: MediaItem): Promise<void> {
    confirmingTrash = false
    try {
      await moveToTrash(item)
      selectedItem = null
    } catch (reason) {
      errorMessage.set(reason instanceof Error ? reason.message : 'Unable to move this item to the trash.')
    }
  }
</script>

<Page>
  <PageHeader class="max-tablet:flex-wrap max-tablet:items-start max-mobile:gap-2.5 max-tablet:[&>div:first-child]:w-full" eyebrow="Your shelf, your rules" title="Library">
    {#snippet actions()}
    <div class="flex items-center justify-end gap-[13px] max-tablet:w-full max-tablet:gap-[7px]">
      <label class={cn('flex h-[47px] w-[min(390px,34vw)] items-center gap-3 rounded-[12px] px-[14px] text-muted-foreground transition-[border-color,box-shadow] duration-160 ease-[ease] focus-within:border-[#8672e7] focus-within:shadow-[0_0_0_3px_rgba(115,93,220,0.15)] max-tablet:h-[43px] max-tablet:w-auto max-tablet:flex-auto max-tablet:px-[11px]', toolbarBorder)}>
        <Search size={18} /><input class="w-full min-w-0 border-0 bg-transparent text-[14px] text-foreground outline-0! placeholder:text-[#918ab8] max-tablet:block max-tablet:text-[13px]" bind:value={query} placeholder="Search your library" aria-label="Search your library" />
      </label>
      <Button class="max-tablet:min-h-[42px] max-tablet:px-3" onclick={() => addDialog.set({ mediaType: 'game', title: '', statusName: 'Backlog', statusBase: 'planned' })}>
        <Plus size={17} /><span class="max-tablet:hidden">Add to library</span>
      </Button>
    </div>
    {/snippet}
  </PageHeader>

  <div class="flex flex-wrap gap-[9px] max-tablet:flex-nowrap max-tablet:overflow-x-auto max-tablet:pt-0.5 max-tablet:pb-[7px] max-tablet:[scrollbar-width:none] max-tablet:[&::-webkit-scrollbar]:hidden" aria-label="Filter by status">
    {#each filters as filter}
      <button
        class={cn(
          'min-h-[39px] cursor-pointer rounded-full border border-[#51449c] bg-transparent px-4 text-[13px] text-muted-foreground transition-all duration-150 ease-[ease] hover:border-[#8c79e9] hover:text-foreground max-tablet:min-h-[34px] max-tablet:flex-none max-tablet:px-3 max-tablet:text-[12px]',
          $selectedStatus === filter && 'border-pink bg-pink font-bold text-[#180e23]',
        )}
        onclick={() => selectedStatus.set(filter)}>{filter}</button>
    {/each}
  </div>
  <div class="flex min-h-[69px] items-center justify-between gap-[14px] text-[14px] text-muted-foreground max-tablet:min-h-[58px]">
    <span>{sorted.length} {sorted.length === 1 ? 'item' : 'items'}</span>
    <div class="flex items-center gap-2.5">
      <Select.Root type="single" bind:value={sortOrder}>
        <Select.Trigger class={selectTriggerStyle} aria-label="Sort items">{sortOrder}</Select.Trigger>
        <Select.Content align="end">
          {#each sortOrders as order}<Select.Item value={order} label={order} />{/each}
        </Select.Content>
      </Select.Root>
      <div class={cn('flex rounded-[9px] p-[3px]', toolbarBorder)} aria-label="View mode">
        {#each [{ mode: 'grid', label: 'Grid view', icon: Grid2X2, size: 16 }, { mode: 'list', label: 'List view', icon: List, size: 17 }] as const as view}
          <button class={cn('grid h-[29px] w-[34px] cursor-pointer place-items-center rounded-[6px] bg-transparent text-muted-foreground', viewMode === view.mode && 'bg-[#39306c] text-foreground')} onclick={() => (viewMode = view.mode)} aria-label={view.label}><view.icon size={view.size} /></button>
        {/each}
      </div>
    </div>
  </div>

  {#if sorted.length}
    {@const list = viewMode === 'list'}
    <div class={cn('grid', list ? 'grid-cols-1 gap-[9px]' : 'grid-cols-[repeat(auto-fill,minmax(168px,1fr))] gap-x-[22px] gap-y-6 wide:grid-cols-5 max-laptop:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] max-tablet:grid-cols-3 max-tablet:gap-x-[11px] max-tablet:gap-y-[15px] max-mobile:grid-cols-2')}>
      {#each sorted as item, index (item.id)}
        <article class={cn('min-w-0', list && 'grid grid-cols-[56px_minmax(100px,1fr)_1fr] items-center gap-[13px] rounded-[12px] border border-line-soft bg-[rgba(31,26,65,0.68)] py-2 pr-[13px] pl-2 max-tablet:grid-cols-[48px_minmax(100px,1fr)_1fr] max-tablet:gap-2 max-tablet:pr-2')}>
          <button
            class={cn(
              'relative isolate block w-full cursor-pointer overflow-hidden border border-[rgba(203,189,255,0.42)] shadow-[0_9px_22px_rgba(4,3,17,0.18)] transition-[transform,box-shadow] duration-180 ease-[ease] hover:shadow-[0_15px_30px_rgba(2,1,15,0.38)] hover:[transform:translateY(-4px)_rotate(-0.3deg)]',
              list ? 'aspect-[0.74] w-14 rounded-[8px] max-tablet:w-12' : "aspect-[0.64] rounded-[17px] before:absolute before:inset-2 before:z-[-1] before:rounded-[12px] before:border before:border-[rgba(255,255,255,0.23)] before:content-[''] max-tablet:rounded-[12px]",
            )}
            style={coverStyle(index)} onclick={() => openDetails(item)} aria-label={`Open ${item.title}`}>
            <span class={cn('absolute z-[1] grid place-items-center px-px py-1 leading-[1.15] text-[#100e20]', mediaColor[item.mediaType].bg, list ? 'top-[5px] left-[5px] min-h-[30px] w-[23px] rounded-[5px] text-[9px]' : 'top-3 left-3 min-h-[54px] w-[29px] rounded-[8px] text-[13px] max-tablet:top-[7px] max-tablet:left-[7px] max-tablet:min-h-[43px] max-tablet:w-[25px] max-tablet:text-[11px]')}>
              <strong class={list ? 'text-[11px]' : 'text-[15px] max-tablet:text-[12px]'}>{item.rating !== undefined ? Math.round(item.rating / 10) : '–'}</strong>
            </span>
            {#if !list}
              <span class="absolute top-1/2 left-1/2 -translate-1/2 font-display text-[clamp(72px,6vw,112px)] leading-none font-bold text-[rgba(255,255,255,0.25)]">{item.title.charAt(0).toUpperCase()}</span>
              {#if item.progress !== undefined && item.total}
                <span class="absolute right-3 bottom-[52px] left-3 h-[5px] overflow-hidden rounded-[999px] bg-[rgba(26,12,46,0.5)] max-tablet:right-2 max-tablet:bottom-[39px] max-tablet:left-2 max-tablet:h-[3px]"><span class="block h-full rounded-[inherit] bg-[rgba(255,255,255,0.83)]" style={`width: ${Math.min((item.progress / item.total) * 100, 100)}%`}></span></span>
              {/if}
              <Badge class={cn(statusBadge, statusColor[item.statusBase], 'absolute bottom-3 left-3 max-tablet:bottom-2 max-tablet:left-[7px] max-tablet:text-[9px]')}><span class={statusDot}></span>{item.statusName}</Badge>
            {/if}
          </button>
          <button class={cn('block max-w-full cursor-pointer overflow-hidden bg-transparent px-0.5 text-left text-[15px] font-semibold text-ellipsis whitespace-nowrap text-foreground hover:text-[#ff9fca] max-tablet:text-[12px]', list ? 'm-0' : 'mt-[9px] mb-px max-tablet:mt-[7px]')} onclick={() => openDetails(item)}>{item.title}</button>
          <p class={cn('m-0 overflow-hidden px-0.5 text-[12px] text-ellipsis whitespace-nowrap text-muted-foreground max-tablet:text-[10px]', list && 'max-tablet:text-right')}>
            {mediaLabel(item.mediaType)}
            {#if item.mediaType === 'show' && item.progress && item.total} · E{item.progress} of {item.total}
            {:else if item.platform} · {item.platform}
            {:else if item.location === 'theatre'} · In theatre
            {:else if item.ownership} · {formatOwnership(item.ownership)}{/if}
            {#if item.timeHours} · {item.timeHours}h{/if}
          </p>
        </article>
      {/each}
    </div>
  {:else}
    <EmptyState icon={Library} title="No matches on this shelf" description="Try a different filter, or add something you love.">
      <Button onclick={() => addDialog.set({ mediaType: 'game', title: '', statusName: 'Backlog', statusBase: 'planned' })}><Plus size={16} /> Add an item</Button>
    </EmptyState>
  {/if}
</Page>

<Dialog.Root open={selectedItem !== null} onOpenChange={(open) => { if (!open) selectedItem = null }}>
  <Dialog.Content class="grid-cols-[145px_minmax(0,1fr)] gap-5 p-[22px] text-[length:inherit] leading-[inherit] sm:max-w-[600px] max-tablet:grid-cols-[92px_minmax(0,1fr)] max-tablet:gap-[13px] max-tablet:p-[15px]" showCloseButton={false}>
    <Dialog.Close class="absolute top-3 right-3 grid size-[39px] cursor-pointer place-items-center rounded-full border border-transparent bg-transparent text-muted-foreground transition-[background] duration-140 ease-[ease] hover:bg-[#453782]" aria-label="Close"><X size={18} /></Dialog.Close>
    {#if selectedItem}
      {@const item = selectedItem}
      <div class="grid aspect-[0.7] place-items-center rounded-[12px] border border-[rgba(255,255,255,0.3)] font-display text-[74px] font-bold text-[rgba(255,255,255,0.48)] max-tablet:text-[47px]" style={coverStyle($items.indexOf(item))}><span>{item.title.charAt(0)}</span></div>
      <div class="grid content-center justify-items-start gap-3 pr-[15px]">
        <Eyebrow class="mb-0">{mediaLabel(item.mediaType)}{item.year ? ` · ${item.year}` : ''}</Eyebrow>
        <Dialog.Title class="font-display text-[25px] leading-[inherit] [font-weight:inherit] max-tablet:text-[19px]">{#snippet child({ props })}<h2 {...props}>{item.title}</h2>{/snippet}</Dialog.Title>
        <Badge class={cn(statusBadge, statusColor[item.statusBase], 'max-tablet:text-[10px]')}><span class={statusDot}></span>{item.statusName}</Badge>
        <p class="text-[12px] text-muted-foreground">{item.platform ?? formatOwnership(item.ownership)}</p>
        <div class="flex flex-wrap gap-2 max-mobile:flex-col">
          {#if $lists.length}
            <Select.Root type="single" value="" onValueChange={(listId) => { if (listId) void addToList(item, listId) }}>
              <Select.Trigger class={selectTriggerStyle} aria-label="Add item to a list">Add to list</Select.Trigger>
              <Select.Content>
                {#each $lists as list}<Select.Item value={list.id} label={list.name} />{/each}
              </Select.Content>
            </Select.Root>
          {/if}
          <Button variant="destructive" onclick={() => (confirmingTrash = true)}>Move to trash</Button>
        </div>
      </div>
    {/if}
  </Dialog.Content>
</Dialog.Root>

<AlertDialog.Root bind:open={confirmingTrash}>
  <AlertDialog.Content>
    <AlertDialog.Header>
      <AlertDialog.Title>Move “{selectedItem?.title}” to the trash?</AlertDialog.Title>
      <AlertDialog.Description>It will be removed from your library and lists.</AlertDialog.Description>
    </AlertDialog.Header>
    <AlertDialog.Footer>
      <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
      <AlertDialog.Action variant="destructive" onclick={() => selectedItem && void removeItem(selectedItem)}>Move to trash</AlertDialog.Action>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>
