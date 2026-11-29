<script lang="ts">
  import { Search, Plus } from '@lucide/svelte'
  import { Button } from '#lib/components/ui/button'
  import { addDialog } from '#lib/media-state'

</script>

<section class="page-section search-page">
  <header class="page-heading">
    <p class="eyebrow">Your next favorite is out there</p>
    <h1>Search</h1>
    <p class="page-description">Search TMDB for shows and movies, or IGDB for games. Provider lookup is not configured yet.</p>
  </header>
  <div class="empty-search search-unavailable">
    <Search size={23} />
    <strong>Metadata search is coming in the provider phase</strong>
    <span>No catalog entries are bundled, and MediaJack does not send library data to a provider.</span>
  </div>
  <div class="manual-add-callout">
    <span>Want to track something now? Add it manually.</span>
    <Button variant="outline" onclick={() => addDialog.set({ mediaType: 'game', title: '', statusName: 'Backlog', statusBase: 'planned' })}>
      <Plus size={16} /> Add manually
    </Button>
  </div>
</section>
