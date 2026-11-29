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

<section class="page-section">
  <header class="page-heading split-heading">
    <div><p class="eyebrow">Curate your own collections</p><h1>Lists</h1></div>
    <Button onclick={() => (creating = !creating)}><Plus size={16} /> New list</Button>
  </header>
  {#if creating}
    <form class="create-list-form" method="POST" use:enhance>
      <label for="list-name">List name</label>
      <Input id="list-name" name="name" bind:value={$form.name} placeholder="e.g. Cozy weekends" maxlength={60} aria-invalid={$errors.name ? 'true' : undefined} />
      <Button type="submit">Create list</Button>
    </form>
    {#if $errors.name}<div class="inline-alert" role="alert">{$errors.name[0]}</div>{/if}
    {#if $message}<div class="inline-alert" role="alert">{$message}</div>{/if}
  {/if}
  {#if error}<div class="inline-alert" role="alert">{error}</div>{/if}
  {#if $lists.length}
    <div class="list-layout">
      <div class="list-picker">
        {#each $lists as list}
          <button class:list-active={selectedId === list.id} onclick={() => (selectedId = list.id)}>
            <span class="list-card-icon"><ListPlus size={18} /></span>
            <span><strong>{list.name}</strong><small>{list.itemIds.length} items</small></span><span class="list-arrow">›</span>
          </button>
        {/each}
      </div>
      {#if activeList}
        <section class="list-detail panel">
          <div class="list-detail-heading">
            <div><p class="eyebrow">Your collection</p><h2>{activeList.name}</h2></div>
            <Select.Root type="single" value="" onValueChange={(itemId) => { const item = candidates.find((entry) => entry.id === itemId); if (item) void addItem(item) }}>
              <Select.Trigger class="select-wrap" aria-label="Add item to this list" disabled={!candidates.length}>Add an item…</Select.Trigger>
              <Select.Content align="end">
                {#each candidates as item}<Select.Item value={item.id} label={item.title} />{/each}
              </Select.Content>
            </Select.Root>
          </div>
          {#if activeList.itemIds.length}
            <div class="list-items">
              {#each activeList.itemIds as itemId}
                {@const item = $items.find((entry) => entry.id === itemId)}
                {#if item}<div class="list-item-row"><span><strong>{item.title}</strong><small>{mediaLabel(item.mediaType)} · {item.statusName}</small></span></div>{/if}
              {/each}
            </div>
          {:else}
            <div class="list-empty"><ListPlus size={24} /><strong>This list is ready for its first pick.</strong><span>Use the menu above to add something from your library.</span></div>
          {/if}
        </section>
      {/if}
    </div>
  {:else}
    <div class="empty-state"><span class="empty-icon"><List size={24} /></span><h2>Your collections start here</h2><p>Make a list for date night, comfort picks, or anything you like.</p><Button onclick={() => (creating = true)}><Plus size={16} /> Create a list</Button></div>
  {/if}
</section>
