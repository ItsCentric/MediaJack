<script lang="ts">
  import { X } from '@lucide/svelte'
  import { defaults, superForm } from 'sveltekit-superforms'
  import { zod4, zod4Client } from 'sveltekit-superforms/adapters'
  import { builtInStatuses, formatOwnership, mediaLabel, mediaTypes, type MediaType, type NewItem, type Ownership } from '@mediajack/core'
  import { Button } from '#lib/components/ui/button'
  import * as Dialog from '#lib/components/ui/dialog'
  import { Input } from '#lib/components/ui/input'
  import * as Select from '#lib/components/ui/select'
  import { addDialog, addLibraryItem, lists, notify } from '#lib/media-state'
  import type { Entry } from '#lib/media-state'
  import { addItemSchema, type AddItemForm } from '#lib/schemas'

  const ownershipOptions: Ownership[] = ['owned', 'used_to_own', 'borrowed', 'rented', 'subscription', 'not_owned']
  const locationLabels = { home: 'At home', theatre: 'In theatre' } as const

  let lastEntry: Entry | null = null
  let addAnother = false
  let showMore = false

  const { form, errors, message, submitting, enhance, reset } = superForm(defaults(zod4(addItemSchema)), {
    SPA: true,
    validators: zod4Client(addItemSchema),
    resetForm: false,
    taintedMessage: null,
    onSubmit({ submitter }) {
      addAnother = submitter?.getAttribute('value') === 'another'
    },
    async onUpdate({ form: result }) {
      if (!result.valid) return
      const data = result.data
      const source = $addDialog
      try {
        await addLibraryItem(toNewItem(data, source))
      } catch (reason) {
        result.message = reason instanceof Error ? reason.message : 'Unable to save this item.'
        return
      }
      if (addAnother) {
        const [, status] = builtInStatuses[data.mediaType]
        result.data = {
          ...data,
          title: '',
          year: undefined,
          statusName: status.name,
          statusBase: status.base,
          progress: 0,
          total: undefined,
          platform: '',
          store: '',
        }
        return
      }
      addDialog.set(null)
      notify(`${data.title} added to your library`)
    },
  })

  $: if ($addDialog && $addDialog !== lastEntry) openWith($addDialog)
  $: statusChoices = builtInStatuses[$form.mediaType]

  function defaultOwnership(mediaType: MediaType): Ownership {
    return mediaType === 'show' ? 'subscription' : mediaType === 'movie' ? 'not_owned' : 'owned'
  }

  function openWith(entry: Entry): void {
    lastEntry = entry
    const mediaType = entry.mediaType ?? 'game'
    const [, status] = builtInStatuses[mediaType]
    const data: AddItemForm = {
      title: entry.title ?? '',
      mediaType,
      year: entry.year,
      statusName: entry.statusName ?? status.name,
      statusBase: entry.statusBase ?? status.base,
      startedOn: new Date().toISOString().slice(0, 10),
      progress: entry.progress ?? 0,
      total: entry.total,
      platform: entry.platform ?? '',
      ownership: entry.ownership ?? defaultOwnership(mediaType),
      store: entry.store ?? '',
      location: entry.location ?? 'home',
    }
    reset({ data, newState: data })
    showMore = false
  }

  function updateMediaType(value: MediaType): void {
    const [, status] = builtInStatuses[value]
    $form.mediaType = value
    $form.statusName = status.name
    $form.statusBase = status.base
  }

  function toNewItem(data: AddItemForm, source: Entry | null): NewItem {
    return {
      mediaType: data.mediaType,
      title: data.title,
      year: data.year ?? undefined,
      statusName: data.statusName,
      statusBase: data.statusBase,
      progress: data.mediaType === 'show' ? data.progress : undefined,
      total: data.mediaType === 'show' ? (data.total ?? undefined) : undefined,
      platform: data.platform || undefined,
      ownership: data.statusBase === 'wishlist' ? undefined : data.ownership,
      store: data.store || undefined,
      timeHours: source && 'timeHours' in source ? source.timeHours : undefined,
      location: data.mediaType === 'movie' ? data.location : undefined,
      franchise: source && 'franchise' in source ? source.franchise : undefined,
      summary: source && 'summary' in source ? source.summary : undefined,
      startedOn: data.statusBase === 'active' ? data.startedOn : undefined,
    }
  }
  import InlineAlert from '#lib/components/InlineAlert.svelte'
</script>

<Dialog.Root open={$addDialog !== null} onOpenChange={(open) => { if (!open) addDialog.set(null) }}>
  <Dialog.Content class="add-modal gap-0 p-0 text-[length:inherit] leading-[inherit] sm:max-w-[1050px]" showCloseButton={false}>
      <header class="modal-heading">
        <div>
          <p class="eyebrow">Make it yours</p>
          <Dialog.Title class="leading-[inherit] [font-weight:inherit]">{#snippet child({ props })}<h2 {...props}>Add to library</h2>{/snippet}</Dialog.Title>
        </div>
        <Dialog.Close class="icon-button close-modal" aria-label="Close dialog"><X size={20} /></Dialog.Close>
      </header>
      <form class="add-item-form" method="POST" use:enhance>
      <div class="modal-content">
        <div class="modal-cover"><span class="cover-initial">{$form.title.trim().charAt(0).toUpperCase() || 'J'}</span></div>
        <div class="add-form">
          <div class="form-intro">
            <div class="form-title-inputs">
              <label><span class="sr-only">Title</span><Input name="title" bind:value={$form.title} class="title-input" placeholder="Title" maxlength={160} aria-invalid={$errors.title ? 'true' : undefined} /></label>
              <Select.Root type="single" name="mediaType" value={$form.mediaType} onValueChange={(value) => updateMediaType(value as MediaType)}>
                <Select.Trigger class="w-full" aria-label="Media type">{mediaLabel($form.mediaType)}</Select.Trigger>
                <Select.Content>
                  {#each mediaTypes as media}<Select.Item value={media.id} label={mediaLabel(media.id)} />{/each}
                </Select.Content>
              </Select.Root>
              <label class="year-input"><span class="sr-only">Release year</span><Input name="year" type="number" bind:value={$form.year} min="1800" max="2200" placeholder="Year" aria-invalid={$errors.year ? 'true' : undefined} /></label>
            </div>
            <span class="field-label">Status</span>
            <div class="status-choices">
              {#each statusChoices as status}
                <button type="button" class:choice-selected={$form.statusName === status.name} onclick={() => { $form.statusName = status.name; $form.statusBase = status.base }}>{status.name}</button>
              {/each}
            </div>
            {#if $form.statusBase === 'active'}
              <label class="form-field"><span>Start date</span><Input name="startedOn" type="date" bind:value={$form.startedOn} /></label>
            {/if}
            {#if $form.mediaType === 'show' && $form.statusBase !== 'wishlist' && $form.statusBase !== 'planned'}
              <div class="form-pair">
                <label class="form-field progress-field"><span>Progress</span><div class="progress-entry"><Input name="progress" type="number" bind:value={$form.progress} min="0" max={$form.total} /><span>of</span><Input name="total" type="number" bind:value={$form.total} min="1" placeholder="episodes" /></div></label>
              </div>
            {/if}
            {#if $form.mediaType === 'game' && $form.statusBase !== 'wishlist' && $form.statusBase !== 'planned'}
              <label class="form-field"><span>Platform</span><Input name="platform" bind:value={$form.platform} placeholder="PC, Switch, PS5…" /></label>
            {/if}
            {#if $form.mediaType === 'movie' && $form.statusBase === 'finished'}
              <div class="form-field">
                <span id="location-label">Watched where</span>
                <Select.Root type="single" name="location" bind:value={$form.location}>
                  <Select.Trigger class="w-full" aria-labelledby="location-label">{locationLabels[$form.location]}</Select.Trigger>
                  <Select.Content>
                    {#each Object.entries(locationLabels) as [value, label]}<Select.Item {value} {label} />{/each}
                  </Select.Content>
                </Select.Root>
              </div>
            {/if}
            {#if $form.statusBase !== 'wishlist'}
              <div class="form-pair">
              <div class="form-field">
                <span id="ownership-label">Ownership</span>
                <Select.Root type="single" name="ownership" bind:value={$form.ownership}>
                  <Select.Trigger class="w-full" aria-labelledby="ownership-label">{formatOwnership($form.ownership)}</Select.Trigger>
                  <Select.Content>
                    {#each ownershipOptions as value}<Select.Item {value} label={formatOwnership(value)} />{/each}
                  </Select.Content>
                </Select.Root>
              </div>
              <label class="form-field"><span>{$form.mediaType === 'game' ? 'Store or launcher' : 'Service or store'}</span><Input name="store" bind:value={$form.store} placeholder={$form.mediaType === 'game' ? 'Steam, GOG…' : 'Netflix, Blu-ray…'} /></label>
              </div>
              <p class="helper-text">Ownership and service are remembered with each copy.</p>
            {/if}
            <button class="text-link" type="button" onclick={() => (showMore = !showMore)}>{showMore ? 'Less details' : 'More details'}: notes, tags, lists</button>
            {#if showMore}<div class="future-fields panel"><p>Notes, tags and custom fields are part of the schema and will be added to the next editing pass.</p>{#if $lists.length}<div class="future-list-links">{#each $lists as list}<span>{list.name}</span>{/each}</div>{/if}</div>{/if}
            {#each [...($errors.title ?? []), ...($errors.year ?? []), ...($errors.progress ?? []), ...($errors.total ?? [])] as fieldError}<InlineAlert>{fieldError}</InlineAlert>{/each}
            {#if $message}<InlineAlert>{$message}</InlineAlert>{/if}
          </div>
        </div>
      </div>
      <footer class="modal-footer">
        <!-- Primary first in DOM so Enter submits with it; row-reverse keeps the visual order. -->
        <Button type="submit" name="intent" value="close" disabled={$submitting}>{$submitting ? 'Saving…' : 'Add to library'}</Button>
        <Button type="submit" name="intent" value="another" variant="outline" disabled={$submitting}>Add and add another</Button>
      </footer>
      </form>
  </Dialog.Content>
</Dialog.Root>

<style>
  /* The form only scopes submission; let modal layout pass through it. */
  .add-item-form {
    display: contents;
  }
</style>
