<script lang="ts">
  import { onMount } from 'svelte'
  import {
    ArrowLeft,
    BarChart3,
    Check,
    ChevronDown,
    Film,
    Gamepad2,
    Grid2X2,
    Heart,
    Library,
    List,
    ListPlus,
    Monitor,
    Plus,
    Search,
    Settings,
    Sparkles,
    X,
  } from '@lucide/svelte'
  import { discoverCatalog } from './lib/catalog'
  import {
    formatOwnership,
    mediaLabel,
    mediaTypes,
    statusFilters,
    type CustomStatus,
    type MediaItem,
    type MediaList,
    type MediaType,
    type NewItem,
    type Ownership,
    type StatusBase,
  } from './lib/domain'
  import {
    addItem,
    addItemToList,
    createCustomStatus,
    createList,
    initializeStorage,
    listCustomStatuses,
    listItems,
    listLists,
    softDeleteItem,
  } from './lib/storage'

  type Page = 'Library' | 'Search' | 'Lists' | 'Stats' | 'Settings'
  type Entry = MediaItem | NewItem

  const gradients = [
    'linear-gradient(155deg, #f34175 0%, #812366 100%)',
    'linear-gradient(155deg, #328ff0 0%, #17377f 100%)',
    'linear-gradient(155deg, #ad5eef 0%, #48258c 100%)',
    'linear-gradient(155deg, #ffae1b 0%, #bf441b 100%)',
    'linear-gradient(155deg, #18d4ae 0%, #087b78 100%)',
    'linear-gradient(155deg, #75dc3c 0%, #16824a 100%)',
    'linear-gradient(155deg, #49a8f3 0%, #4356cf 100%)',
    'linear-gradient(155deg, #665ef4 0%, #302288 100%)',
    'linear-gradient(155deg, #ff7350 0%, #ba2754 100%)',
    'linear-gradient(155deg, #ffca47 0%, #ee7e1d 100%)',
  ]

  const statusOptions: Record<MediaType, { name: string; base: StatusBase }[]> = {
    game: [
      { name: 'Wishlist', base: 'wishlist' },
      { name: 'Backlog', base: 'planned' },
      { name: 'Playing', base: 'active' },
      { name: 'On hold', base: 'paused' },
      { name: 'Completed', base: 'finished' },
      { name: 'Replaying', base: 'active' },
    ],
    show: [
      { name: 'Wishlist', base: 'wishlist' },
      { name: 'Backlog', base: 'planned' },
      { name: 'Watching', base: 'active' },
      { name: 'On hold', base: 'paused' },
      { name: 'Watched', base: 'finished' },
      { name: 'Rewatching', base: 'active' },
    ],
    movie: [
      { name: 'Wishlist', base: 'wishlist' },
      { name: 'Backlog', base: 'planned' },
      { name: 'Watching', base: 'active' },
      { name: 'On hold', base: 'paused' },
      { name: 'Watched', base: 'finished' },
      { name: 'Rewatching', base: 'active' },
    ],
  }

  let page: Page = 'Library'
  let items: MediaItem[] = []
  let lists: MediaList[] = []
  let customStatuses: CustomStatus[] = []
  let selectedMedia: 'all' | MediaType = 'all'
  let selectedStatus = 'All'
  let viewMode: 'grid' | 'list' = 'grid'
  let sortOrder = 'Recently updated'
  let query = ''
  let selectedItem: Entry | null = null
  let showAdd = false
  let showStatusModal = false
  let loading = true
  let saving = false
  let errorMessage = ''
  let notice = ''
  let createListOpen = false
  let newListName = ''
  let selectedListId = ''
  let showMoreDetails = false
  let customStatusName = ''
  let customStatusBase: StatusBase = 'active'
  let customStatusMedia: MediaType | 'all' = 'all'

  let formTitle = ''
  let formMediaType: MediaType = 'game'
  let formYear: number | undefined
  let formStatusName = 'Backlog'
  let formStatusBase: StatusBase = 'planned'
  let formStartedOn = ''
  let formProgress = 0
  let formTotal: number | undefined
  let formPlatform = ''
  let formOwnership: Ownership = 'owned'
  let formStore = ''
  let formLocation: 'home' | 'theatre' = 'home'

  $: customStatusNames = [...new Set(customStatuses.map((status) => status.name))]
  $: allStatusFilters = [
    ...statusFilters,
    ...customStatusNames
      .filter((name) => !statusFilters.some((filter) => filter.name === name))
      .map((name) => ({ name })),
  ]
  $: formStatusChoices = [
    ...statusOptions[formMediaType],
    ...customStatuses
      .filter((status) => status.mediaType === formMediaType)
      .filter((status) => !statusOptions[formMediaType].some((option) => option.name === status.name))
      .map((status) => ({ name: status.name, base: status.baseType })),
  ]

  $: filteredItems = items.filter((item) => {
    const matchesMedia = selectedMedia === 'all' || item.mediaType === selectedMedia
    const matchesStatus =
      selectedStatus === 'All' ||
      (customStatusNames.includes(selectedStatus)
        ? item.statusName === selectedStatus
        : statusFilters.find((filter) => filter.name === selectedStatus)?.base === item.statusBase &&
          item.statusName !== 'Rewatching' &&
          item.statusName !== 'Replaying')
    const normalizedQuery = query.trim().toLowerCase()
    const matchesQuery =
      !normalizedQuery ||
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.franchise?.toLowerCase().includes(normalizedQuery)
    return matchesMedia && matchesStatus && matchesQuery
  })

  $: sortedItems = [...filteredItems].sort((a, b) => {
    if (sortOrder === 'Title A–Z') return a.title.localeCompare(b.title)
    if (sortOrder === 'Rating') return (b.rating ?? -1) - (a.rating ?? -1)
    return items.indexOf(a) - items.indexOf(b)
  })

  $: searchResults = discoverCatalog.filter((item) => {
    const normalizedQuery = query.trim().toLowerCase()
    const matchesQuery = !normalizedQuery || item.title.toLowerCase().includes(normalizedQuery)
    const matchesMedia = selectedMedia === 'all' || item.mediaType === selectedMedia
    return matchesQuery && matchesMedia
  })

  $: inProgressCount = items.filter((item) => item.statusBase === 'active').length
  $: completedCount = items.filter((item) => item.statusBase === 'finished').length
  $: totalHours = items.reduce((sum, item) => sum + (item.timeHours ?? 0), 0)
  $: averageRating = items.filter((item) => item.rating !== undefined).length
    ? items.reduce((sum, item) => sum + (item.rating ?? 0), 0) /
      items.filter((item) => item.rating !== undefined).length
    : 0
  $: selectedLibraryItem = itemById(selectedItem)

  onMount(async () => {
    try {
      await initializeStorage()
      await refresh()
    } catch (error) {
      errorMessage = messageFor(error)
    } finally {
      loading = false
    }
  })

  async function refresh(): Promise<void> {
    ;[items, lists, customStatuses] = await Promise.all([listItems(), listLists(), listCustomStatuses()])
    if (!selectedListId && lists[0]) selectedListId = lists[0].id
  }

  function messageFor(error: unknown): string {
    return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
  }

  function symbol(type: MediaType): string {
    return mediaTypes.find((media) => media.id === type)?.symbol ?? '◆'
  }

  function coverStyle(index: number): string {
    return `background: ${gradients[index % gradients.length]}`
  }

  function statusClass(base: StatusBase): string {
    return `status-${base}`
  }

  function statusGlyph(type: MediaType): string {
    return type === 'game' ? '◆' : type === 'show' ? '●' : '▲'
  }

  function openAdd(entry?: Entry): void {
    const mediaType = entry?.mediaType ?? 'game'
    const defaultStatus = statusOptions[mediaType][1]
    formTitle = entry?.title ?? ''
    formMediaType = mediaType
    formYear = entry?.year
    formStatusName = entry?.statusName ?? defaultStatus.name
    formStatusBase = entry?.statusBase ?? defaultStatus.base
    formStartedOn = new Date().toISOString().slice(0, 10)
    formProgress = entry?.progress ?? 0
    formTotal = entry?.total
    formPlatform = entry?.platform ?? ''
    formOwnership =
      entry?.ownership ?? (mediaType === 'show' ? 'subscription' : mediaType === 'movie' ? 'not_owned' : 'owned')
    formStore = entry?.store ?? ''
    formLocation = entry?.location ?? 'home'
    selectedItem = entry ?? null
    showAdd = true
    showMoreDetails = false
    errorMessage = ''
  }

  function chooseStatus(name: string, base: StatusBase): void {
    formStatusName = name
    formStatusBase = base
  }

  async function saveItem(addAnother = false): Promise<void> {
    if (!formTitle.trim()) {
      errorMessage = 'Add a title to continue.'
      return
    }
    saving = true
    errorMessage = ''
    try {
      const sourceEntry = selectedItem
      await addItem({
        mediaType: formMediaType,
        title: formTitle.trim(),
        year: formYear,
        statusName: formStatusName,
        statusBase: formStatusBase,
        progress: formMediaType === 'show' ? formProgress : undefined,
        total: formMediaType === 'show' ? formTotal : undefined,
        platform: formPlatform.trim() || undefined,
        ownership: formOwnership,
        store: formStore.trim() || undefined,
        timeHours:
          formMediaType === 'game' && sourceEntry && 'timeHours' in sourceEntry
            ? sourceEntry.timeHours
            : undefined,
        location: formMediaType === 'movie' ? formLocation : undefined,
        franchise: sourceEntry && 'franchise' in sourceEntry ? sourceEntry.franchise : undefined,
        summary: sourceEntry && 'summary' in sourceEntry ? sourceEntry.summary : undefined,
        startedOn: formStatusBase === 'wishlist' || formStatusBase === 'planned' ? undefined : formStartedOn,
      })
      await refresh()
      if (addAnother) {
        formTitle = ''
        formYear = undefined
        formStatusName = statusOptions[formMediaType][1].name
        formStatusBase = statusOptions[formMediaType][1].base
        formProgress = 0
        formTotal = undefined
        formStore = ''
        formPlatform = ''
        selectedItem = null
        return
      }
      showAdd = false
      selectedItem = null
      setNotice(`${formTitle.trim()} added to your library`)
    } catch (error) {
      errorMessage = messageFor(error)
    } finally {
      saving = false
    }
  }

  async function removeItem(item: MediaItem): Promise<void> {
    if (!confirm(`Move "${item.title}" to the trash?`)) return
    try {
      await softDeleteItem(item.id)
      selectedItem = null
      await refresh()
      setNotice(`${item.title} moved to trash`)
    } catch (error) {
      errorMessage = messageFor(error)
    }
  }

  async function addToList(item: MediaItem): Promise<void> {
    if (!selectedListId) return
    try {
      await addItemToList(selectedListId, item.id)
      await refresh()
      setNotice('Added to list')
    } catch (error) {
      errorMessage = messageFor(error)
    }
  }

  async function saveList(): Promise<void> {
    const name = newListName.trim()
    if (!name) return
    try {
      const list = await createList(name)
      await refresh()
      selectedListId = list.id
      newListName = ''
      createListOpen = false
      setNotice(`Created “${name}”`)
    } catch (error) {
      errorMessage = messageFor(error)
    }
  }

  async function saveCustomStatus(): Promise<void> {
    const name = customStatusName.trim()
    if (!name) {
      errorMessage = 'Enter a name for your status.'
      return
    }
    try {
      await createCustomStatus(name, customStatusBase, customStatusMedia)
      await refresh()
      selectedStatus = name
      page = 'Library'
      customStatusName = ''
      showStatusModal = false
      errorMessage = ''
      setNotice(`Created “${name}”`)
    } catch (error) {
      errorMessage = messageFor(error)
    }
  }

  function setNotice(message: string): void {
    notice = message
    window.setTimeout(() => {
      if (notice === message) notice = ''
    }, 2800)
  }

  function openDetails(item: Entry): void {
    selectedItem = item
    page = 'Search'
    showAdd = false
  }

  function isInLibrary(item: Entry): MediaItem | undefined {
    return items.find((existing) => existing.title.toLowerCase() === item.title.toLowerCase())
  }

  function itemById(item: Entry | null): MediaItem | undefined {
    if (!item || !('id' in item)) return undefined
    return items.find((existing) => existing.id === item.id)
  }

  function updateMediaType(type: MediaType): void {
    formMediaType = type
    const firstRunStatus = statusOptions[type][1]
    formStatusName = firstRunStatus.name
    formStatusBase = firstRunStatus.base
  }

  function openSearch(): void {
    selectedItem = null
    page = 'Search'
    query = ''
    selectedMedia = 'all'
  }
</script>

<svelte:head>
  <title>MediaJack — Your media, in one hand</title>
  <meta
    name="description"
    content="Keep track of the games you play, the shows you watch, and the movies you love."
  />
</svelte:head>

<div class="app-shell">
  <aside class="sidebar">
    <button class="brand" onclick={() => (page = 'Library')} aria-label="MediaJack home">
      <span class="brand-mark">J</span>
      <span>MediaJack</span>
    </button>

    <nav class="primary-nav" aria-label="Main navigation">
      <button aria-label="Library" class:nav-active={page === 'Library'} onclick={() => (page = 'Library')}>
        <Library size={17} /> <span>Library</span>
      </button>
      <button aria-label="Search" class:nav-active={page === 'Search'} onclick={openSearch}>
        <Search size={17} /> <span>Search</span>
      </button>
      <button aria-label="Lists" class:nav-active={page === 'Lists'} onclick={() => (page = 'Lists')}>
        <List size={17} /> <span>Lists</span>
      </button>
      <button aria-label="Stats" class:nav-active={page === 'Stats'} onclick={() => (page = 'Stats')}>
        <BarChart3 size={17} /> <span>Stats</span>
      </button>
      <button aria-label="Settings" class:nav-active={page === 'Settings'} onclick={() => (page = 'Settings')}>
        <Settings size={17} /> <span>Settings</span>
      </button>
    </nav>

    <div class="sidebar-section">
      <p class="sidebar-label">Media</p>
      {#each mediaTypes as media}
        <button
          class:media-active={selectedMedia === media.id && page === 'Library'}
          class="media-nav"
          onclick={() => {
            selectedMedia = selectedMedia === media.id ? 'all' : media.id
            page = 'Library'
          }}
        >
          <span class={`type-symbol type-${media.id}`}>{media.symbol}</span>
          <span>{media.label}</span>
          <span class="media-count">{items.filter((item) => item.mediaType === media.id).length}</span>
        </button>
      {/each}
    </div>

    <div class="sidebar-section custom-sidebar">
      <p class="sidebar-label">Custom statuses</p>
      {#each customStatusNames as statusName}
        <button
          class="text-nav"
          onclick={() => {
            page = 'Library'
            selectedStatus = statusName
          }}
        >
          {statusName}
        </button>
      {/each}
      {#each lists.slice(0, 2) as listItem}
        <button
          class="text-nav"
          onclick={() => {
            page = 'Lists'
            selectedListId = listItem.id
          }}
        >
          {listItem.name}
        </button>
      {/each}
    </div>

    <div class="sidebar-footer">
      <span class="offline-dot"></span>
      <div>
        <strong>Stored on this device only.</strong>
        <span>Sync is off.</span>
      </div>
    </div>
  </aside>

  <main class="main-content">
    {#if loading}
      <div class="loading-state"><span class="spinner"></span>Opening your library…</div>
    {:else if selectedItem && page === 'Search' && !showAdd}
      {@const libraryEntry = isInLibrary(selectedItem)}
      <section class="detail-page">
        <div
          class="detail-hero"
          style={`--hero-gradient: ${gradients[Math.abs(selectedItem.title.length) % gradients.length]}`}
        >
          <div class="detail-topline">
            <button class="icon-button" onclick={() => (selectedItem = null)} aria-label="Back to search">
              <ArrowLeft size={18} />
            </button>
            <span class="provider-tag"><Sparkles size={13} /> Local catalog preview</span>
            <button class="icon-button" aria-label="Add to favorites"><Heart size={18} /></button>
          </div>
          <div class="detail-title">
            <span class={`type-pill type-pill-${selectedItem.mediaType}`}>
              {statusGlyph(selectedItem.mediaType)} {mediaLabel(selectedItem.mediaType)}
            </span>
            <h1>{selectedItem.title}</h1>
            <p>
              {selectedItem.year ?? 'Release date unavailable'}
              {#if 'franchise' in selectedItem && selectedItem.franchise}
                <span> · {selectedItem.franchise}</span>
              {/if}
            </p>
            <div class="detail-actions">
              {#if libraryEntry}
                <span class="in-library-label"><Check size={15} /> Already in library</span>
              {:else}
                <button class="button button-primary" onclick={() => openAdd(selectedItem!)}>Add to library</button>
                <button
                  class="button button-outline"
                  onclick={() => {
                    openAdd(selectedItem!)
                    formStatusName = 'Wishlist'
                    formStatusBase = 'wishlist'
                  }}
                >
                  Add to wishlist
                </button>
              {/if}
              {#if libraryEntry}
                <button class="button button-outline danger-button" onclick={() => void removeItem(libraryEntry)}>
                  Move to trash
                </button>
              {/if}
            </div>
          </div>
        </div>
        <div class="detail-columns">
          <section class="detail-section">
            <h2>About</h2>
            <div class="panel synopsis">
              {'summary' in selectedItem && selectedItem.summary
                ? selectedItem.summary
                : 'Add a note or synopsis to remember what makes this one worth your time.'}
            </div>
            {#if selectedItem.mediaType === 'show'}
              <h2 class="section-heading">Episodes</h2>
              <div class="panel episode-placeholder">
                <Film size={22} />
                <span>Episode tracking is ready when you add this show to your library.</span>
              </div>
            {:else if selectedItem.mediaType === 'game'}
              <h2 class="section-heading">Platforms</h2>
              <div class="panel platform-panel">
                <Monitor size={18} /> {('platform' in selectedItem && selectedItem.platform) || 'Add a platform when you save this game'}
              </div>
            {/if}
          </section>
          <aside class="detail-aside">
            <h2>Details</h2>
            <div class="panel details-table">
              <div><span>Media</span><strong>{mediaLabel(selectedItem.mediaType)}</strong></div>
              <div><span>Release year</span><strong>{selectedItem.year ?? '—'}</strong></div>
              <div><span>Status</span><strong>{isInLibrary(selectedItem)?.statusName ?? 'Not in library'}</strong></div>
              {#if 'franchise' in selectedItem && selectedItem.franchise}
                <div><span>Franchise</span><strong>{selectedItem.franchise}</strong></div>
              {/if}
            </div>
            <p class="provider-note">
              Search providers will be connected in a future release. This preview uses a small local catalog.
            </p>
          </aside>
        </div>
      </section>
    {:else if page === 'Library'}
      <section class="page-section">
        <header class="page-heading library-heading">
          <div>
            <p class="eyebrow">Your shelf, your rules</p>
            <h1>Library</h1>
          </div>
          <div class="heading-actions">
            <label class="search-field compact-search">
              <Search size={18} />
              <input bind:value={query} placeholder="Search your library" aria-label="Search your library" />
              {#if query}
                <button class="clear-search" onclick={() => (query = '')} aria-label="Clear search"><X size={15} /></button>
              {/if}
            </label>
            <button class="button button-primary" onclick={() => openAdd()}>
              <Plus size={17} /> <span>Add to library</span>
            </button>
          </div>
        </header>

        <div class="status-tabs" aria-label="Filter by status">
          {#each allStatusFilters as filter}
            <button
              class:tab-selected={selectedStatus === filter.name}
              class:tab-dashed={filter.name === 'Rewatching'}
              onclick={() => (selectedStatus = filter.name)}
            >
              {filter.name}
            </button>
          {/each}
          <button
            class="new-status-tab"
            onclick={() => {
              showStatusModal = true
              errorMessage = ''
            }}>+ New status</button
          >
        </div>

        <div class="library-toolbar">
          <span>{sortedItems.length} {sortedItems.length === 1 ? 'item' : 'items'}</span>
          <div class="toolbar-actions">
            <label class="select-wrap">
              <span class="sr-only">Sort items</span>
              <select bind:value={sortOrder}>
                <option>Recently updated</option>
                <option>Title A–Z</option>
                <option>Rating</option>
              </select>
              <ChevronDown size={15} />
            </label>
            <div class="view-toggle" aria-label="View mode">
              <button class:toggle-selected={viewMode === 'grid'} onclick={() => (viewMode = 'grid')} aria-label="Grid view">
                <Grid2X2 size={16} />
              </button>
              <button class:toggle-selected={viewMode === 'list'} onclick={() => (viewMode = 'list')} aria-label="List view">
                <List size={17} />
              </button>
            </div>
          </div>
        </div>

        {#if errorMessage}<div class="inline-alert" role="alert">{errorMessage}</div>{/if}
        {#if sortedItems.length}
          <div class:grid-view={viewMode === 'grid'} class:list-view={viewMode === 'list'} class="media-grid">
            {#each sortedItems as item, index (item.id)}
              <article class="library-item">
                <button class="cover-card" style={coverStyle(index)} onclick={() => openDetails(item)} aria-label={`Open ${item.title}`}>
                  <span class={`playing-card-badge type-${item.mediaType}`}>
                    <strong>{item.rating !== undefined ? Math.round(item.rating / 10) : '–'}</strong>
                    <span>{statusGlyph(item.mediaType)}</span>
                  </span>
                  <span class="cover-initial">{item.title.charAt(0).toUpperCase()}</span>
                  {#if item.progress !== undefined && item.total}
                    <span class="cover-progress">
                      <span style={`width: ${Math.min((item.progress / item.total) * 100, 100)}%`}></span>
                    </span>
                  {/if}
                  <span class={`cover-status ${statusClass(item.statusBase)}`}>
                    <span class="status-dot"></span>{item.statusName}
                  </span>
                </button>
                <button class="item-title" onclick={() => openDetails(item)}>{item.title}</button>
                <p class="item-subtitle">
                  {mediaLabel(item.mediaType)}
                  {#if item.mediaType === 'show' && item.progress && item.total}
                    · E{item.progress} of {item.total}
                  {:else if item.platform}
                    · {item.platform}
                  {:else if item.location === 'theatre'}
                    · In theatre
                  {:else if item.ownership}
                    · {formatOwnership(item.ownership)}
                  {/if}
                  {#if item.timeHours} · {item.timeHours}h{/if}
                </p>
              </article>
            {/each}
          </div>
        {:else}
          <div class="empty-state">
            <span class="empty-icon"><Library size={24} /></span>
            <h2>No matches on this shelf</h2>
            <p>Try a different filter, or add something you love.</p>
            <button class="button button-primary" onclick={() => openAdd()}><Plus size={16} /> Add an item</button>
          </div>
        {/if}
      </section>
    {:else if page === 'Search'}
      <section class="page-section search-page">
        <header class="page-heading">
          <p class="eyebrow">Your next favorite is out there</p>
          <h1>Search</h1>
          <p class="page-description">Find games, shows and movies. Open one for details, then add it to your library.</p>
        </header>
        <label class="search-field large-search">
          <Search size={21} />
          <input bind:value={query} placeholder="Search games, shows and movies" aria-label="Search catalog" />
          {#if query}<button class="clear-search" onclick={() => (query = '')} aria-label="Clear search"><X size={17} /></button>{/if}
        </label>
        <div class="type-tabs" aria-label="Filter search results">
          <button class:tab-selected={selectedMedia === 'all'} onclick={() => (selectedMedia = 'all')}>All</button>
          {#each mediaTypes as media}
            <button class:tab-selected={selectedMedia === media.id} onclick={() => (selectedMedia = media.id)}>{media.label}</button>
          {/each}
        </div>
        <p class="result-count">
          {searchResults.length} {searchResults.length === 1 ? 'result' : 'results'}
          {#if query} for “{query}”{/if}
        </p>
        <div class="search-results">
          {#each searchResults as result, index}
            {@const existing = isInLibrary(result)}
            <article class="search-result">
              <button class="result-cover" style={coverStyle(index)} onclick={() => openDetails(result)} aria-label={`Details for ${result.title}`}>
                <span>{result.title.charAt(0)}</span>
              </button>
              <button class="result-copy" onclick={() => openDetails(result)}>
                <strong>{result.title}</strong>
                <span class="result-meta">
                  <span class={`type-pill type-pill-${result.mediaType}`}>{statusGlyph(result.mediaType)} {mediaLabel(result.mediaType)}</span>
                  {result.year ?? 'Year unknown'}
                  {#if result.mediaType === 'show' && result.total} · 1 season{/if}
                  {#if result.platform} · {result.platform}{/if}
                </span>
              </button>
              {#if existing}
                <button class="library-badge" onclick={() => openDetails(existing)}>
                  In library · {existing.statusName}
                </button>
              {:else}
                <button class="round-add" onclick={() => openAdd(result)} aria-label={`Add ${result.title} to library`}><Plus size={19} /></button>
              {/if}
            </article>
          {/each}
        </div>
        {#if !searchResults.length}
          <div class="empty-search">
            <Search size={23} />
            <strong>No results for “{query}”</strong>
            <span>Can’t find what you’re looking for?</span>
          </div>
        {/if}
        <div class="manual-add-callout">
          <span>Can’t find what you’re looking for?</span>
          <button class="button button-outline" onclick={() => openAdd()}>Add it manually</button>
        </div>
        <p class="provider-note">Local demo catalog · Provider integrations are planned, but no API keys are needed to get started.</p>
      </section>
    {:else if page === 'Lists'}
      {@const activeList = lists.find((item) => item.id === selectedListId) ?? lists[0]}
      <section class="page-section">
        <header class="page-heading split-heading">
          <div><p class="eyebrow">Curate your own collections</p><h1>Lists</h1></div>
          <button class="button button-primary" onclick={() => (createListOpen = !createListOpen)}>
            <Plus size={16} /> New list
          </button>
        </header>
        {#if createListOpen}
          <form class="create-list-form" onsubmit={(event) => { event.preventDefault(); void saveList() }}>
            <label for="list-name">List name</label>
            <input id="list-name" bind:value={newListName} placeholder="e.g. Cozy weekends" maxlength="60" />
            <button class="button button-primary" type="submit">Create list</button>
          </form>
        {/if}
        {#if lists.length}
          <div class="list-layout">
            <div class="list-picker">
              {#each lists as listItem}
                <button
                  class:list-active={selectedListId === listItem.id}
                  onclick={() => (selectedListId = listItem.id)}
                >
                  <span class="list-card-icon"><ListPlus size={18} /></span>
                  <span><strong>{listItem.name}</strong><small>{listItem.itemIds.length} items</small></span>
                  <span class="list-arrow">›</span>
                </button>
              {/each}
            </div>
            {#if activeList}
              <div class="list-detail panel">
                <div class="list-detail-heading">
                  <div><p class="eyebrow">Your collection</p><h2>{activeList.name}</h2></div>
                  <label class="select-wrap">
                    <span class="sr-only">Add an item to this list</span>
                    <select
                      value=""
                      onchange={(event) => {
                        const selected = items.find((item) => item.id === event.currentTarget.value)
                        if (selected) {
                          selectedListId = activeList.id
                          void addToList(selected)
                        }
                      }}
                    >
                      <option value="" disabled>Add an item…</option>
                      {#each items.filter((item) => !activeList.itemIds.includes(item.id)) as item}
                        <option value={item.id}>{item.title}</option>
                      {/each}
                    </select>
                    <ChevronDown size={15} />
                  </label>
                </div>
                {#if activeList.itemIds.length}
                  <div class="list-items">
                    {#each activeList.itemIds as itemId}
                      {@const listItem = items.find((item) => item.id === itemId)}
                      {#if listItem}
                        <button class="list-item-row" onclick={() => openDetails(listItem)}>
                          <span class="mini-cover" style={coverStyle(items.indexOf(listItem))}>{listItem.title.charAt(0)}</span>
                          <span><strong>{listItem.title}</strong><small>{mediaLabel(listItem.mediaType)} · {listItem.statusName}</small></span>
                          <span class="list-arrow">›</span>
                        </button>
                      {/if}
                    {/each}
                  </div>
                {:else}
                  <div class="list-empty">
                    <ListPlus size={24} />
                    <strong>This list is ready for its first pick.</strong>
                    <span>Use the menu above to add something from your library.</span>
                  </div>
                {/if}
              </div>
            {/if}
          </div>
        {:else}
          <div class="empty-state">
            <span class="empty-icon"><List size={24} /></span>
            <h2>Your collections start here</h2>
            <p>Make a list for date night, comfort picks, or anything you like.</p>
            <button class="button button-primary" onclick={() => (createListOpen = true)}><Plus size={16} /> Create a list</button>
          </div>
        {/if}
      </section>
    {:else if page === 'Stats'}
      <section class="page-section">
        <header class="page-heading"><p class="eyebrow">A little look back</p><h1>Stats</h1><p class="page-description">Your media life, at a glance.</p></header>
        <div class="stats-grid">
          <article class="stat-card"><span class="stat-icon pink"><Library size={19} /></span><span class="stat-label">In your library</span><strong>{items.length}</strong><small>across games, shows and movies</small></article>
          <article class="stat-card"><span class="stat-icon green"><Sparkles size={19} /></span><span class="stat-label">In progress</span><strong>{inProgressCount}</strong><small>currently playing or watching</small></article>
          <article class="stat-card"><span class="stat-icon blue"><Check size={19} /></span><span class="stat-label">Completed</span><strong>{completedCount}</strong><small>finished and filed away</small></article>
          <article class="stat-card"><span class="stat-icon orange"><Gamepad2 size={19} /></span><span class="stat-label">Hours played</span><strong>{totalHours.toLocaleString()}</strong><small>logged across your games</small></article>
        </div>
        <div class="stats-lower">
          <section class="panel media-breakdown">
            <h2>By media type</h2>
            {#each mediaTypes as media}
              {@const count = items.filter((item) => item.mediaType === media.id).length}
              {@const percent = items.length ? Math.round((count / items.length) * 100) : 0}
              <div class="breakdown-row">
                <div><span class={`type-symbol type-${media.id}`}>{media.symbol}</span><strong>{media.label}</strong><span>{count}</span></div>
                <div class="breakdown-track"><span style={`width: ${percent}%`} class={`bar-${media.id}`}></span></div>
              </div>
            {/each}
          </section>
          <section class="panel rating-summary">
            <span class="stat-icon yellow"><Heart size={19} /></span>
            <h2>Your average rating</h2>
            <strong>{averageRating ? (averageRating / 10).toFixed(1) : '—'}<small> / 10</small></strong>
            <p>Based on your own ratings, not provider scores.</p>
          </section>
        </div>
        <p class="provider-note">Stats are calculated from the items and sessions stored on this device.</p>
      </section>
    {:else}
      <section class="page-section settings-page">
        <header class="page-heading"><p class="eyebrow">Make MediaJack yours</p><h1>Settings</h1><p class="page-description">A few useful things for your local library.</p></header>
        <section class="settings-group">
          <p class="sidebar-label">Storage & privacy</p>
          <div class="panel setting-row">
            <span class="setting-icon"><Monitor size={18} /></span>
            <span><strong>On-device library</strong><small>Your items are stored locally. Sync is currently off.</small></span>
            <span class="setting-value">Local only</span>
          </div>
          <div class="panel setting-row">
            <span class="setting-icon"><Sparkles size={18} /></span>
            <span><strong>Provider search</strong><small>TMDB, AniList and IGDB connections are planned for a later MVP milestone.</small></span>
            <span class="setting-value">Not connected</span>
          </div>
        </section>
        <section class="settings-group">
          <p class="sidebar-label">About</p>
          <div class="panel setting-row">
            <span class="setting-icon brand-mini">J</span>
            <span><strong>MediaJack</strong><small>Jack of all trades · Version 0.1.0</small></span>
            <span class="setting-value">MVP</span>
          </div>
        </section>
      </section>
    {/if}
  </main>
</div>

{#if showAdd}
  <div class="modal-backdrop" role="presentation" onclick={(event) => { if (event.target === event.currentTarget) showAdd = false }}>
    <div class="add-modal" role="dialog" aria-modal="true" aria-labelledby="add-title">
      <header class="modal-heading">
        <div><p class="eyebrow">Make it yours</p><h2 id="add-title">Add to library</h2></div>
        <button class="icon-button close-modal" onclick={() => (showAdd = false)} aria-label="Close dialog"><X size={20} /></button>
      </header>
      <div class="modal-content">
        <div class="modal-cover" style={coverStyle(formTitle.length)}>
          <span class={`playing-card-badge type-${formMediaType}`}>
            <strong>–</strong><span>{statusGlyph(formMediaType)}</span>
          </span>
          <span class="cover-initial">{formTitle.trim().charAt(0).toUpperCase() || 'J'}</span>
        </div>
        <form class="add-form" onsubmit={(event) => { event.preventDefault(); void saveItem() }}>
          <div class="form-intro">
            <div class="form-title-inputs">
              <label>
                <span class="sr-only">Title</span>
                <input bind:value={formTitle} placeholder="Title" maxlength="160" required />
              </label>
              <label>
                <span class="sr-only">Media type</span>
                <select value={formMediaType} onchange={(event) => updateMediaType(event.currentTarget.value as MediaType)}>
                  {#each mediaTypes as media}<option value={media.id}>{media.label.slice(0, -1)}</option>{/each}
                </select>
              </label>
              <label class="year-input">
                <span class="sr-only">Release year</span>
                <input type="number" bind:value={formYear} min="1800" max="2200" placeholder="Year" />
              </label>
            </div>
            <span class="field-label">Status</span>
            <div class="status-choices">
              {#each formStatusChoices as status}
                <button
                  type="button"
                  class:choice-selected={formStatusName === status.name}
                  class:choice-dashed={status.name === 'Rewatching' || status.name === 'Replaying'}
                  onclick={() => chooseStatus(status.name, status.base)}
                >{status.name}</button>
              {/each}
            </div>
            <div class="form-pair">
              <label class="form-field">
                <span>{formStatusBase === 'wishlist' || formStatusBase === 'planned' ? 'Added on' : 'Start date'}</span>
                <input type="date" bind:value={formStartedOn} />
              </label>
              {#if formMediaType === 'show'}
                <label class="form-field progress-field">
                  <span>Progress</span>
                  <div class="progress-entry">
                    <input type="number" bind:value={formProgress} min="0" max={formTotal ?? undefined} />
                    <span>of</span>
                    <input type="number" bind:value={formTotal} min="1" placeholder="episodes" />
                  </div>
                </label>
              {:else if formMediaType === 'movie'}
                <label class="form-field">
                  <span>Watched where</span>
                  <select bind:value={formLocation}><option value="home">At home</option><option value="theatre">In theatre</option></select>
                </label>
              {:else}
                <label class="form-field">
                  <span>Platform</span>
                  <input bind:value={formPlatform} placeholder="PC, Switch, PS5…" />
                </label>
              {/if}
            </div>
            <div class="form-pair">
              <label class="form-field">
                <span>Ownership</span>
                <select bind:value={formOwnership}>
                  <option value="owned">Owned</option>
                  <option value="used_to_own">Used to own</option>
                  <option value="borrowed">Borrowed</option>
                  <option value="rented">Rented</option>
                  <option value="subscription">Subscription</option>
                  <option value="not_owned">Not owned</option>
                </select>
              </label>
              <label class="form-field">
                <span>{formMediaType === 'game' ? 'Store or launcher' : 'Service or store'}</span>
                <input bind:value={formStore} placeholder={formMediaType === 'game' ? 'Steam, GOG…' : 'Netflix, Blu-ray…'} />
              </label>
            </div>
            <p class="helper-text">Ownership and service are remembered with each copy.</p>
            <button class="text-link" type="button" onclick={() => (showMoreDetails = !showMoreDetails)}>
              {showMoreDetails ? 'Less details' : 'More details'}: notes, tags, lists
            </button>
            {#if showMoreDetails}
              <div class="future-fields panel">
                <p>Notes, tags and custom fields are part of the schema and will be added to the next editing pass.</p>
                {#if lists.length}
                  <div class="future-list-links">
                    {#each lists as listItem}<span>{listItem.name}</span>{/each}
                  </div>
                {/if}
              </div>
            {/if}
            {#if errorMessage}<div class="inline-alert" role="alert">{errorMessage}</div>{/if}
          </div>
        </form>
      </div>
      <footer class="modal-footer">
        <button class="button button-outline" disabled={saving} onclick={() => void saveItem(true)}>Add and add another</button>
        <button class="button button-primary" disabled={saving} onclick={() => void saveItem()}>
          {saving ? 'Saving…' : 'Add to library'}
        </button>
      </footer>
    </div>
  </div>
{/if}

{#if showStatusModal}
  <div
    class="modal-backdrop"
    role="presentation"
    onclick={(event) => {
      if (event.target === event.currentTarget) showStatusModal = false
    }}
  >
    <div class="status-dialog panel" role="dialog" aria-modal="true" aria-labelledby="status-title">
      <header class="modal-heading">
        <div><p class="eyebrow">Make your statuses yours</p><h2 id="status-title">New status</h2></div>
        <button class="icon-button close-modal" onclick={() => (showStatusModal = false)} aria-label="Close dialog"><X size={20} /></button>
      </header>
      <form class="status-form" onsubmit={(event) => { event.preventDefault(); void saveCustomStatus() }}>
        <label class="form-field">
          <span>Status name</span>
          <input bind:value={customStatusName} placeholder="e.g. Comfort rewatch" maxlength="40" required />
        </label>
        <label class="form-field">
          <span>Maps to</span>
          <select bind:value={customStatusBase}>
            <option value="wishlist">Wishlist</option>
            <option value="planned">Backlog / planned</option>
            <option value="active">Playing / watching</option>
            <option value="paused">On hold</option>
            <option value="stopped">Stopped</option>
            <option value="finished">Completed / watched</option>
          </select>
        </label>
        <label class="form-field">
          <span>Applies to</span>
          <select bind:value={customStatusMedia}>
            <option value="all">All media types</option>
            {#each mediaTypes as media}<option value={media.id}>{media.label}</option>{/each}
          </select>
        </label>
        <p class="helper-text">
          MediaJack uses this base status when sorting and calculating progress. “All media types” creates a matching status for games, shows, and movies.
        </p>
        {#if errorMessage}<div class="inline-alert" role="alert">{errorMessage}</div>{/if}
        <div class="status-form-actions">
          <button class="button button-outline" type="button" onclick={() => (showStatusModal = false)}>Cancel</button>
          <button class="button button-primary" type="submit">Create status</button>
        </div>
      </form>
    </div>
  </div>
{/if}

{#if selectedLibraryItem && !showAdd && page !== 'Search'}
  {@const libraryItem = selectedLibraryItem}
    <div class="modal-backdrop" role="presentation" onclick={(event) => { if (event.target === event.currentTarget) selectedItem = null }}>
      <div class="quick-detail panel" role="dialog" aria-modal="true" aria-labelledby="quick-detail-title">
        <button class="icon-button close-modal" onclick={() => (selectedItem = null)} aria-label="Close"><X size={20} /></button>
        <div class="quick-detail-cover" style={coverStyle(items.indexOf(libraryItem))}><span>{libraryItem.title.charAt(0)}</span></div>
        <div class="quick-detail-copy">
          <p class="eyebrow">{mediaLabel(libraryItem.mediaType)}{libraryItem.year ? ` · ${libraryItem.year}` : ''}</p>
          <h2 id="quick-detail-title">{libraryItem.title}</h2>
          <span class={`cover-status ${statusClass(libraryItem.statusBase)}`}><span class="status-dot"></span>{libraryItem.statusName}</span>
          <p class="quick-detail-meta">
            {libraryItem.platform ?? formatOwnership(libraryItem.ownership)}
            {#if libraryItem.timeHours} · {libraryItem.timeHours}h played{/if}
            {#if libraryItem.progress && libraryItem.total} · {libraryItem.progress} of {libraryItem.total} episodes{/if}
          </p>
          <div class="quick-actions">
            <label class="select-wrap">
              <span class="sr-only">Add item to a list</span>
              <select bind:value={selectedListId} onchange={() => void addToList(libraryItem)}>
                <option value="" disabled>Add to list</option>
                {#each lists as listItem}<option value={listItem.id}>{listItem.name}</option>{/each}
              </select>
              <ChevronDown size={15} />
            </label>
            <button class="button button-outline danger-button" onclick={() => void removeItem(libraryItem)}>Move to trash</button>
          </div>
        </div>
      </div>
    </div>
{/if}

{#if notice}<div class="toast" role="status"><Check size={16} />{notice}</div>{/if}
