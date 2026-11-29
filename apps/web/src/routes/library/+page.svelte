<script lang="ts">
  import { Search, Plus, Grid2X2, List, Library } from '@lucide/svelte'
  import { builtInStatuses, formatOwnership, mediaLabel, mediaTypes, type MediaItem } from '@mediajack/core'
  import { Button } from '#lib/components/ui/button'
  import { Badge } from '#lib/components/ui/badge'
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
  let sortOrder = 'Recently updated'
  let selectedItem: MediaItem | null = null
  let selectedListId = ''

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
    selectedListId = ''
  }

  async function addToList(item: MediaItem): Promise<void> {
    if (!selectedListId) return
    try {
      await addItemToSelectedList(selectedListId, item)
    } catch (reason) {
      errorMessage.set(reason instanceof Error ? reason.message : 'Unable to add this item to the list.')
    }
  }

  async function removeItem(item: MediaItem): Promise<void> {
    if (!confirm(`Move "${item.title}" to the trash?`)) return
    try {
      await moveToTrash(item)
      selectedItem = null
    } catch (reason) {
      errorMessage.set(reason instanceof Error ? reason.message : 'Unable to move this item to the trash.')
    }
  }
</script>

<section class="page-section">
  <header class="page-heading library-heading">
    <div><p class="eyebrow">Your shelf, your rules</p><h1>Library</h1></div>
    <div class="heading-actions">
      <label class="search-field compact-search">
        <Search size={18} /><input bind:value={query} placeholder="Search your library" aria-label="Search your library" />
      </label>
      <Button onclick={() => addDialog.set({ mediaType: 'game', title: '', statusName: 'Backlog', statusBase: 'planned' })}>
        <Plus size={17} /><span>Add to library</span>
      </Button>
    </div>
  </header>

  <div class="status-tabs" aria-label="Filter by status">
    {#each filters as filter}
      <button class:tab-selected={$selectedStatus === filter} onclick={() => selectedStatus.set(filter)}>{filter}</button>
    {/each}
  </div>
  <div class="library-toolbar">
    <span>{sorted.length} {sorted.length === 1 ? 'item' : 'items'}</span>
    <div class="toolbar-actions">
      <label class="select-wrap"><span class="sr-only">Sort items</span>
        <select bind:value={sortOrder}><option>Recently updated</option><option>Title A–Z</option><option>Rating</option></select>
      </label>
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
    <div class="empty-state"><span class="empty-icon"><Library size={24} /></span><h2>No matches on this shelf</h2><p>Try a different filter, or add something you love.</p>
      <Button onclick={() => addDialog.set({ mediaType: 'game', title: '', statusName: 'Backlog', statusBase: 'planned' })}><Plus size={16} /> Add an item</Button>
    </div>
  {/if}
</section>

{#if selectedItem}
  <div class="modal-backdrop" role="presentation" onclick={(event) => { if (event.target === event.currentTarget) selectedItem = null }}>
    <div class="quick-detail panel" role="dialog" aria-modal="true" aria-labelledby="item-detail-title" tabindex="-1">
      <button class="icon-button close-modal" onclick={() => (selectedItem = null)} aria-label="Close">×</button>
      <div class="quick-detail-cover" style={coverStyle($items.indexOf(selectedItem))}><span>{selectedItem.title.charAt(0)}</span></div>
      <div class="quick-detail-copy">
        <p class="eyebrow">{mediaLabel(selectedItem.mediaType)}{selectedItem.year ? ` · ${selectedItem.year}` : ''}</p>
        <h2 id="item-detail-title">{selectedItem.title}</h2>
        <Badge class={`cover-status ${statusClass(selectedItem.statusBase)}`}><span class="status-dot"></span>{selectedItem.statusName}</Badge>
        <p class="quick-detail-meta">{selectedItem.platform ?? formatOwnership(selectedItem.ownership)}</p>
        <div class="quick-actions">
          {#if $lists.length}
            <label class="select-wrap"><span class="sr-only">Add item to a list</span>
              <select bind:value={selectedListId} onchange={() => void addToList(selectedItem!)}>
                <option value="" disabled>Add to list</option>
                {#each $lists as list}<option value={list.id}>{list.name}</option>{/each}
              </select>
            </label>
          {/if}
          <Button variant="outline" class="danger-button" onclick={() => void removeItem(selectedItem!)}>Move to trash</Button>
        </div>
      </div>
    </div>
  </div>
{/if}
