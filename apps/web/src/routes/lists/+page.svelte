<script lang="ts">
  import { List, ListPlus, Plus } from '@lucide/svelte'
  import { mediaLabel, type MediaItem } from '@mediajack/core'
  import { Button } from '#lib/components/ui/button'
  import { Input } from '#lib/components/ui/input'
  import * as Select from '#lib/components/ui/select'
  import { defaults, superForm } from 'sveltekit-superforms'
  import { zod4, zod4Client } from 'sveltekit-superforms/adapters'
  import { addItemToSelectedList, createCollection, items, lists } from '#lib/media-state'
  import { createListSchema } from '#lib/schemas'
  import { Card } from '#lib/components/ui/card'
  import EmptyState from '#lib/components/EmptyState.svelte'
  import Eyebrow from '#lib/components/Eyebrow.svelte'
  import InlineAlert from '#lib/components/InlineAlert.svelte'
  import Page from '#lib/components/Page.svelte'
  import PageHeader from '#lib/components/PageHeader.svelte'
  import { cn } from '#lib/utils'
  import { selectTriggerStyle } from '#lib/media-style'

  const rowBase = 'flex items-center gap-3 border border-line-soft bg-[rgba(31,26,65,0.66)] p-2.5 text-left text-foreground'
  const rowTitle = 'text-[13px] font-semibold'
  const rowMeta = 'text-[11px] text-muted-foreground'

  let selectedId = ''
  let creating = false
  let error = ''

  const { form, errors, message, enhance } = superForm(defaults(zod4(createListSchema)), {
    SPA: true,
    validators: zod4Client(createListSchema),
    taintedMessage: null,
    async onUpdate({ form: result, cancel }) {
      if (!result.valid) return
      try {
        const created = await createCollection(result.data.name)
        selectedId = created.id
        creating = false
      } catch (reason) {
        // Keep what the user typed so they can retry.
        cancel()
        message.set(reason instanceof Error ? reason.message : 'Unable to create the list.')
      }
    },
  })

  $: activeList = $lists.find((list) => list.id === selectedId) ?? $lists[0]
  $: candidates = activeList ? $items.filter((item) => !activeList.itemIds.includes(item.id)) : []
  $: if (!$lists.some((list) => list.id === selectedId)) selectedId = $lists[0]?.id ?? ''

  async function addItem(item: MediaItem): Promise<void> {
    if (!activeList) return
    try {
      await addItemToSelectedList(activeList.id, item)
    } catch (reason) {
      error = reason instanceof Error ? reason.message : 'Unable to add this item.'
    }
  }
</script>

<Page>
  <PageHeader eyebrow="Curate your own collections" title="Lists">
    {#snippet actions()}<Button onclick={() => (creating = !creating)}><Plus size={16} /> New list</Button>{/snippet}
  </PageHeader>
  {#if creating}
    <form class="mb-[17px] flex items-center gap-2.5 rounded-[12px] border border-line bg-panel p-[13px] max-mobile:flex-col max-mobile:items-stretch" method="POST" use:enhance>
      <label class="text-[13px] text-muted-foreground" for="list-name">List name</label>
      <Input class="min-h-[41px] flex-auto rounded-[9px] border-[#49408f] bg-[#141126] px-[11px] py-0 text-foreground dark:bg-[#141126]" id="list-name" name="name" bind:value={$form.name} placeholder="e.g. Cozy weekends" maxlength={60} aria-invalid={$errors.name ? 'true' : undefined} />
      <Button type="submit">Create list</Button>
    </form>
    {#if $errors.name}<InlineAlert>{$errors.name[0]}</InlineAlert>{/if}
    {#if $message}<InlineAlert>{$message}</InlineAlert>{/if}
  {/if}
  {#if error}<InlineAlert>{error}</InlineAlert>{/if}
  {#if $lists.length}
    <div class="grid grid-cols-[minmax(210px,0.7fr)_minmax(0,1.6fr)] gap-3.5 max-tablet:grid-cols-1">
      <div class="grid content-start gap-2 max-tablet:flex max-tablet:overflow-x-auto">
        {#each $lists as list}
          <button class={cn(rowBase, 'min-h-[67px] cursor-pointer rounded-[12px] max-tablet:min-w-[185px]', selectedId === list.id && 'border-[#6959bf] bg-[#292354]')} onclick={() => (selectedId = list.id)}>
            <span class="grid size-[37px] place-items-center rounded-[10px] bg-[#38306e] text-[#d3a9ff]"><ListPlus size={18} /></span>
            <span class="grid gap-1"><strong class={rowTitle}>{list.name}</strong><small class={rowMeta}>{list.itemIds.length} items</small></span><span class="ml-auto text-[24px] leading-none text-quiet">›</span>
          </button>
        {/each}
      </div>
      {#if activeList}
        <Card class="block min-h-[260px] p-[17px]">
          <div class="mb-3 flex items-center justify-between gap-[15px] max-tablet:flex-col max-tablet:items-start">
            <div><Eyebrow class="mb-[3px]">Your collection</Eyebrow><h2 class="font-display text-[21px]">{activeList.name}</h2></div>
            <Select.Root type="single" value="" onValueChange={(itemId) => { const item = candidates.find((entry) => entry.id === itemId); if (item) void addItem(item) }}>
              <Select.Trigger class={selectTriggerStyle} aria-label="Add item to this list" disabled={!candidates.length}>Add an item…</Select.Trigger>
              <Select.Content align="end">
                {#each candidates as item}<Select.Item value={item.id} label={item.title} />{/each}
              </Select.Content>
            </Select.Root>
          </div>
          {#if activeList.itemIds.length}
            <div class="grid gap-[7px]">
              {#each activeList.itemIds as itemId}
                {@const item = $items.find((entry) => entry.id === itemId)}
                {#if item}<div class={cn(rowBase, 'min-h-[62px] w-full rounded-[9px]')}><span><strong class={rowTitle}>{item.title}</strong><small class={rowMeta}>{mediaLabel(item.mediaType)} · {item.statusName}</small></span></div>{/if}
              {/each}
            </div>
          {:else}
            <div class="grid min-h-[178px] content-center justify-items-center gap-[9px] text-center text-muted-foreground"><ListPlus class="text-lilac" size={24} /><strong class="text-[13px] text-foreground">This list is ready for its first pick.</strong><span class="text-[12px]">Use the menu above to add something from your library.</span></div>
          {/if}
        </Card>
      {/if}
    </div>
  {:else}
    <EmptyState icon={List} title="Your collections start here" description="Make a list for date night, comfort picks, or anything you like.">
      <Button onclick={() => (creating = true)}><Plus size={16} /> Create a list</Button>
    </EmptyState>
  {/if}
</Page>
