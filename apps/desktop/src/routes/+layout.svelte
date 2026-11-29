<script lang="ts">
  import { goto } from '$app/navigation'
  import {
    BarChart3,
    Library,
    List,
    Search,
    Settings,
  } from '@lucide/svelte'
  import { onMount } from 'svelte'
  import { page } from '$app/state'
  import { Button } from '#lib/components/ui/button'
  import { errorMessage, initialize, items, lists, loading, notice, selectedMedia, selectedStatus } from '#lib/media-state'
  import AddItemDialog from '#lib/components/AddItemDialog.svelte'
  import '../app.css'

  const nav = [
    { href: '/library', label: 'Library', icon: Library },
    { href: '/search', label: 'Search', icon: Search },
    { href: '/lists', label: 'Lists', icon: List },
    { href: '/stats', label: 'Stats', icon: BarChart3 },
    { href: '/settings', label: 'Settings', icon: Settings },
  ]

  $: activePath = page.url.pathname

  onMount(() => {
    void initialize()
  })

  function chooseMedia(type: 'all' | 'game' | 'show' | 'movie'): void {
    selectedMedia.update((current) => (current === type ? 'all' : type))
    selectedStatus.set('All')
    void goto('/library')
  }
</script>

<svelte:head>
  <title>MediaJack — Your media, in one hand</title>
  <meta name="description" content="Keep track of the games you play, the shows you watch, and the movies you love." />
</svelte:head>

<div class="app-shell">
  <aside class="sidebar">
    <button class="brand" onclick={() => void goto('/library')} aria-label="MediaJack home">
      <span class="brand-mark">J</span><span>MediaJack</span>
    </button>
    <nav class="primary-nav" aria-label="Main navigation">
      {#each nav as entry}
        <button aria-current={activePath === entry.href ? 'page' : undefined} class:nav-active={activePath === entry.href} onclick={() => void goto(entry.href)}>
          <entry.icon size={17} /><span>{entry.label}</span>
        </button>
      {/each}
    </nav>
    <div class="sidebar-section">
      <p class="sidebar-label">Media</p>
      <button class="media-nav" class:media-active={$selectedMedia === 'game' && activePath === '/library'} onclick={() => chooseMedia('game')}>
        <span class="type-symbol type-game">◆</span><span>Games</span><span class="media-count">{$items.filter((item) => item.mediaType === 'game').length}</span>
      </button>
      <button class="media-nav" class:media-active={$selectedMedia === 'show' && activePath === '/library'} onclick={() => chooseMedia('show')}>
        <span class="type-symbol type-show">●</span><span>Shows</span><span class="media-count">{$items.filter((item) => item.mediaType === 'show').length}</span>
      </button>
      <button class="media-nav" class:media-active={$selectedMedia === 'movie' && activePath === '/library'} onclick={() => chooseMedia('movie')}>
        <span class="type-symbol type-movie">▲</span><span>Movies</span><span class="media-count">{$items.filter((item) => item.mediaType === 'movie').length}</span>
      </button>
    </div>
    <div class="sidebar-section custom-sidebar">
      <p class="sidebar-label">Your lists</p>
      {#each $lists.slice(0, 2) as listItem}
        <button class="text-nav" onclick={() => void goto('/lists')}>{listItem.name}</button>
      {/each}
    </div>
    <div class="sidebar-footer">
      <span class="offline-dot"></span>
      <div><strong>Stored on this device only.</strong><span>Sync is off.</span></div>
    </div>
  </aside>

  <main class="main-content">
    {#if $loading}
      <div class="loading-state"><span class="spinner"></span>Opening your library…</div>
    {:else}
      <slot />
    {/if}
  </main>
</div>

<AddItemDialog />
{#if $errorMessage}<div class="toast error-toast" role="alert">{$errorMessage}</div>{/if}
{#if $notice}<div class="toast" role="status">{$notice}</div>{/if}
