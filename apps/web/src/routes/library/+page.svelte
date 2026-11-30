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

  function statusClass(base: string): string {
    return `status-${base}`
  }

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
  <PageHeader class="library-heading" eyebrow="Your shelf, your rules" title="Library">
    {#snippet actions()}
    <div class="heading-actions">
      <label class="search-field compact-search">
        <Search size={18} /><input bind:value={query} placeholder="Search your library" aria-label="Search your library" />
      </label>
      <Button onclick={() => addDialog.set({ mediaType: 'game', title: '', statusName: 'Backlog', statusBase: 'planned' })}>
        <Plus size={17} /><span>Add to library</span>
      </Button>
    </div>
    {/snippet}
  </PageHeader>

  <div class="status-tabs" aria-label="Filter by status">
    {#each filters as filter}
      <button class:tab-selected={$selectedStatus === filter} onclick={() => selectedStatus.set(filter)}>{filter}</button>
    {/each}
  </div>
  <div class="library-toolbar">
    <span>{sorted.length} {sorted.length === 1 ? 'item' : 'items'}</span>
    <div class="toolbar-actions">
      <Select.Root type="single" bind:value={sortOrder}>
        <Select.Trigger class="select-wrap" aria-label="Sort items">{sortOrder}</Select.Trigger>
        <Select.Content align="end">
          {#each sortOrders as order}<Select.Item value={order} label={order} />{/each}
        </Select.Content>
      </Select.Root>
      <div class="view-toggle" aria-label="View mode">
        <button class:toggle-selected={viewMode === 'grid'} onclick={() => (viewMode = 'grid')} aria-label="Grid view"><Grid2X2 size={16} /></button>
        <button class:toggle-selected={viewMode === 'list'} onclick={() => (viewMode = 'list')} aria-label="List view"><List size={17} /></button>
      </div>
    </div>
  </div>

  {#if sorted.length}
    <div class:grid-view={viewMode === 'grid'} class:list-view={viewMode === 'list'} class="media-grid">
      {#each sorted as item, index (item.id)}
        <article class="library-item">
          <button class="cover-card" style={coverStyle(index)} onclick={() => openDetails(item)} aria-label={`Open ${item.title}`}>
            <span class={`playing-card-badge type-${item.mediaType}`}><strong>{item.rating !== undefined ? Math.round(item.rating / 10) : '–'}</strong></span>
            <span class="cover-initial">{item.title.charAt(0).toUpperCase()}</span>
            {#if item.progress !== undefined && item.total}
              <span class="cover-progress"><span style={`width: ${Math.min((item.progress / item.total) * 100, 100)}%`}></span></span>
            {/if}
            <Badge class={`cover-status ${statusClass(item.statusBase)}`}><span class="status-dot"></span>{item.statusName}</Badge>
          </button>
          <button class="item-title" onclick={() => openDetails(item)}>{item.title}</button>
          <p class="item-subtitle">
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
  <Dialog.Content class="quick-detail-dialog gap-5 text-[length:inherit] leading-[inherit] sm:max-w-[600px]" showCloseButton={false}>
    <Dialog.Close class="icon-button close-modal absolute top-3 right-3" aria-label="Close"><X size={18} /></Dialog.Close>
    {#if selectedItem}
      {@const item = selectedItem}
      <div class="quick-detail-cover" style={coverStyle($items.indexOf(item))}><span>{item.title.charAt(0)}</span></div>
      <div class="quick-detail-copy">
        <p class="eyebrow">{mediaLabel(item.mediaType)}{item.year ? ` · ${item.year}` : ''}</p>
        <Dialog.Title class="leading-[inherit] [font-weight:inherit]">{#snippet child({ props })}<h2 {...props}>{item.title}</h2>{/snippet}</Dialog.Title>
        <Badge class={`cover-status ${statusClass(item.statusBase)}`}><span class="status-dot"></span>{item.statusName}</Badge>
        <p class="quick-detail-meta">{item.platform ?? formatOwnership(item.ownership)}</p>
        <div class="quick-actions">
          {#if $lists.length}
            <Select.Root type="single" value="" onValueChange={(listId) => { if (listId) void addToList(item, listId) }}>
              <Select.Trigger class="select-wrap" aria-label="Add item to a list">Add to list</Select.Trigger>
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
