<script lang="ts">
  import { List, ListPlus, Plus } from '@lucide/svelte'
  import { mediaLabel, type MediaItem } from '@mediajack/core'
  import { Button } from '#lib/components/ui/button'
  import { Input } from '#lib/components/ui/input'
  import { addItemToSelectedList, createCollection, items, lists } from '#lib/media-state'

  let selectedId = ''
  let newName = ''
  let creating = false
  let error = ''

  $: activeList = $lists.find((list) => list.id === selectedId) ?? $lists[0]
  $: if (!$lists.some((list) => list.id === selectedId)) selectedId = $lists[0]?.id ?? ''

  async function saveList(event: SubmitEvent): Promise<void> {
    event.preventDefault()
    const name = newName.trim()
    if (!name) return
    try {
      const created = await createCollection(name)
      selectedId = created.id
      newName = ''
      creating = false
      error = ''
    } catch (reason) {
      error = reason instanceof Error ? reason.message : 'Unable to create the list.'
    }
  }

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
    <form class="create-list-form" onsubmit={saveList}>
      <label for="list-name">List name</label>
      <Input id="list-name" bind:value={newName} placeholder="e.g. Cozy weekends" maxlength="60" />
      <Button type="submit">Create list</Button>
    </form>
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
            <label class="select-wrap"><span class="sr-only">Add item to this list</span>
              <select value="" onchange={(event) => { const item = $items.find((entry) => entry.id === event.currentTarget.value); if (item) void addItem(item) }}>
                <option value="" disabled>Add an item…</option>
                {#each $items.filter((item) => !activeList.itemIds.includes(item.id)) as item}<option value={item.id}>{item.title}</option>{/each}
              </select>
            </label>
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
