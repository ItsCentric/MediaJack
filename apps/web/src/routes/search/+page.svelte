<script lang="ts">
  import { Search, Plus } from '@lucide/svelte'
  import { Button } from '#lib/components/ui/button'
  import { addDialog } from '#lib/media-state'
  import Page from '#lib/components/Page.svelte'
  import PageHeader from '#lib/components/PageHeader.svelte'
</script>

<Page class="max-w-[1300px]">
  <PageHeader class="mb-[23px]" eyebrow="Your next favorite is out there" title="Search" description="Search TMDB for shows and movies, or IGDB for games. Provider lookup is not configured yet." />
  <div class="mt-5 grid min-h-[260px] justify-items-center gap-2.5 rounded-[14px] border border-dashed border-line bg-[rgba(31,26,65,0.45)] p-7 text-center text-muted-foreground">
    <Search class="text-lilac" size={23} />
    <strong class="text-foreground">Metadata search is coming in the provider phase</strong>
    <span class="max-w-[430px] leading-[1.6]">No catalog entries are bundled, and MediaJack does not send library data to a provider.</span>
  </div>
  <div class="mt-[15px] flex min-h-[70px] items-center justify-between gap-3.5 rounded-[13px] border border-dashed border-[#5e4ead] px-[17px] py-3 text-[14px] text-muted-foreground max-mobile:flex-col max-mobile:items-start">
    <span>Want to track something now? Add it manually.</span>
    <Button variant="outline" onclick={() => addDialog.set({ mediaType: 'game', title: '', statusName: 'Backlog', statusBase: 'planned' })}>
      <Plus size={16} /> Add manually
    </Button>
  </div>
</Page>
