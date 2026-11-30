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
  // `page` is rune-based state: read it in the markup (tracked), not in a legacy `$:` statement (not tracked).
  import { page } from '$app/state'
  import { cn } from '#lib/utils'
  import { errorMessage, initialize, items, lists, loading, notice, selectedMedia, selectedStatus } from '#lib/media-state'
  import AddItemDialog from '#lib/components/AddItemDialog.svelte'
  import SectionLabel from '#lib/components/SectionLabel.svelte'
  import TypeSymbol from '#lib/components/TypeSymbol.svelte'
  import '../app.css'

  const nav = [
    { href: '/library', label: 'Library', icon: Library },
    { href: '/search', label: 'Search', icon: Search },
    { href: '/lists', label: 'Lists', icon: List },
    { href: '/stats', label: 'Stats', icon: BarChart3 },
    { href: '/settings', label: 'Settings', icon: Settings },
  ]

  const mediaNav = [
    { type: 'game', label: 'Games' },
    { type: 'show', label: 'Shows' },
    { type: 'movie', label: 'Movies' },
  ] as const

  const navItem =
    'flex min-h-[42px] cursor-pointer items-center gap-3 rounded-[10px] border border-transparent px-[13px] text-left text-muted-foreground transition-[background-color,color,border-color] duration-150 ease-[ease] hover:bg-[rgba(112,95,202,0.12)] hover:text-foreground'
  const navActive = 'border-[#594ba7] bg-[#292354] text-foreground'
  const toast =
    'fixed right-6 bottom-[22px] z-20 flex animate-toast-in items-center gap-[9px] rounded-[11px] border border-[#4d9d7a] bg-[#1b4c42] px-[15px] py-3 text-[13px] text-[#daf9ea] shadow-[0_10px_30px_rgba(0,0,0,0.25)]'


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

<div class="min-h-screen">
  <aside class="fixed inset-y-0 left-0 z-4 flex w-[272px] flex-col border-r border-[#51449c] bg-side px-[19px] pt-[27px] pb-[22px] max-laptop:w-[224px] max-laptop:px-[14px] max-tablet:sticky max-tablet:right-0 max-tablet:bottom-auto max-tablet:w-full max-tablet:flex-row max-tablet:items-center max-tablet:gap-3 max-tablet:border-r-0 max-tablet:border-b max-tablet:px-[14px] max-tablet:py-2.5">
    <button class="mb-[33px] ml-1.5 flex w-fit cursor-pointer items-center gap-3.5 font-display text-[23px] font-bold tracking-[-0.5px] text-foreground max-tablet:m-0 max-tablet:mr-[7px] max-tablet:flex-none max-tablet:gap-2 max-tablet:text-[16px]" onclick={() => void goto('/library')} aria-label="MediaJack home">
      <span class="grid h-[39px] w-[34px] -rotate-8 place-items-center rounded-[9px] border-[1.5px] border-[#f3eaff] text-[18px] leading-none text-pink max-tablet:h-[30px] max-tablet:w-[27px] max-tablet:text-[14px]">J</span><span class="max-mobile:hidden">MediaJack</span>
    </button>
    <nav class="grid gap-[5px] max-tablet:flex max-tablet:flex-1 max-tablet:justify-end max-tablet:gap-[3px]" aria-label="Main navigation">
      {#each nav as entry}
        <button aria-current={page.url.pathname === entry.href ? 'page' : undefined} class={cn(navItem, '[&_svg]:opacity-86 max-tablet:min-h-[38px] max-tablet:w-[38px] max-tablet:justify-center max-tablet:p-0', page.url.pathname === entry.href && navActive)} onclick={() => void goto(entry.href)}>
          <entry.icon size={17} /><span class="max-tablet:hidden">{entry.label}</span>
        </button>
      {/each}
    </nav>
    <div class="mt-[37px] grid gap-[5px] max-tablet:hidden">
      <SectionLabel>Media</SectionLabel>
      {#each mediaNav as media}
        {@const active = $selectedMedia === media.type && page.url.pathname === '/library'}
        <button class={cn(navItem, 'group min-h-[37px] rounded-[8px]', active && navActive)} onclick={() => chooseMedia(media.type)}>
          <TypeSymbol type={media.type} /><span>{media.label}</span><span class={cn('ml-auto text-[12px] text-quiet opacity-0 transition-opacity duration-150 ease-[ease] group-hover:opacity-100', active && 'opacity-100')}>{$items.filter((item) => item.mediaType === media.type).length}</span>
        </button>
      {/each}
    </div>
    <div class="mt-[29px] grid gap-[5px] max-tablet:hidden">
      <SectionLabel>Your lists</SectionLabel>
      {#each $lists.slice(0, 2) as listItem}
        <button class={cn(navItem, 'min-h-[34px]')} onclick={() => void goto('/lists')}>{listItem.name}</button>
      {/each}
    </div>
    <div class="mt-auto flex items-start gap-[9px] px-[7px] pt-[15px] text-[12px] leading-[1.65] text-muted-foreground max-tablet:hidden">
      <span class="mt-1.5 size-[7px] flex-none rounded-full bg-mint shadow-[0_0_9px_rgba(40,230,193,0.45)]"></span>
      <div><strong class="block font-normal">Stored on this device only.</strong><span class="block">Sync is off.</span></div>
    </div>
  </aside>

  <main class="ml-[272px] min-h-screen max-laptop:ml-[224px] max-tablet:ml-0">
    {#if $loading}
      <div class="flex min-h-screen items-center justify-center gap-3 text-[14px] text-muted-foreground"><span class="size-[19px] animate-[spin_0.8s_linear_infinite] rounded-full border-2 border-[#524593] border-t-pink"></span>Opening your library…</div>
    {:else}
      <slot />
    {/if}
  </main>
</div>

<AddItemDialog />
{#if $errorMessage}<div class={cn(toast, 'bottom-[76px] border-[#9c495e] bg-[#52213a] text-[#ffced2]')} role="alert">{$errorMessage}</div>{/if}
{#if $notice}<div class={toast} role="status">{$notice}</div>{/if}
