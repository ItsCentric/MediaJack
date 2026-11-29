<script lang="ts">
  import { X } from '@lucide/svelte'
  import { addItem } from '@mediajack/storage'
  import { builtInStatuses, mediaTypes, type MediaType, type NewItem, type Ownership, type StatusBase } from '@mediajack/core'
  import { Button } from '#lib/components/ui/button'
  import { Input } from '#lib/components/ui/input'
  import { addDialog, errorMessage, lists, notify, refresh } from '#lib/media-state'
  import type { Entry } from '#lib/media-state'

  let lastEntry: Entry | null = null
  let title = ''
  let mediaType: MediaType = 'game'
  let year: number | undefined
  let statusName = 'Backlog'
  let statusBase: StatusBase = 'planned'
  let startedOn = ''
  let progress = 0
  let total: number | undefined
  let platform = ''
  let ownership: Ownership = 'owned'
  let store = ''
  let location: 'home' | 'theatre' = 'home'
  let saving = false
  let showMore = false

  $: if ($addDialog && $addDialog !== lastEntry) resetForm($addDialog)
  $: statusChoices = builtInStatuses[mediaType]

  function resetForm(entry: Entry): void {
    lastEntry = entry
    title = entry.title ?? ''
    mediaType = entry.mediaType ?? 'game'
    year = entry.year
    statusName = entry.statusName ?? builtInStatuses[mediaType][1].name
    statusBase = entry.statusBase ?? builtInStatuses[mediaType][1].base
    startedOn = new Date().toISOString().slice(0, 10)
    progress = entry.progress ?? 0
    total = entry.total
    platform = entry.platform ?? ''
    ownership = entry.ownership ?? (mediaType === 'show' ? 'subscription' : mediaType === 'movie' ? 'not_owned' : 'owned')
    store = entry.store ?? ''
    location = entry.location ?? 'home'
    showMore = false
    errorMessage.set('')
  }

  function updateMediaType(value: MediaType): void {
    mediaType = value
    statusName = builtInStatuses[value][1].name
    statusBase = builtInStatuses[value][1].base
  }

  async function save(addAnother = false): Promise<void> {
    if (!title.trim()) {
      errorMessage.set('Add a title to continue.')
      return
    }
    saving = true
    errorMessage.set('')
    try {
      const source = $addDialog
      const newItem: NewItem = {
        mediaType,
        title: title.trim(),
        year,
        statusName,
        statusBase,
        progress: mediaType === 'show' ? progress : undefined,
        total: mediaType === 'show' ? total : undefined,
        platform: platform.trim() || undefined,
        ownership: statusBase === 'wishlist' ? undefined : ownership,
        store: store.trim() || undefined,
        timeHours: source && 'timeHours' in source ? source.timeHours : undefined,
        location: mediaType === 'movie' ? location : undefined,
        franchise: source && 'franchise' in source ? source.franchise : undefined,
        summary: source && 'summary' in source ? source.summary : undefined,
        startedOn: statusBase === 'active' ? startedOn : undefined,
      }
      await addItem(newItem)
      await refresh()
      if (addAnother) {
        title = ''
        year = undefined
        statusName = builtInStatuses[mediaType][1].name
        statusBase = builtInStatuses[mediaType][1].base
        progress = 0
        total = undefined
        platform = ''
        store = ''
        return
      }
      addDialog.set(null)
      notify(`${title.trim()} added to your library`)
    } catch (reason) {
      errorMessage.set(reason instanceof Error ? reason.message : 'Unable to save this item.')
    } finally {
      saving = false
    }
  }
</script>

{#if $addDialog}
  <div class="modal-backdrop" role="presentation" onclick={(event) => { if (event.target === event.currentTarget) addDialog.set(null) }}>
    <div class="add-modal" role="dialog" aria-modal="true" aria-labelledby="add-title" tabindex="-1">
      <header class="modal-heading">
        <div><p class="eyebrow">Make it yours</p><h2 id="add-title">Add to library</h2></div>
        <button class="icon-button close-modal" onclick={() => addDialog.set(null)} aria-label="Close dialog"><X size={20} /></button>
      </header>
      <div class="modal-content">
        <div class="modal-cover"><span class="cover-initial">{title.trim().charAt(0).toUpperCase() || 'J'}</span></div>
        <div class="add-form">
          <div class="form-intro">
            <div class="form-title-inputs">
              <label><span class="sr-only">Title</span><Input bind:value={title} class="title-input" placeholder="Title" maxlength="160" required /></label>
              <label><span class="sr-only">Media type</span>
                <select value={mediaType} onchange={(event) => updateMediaType(event.currentTarget.value as MediaType)}>
                  {#each mediaTypes as media}<option value={media.id}>{media.label.slice(0, -1)}</option>{/each}
                </select>
              </label>
              <label class="year-input"><span class="sr-only">Release year</span><Input type="number" bind:value={year} min="1800" max="2200" placeholder="Year" /></label>
            </div>
            <span class="field-label">Status</span>
            <div class="status-choices">
              {#each statusChoices as status}
                <button type="button" class:choice-selected={statusName === status.name} onclick={() => { statusName = status.name; statusBase = status.base }}>{status.name}</button>
              {/each}
            </div>
            {#if statusBase === 'active'}
              <label class="form-field"><span>Start date</span><Input type="date" bind:value={startedOn} /></label>
            {/if}
            {#if mediaType === 'show' && statusBase !== 'wishlist' && statusBase !== 'planned'}
              <div class="form-pair">
                <label class="form-field progress-field"><span>Progress</span><div class="progress-entry"><Input type="number" bind:value={progress} min="0" max={total} /><span>of</span><Input type="number" bind:value={total} min="1" placeholder="episodes" /></div></label>
              </div>
            {/if}
            {#if mediaType === 'game' && statusBase !== 'wishlist' && statusBase !== 'planned'}
              <label class="form-field"><span>Platform</span><Input bind:value={platform} placeholder="PC, Switch, PS5…" /></label>
            {/if}
            {#if mediaType === 'movie' && statusBase === 'finished'}
              <label class="form-field"><span>Watched where</span><select bind:value={location}><option value="home">At home</option><option value="theatre">In theatre</option></select></label>
            {/if}
            {#if statusBase !== 'wishlist'}
              <div class="form-pair">
              <label class="form-field"><span>Ownership</span><select bind:value={ownership}>
                <option value="owned">Owned</option><option value="used_to_own">Used to own</option><option value="borrowed">Borrowed</option><option value="rented">Rented</option><option value="subscription">Subscription</option><option value="not_owned">Not owned</option>
              </select></label>
              <label class="form-field"><span>{mediaType === 'game' ? 'Store or launcher' : 'Service or store'}</span><Input bind:value={store} placeholder={mediaType === 'game' ? 'Steam, GOG…' : 'Netflix, Blu-ray…'} /></label>
              </div>
              <p class="helper-text">Ownership and service are remembered with each copy.</p>
            {/if}
            <button class="text-link" type="button" onclick={() => (showMore = !showMore)}>{showMore ? 'Less details' : 'More details'}: notes, tags, lists</button>
            {#if showMore}<div class="future-fields panel"><p>Notes, tags and custom fields are part of the schema and will be added to the next editing pass.</p>{#if $lists.length}<div class="future-list-links">{#each $lists as list}<span>{list.name}</span>{/each}</div>{/if}</div>{/if}
            {#if $errorMessage}<div class="inline-alert" role="alert">{$errorMessage}</div>{/if}
          </div>
        </div>
      </div>
      <footer class="modal-footer">
        <Button variant="outline" disabled={saving} onclick={() => void save(true)}>Add and add another</Button>
        <Button disabled={saving} onclick={() => void save()}>{saving ? 'Saving…' : 'Add to library'}</Button>
      </footer>
    </div>
  </div>
{/if}
