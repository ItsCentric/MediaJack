<script lang="ts">
  import Page from '#lib/components/Page.svelte'
  import PageHeader from '#lib/components/PageHeader.svelte'
  import { Monitor, Sparkles } from '@lucide/svelte'
  import { Card } from '#lib/components/ui/card'
  import SectionLabel from '#lib/components/SectionLabel.svelte'
  import { cn } from '#lib/utils'

  type Setting = { icon?: typeof Monitor; title: string; detail: string; value: string }

  const groups: { label: string; settings: Setting[] }[] = [
    {
      label: 'Storage & privacy',
      settings: [
        { icon: Monitor, title: 'On-device library', detail: 'Desktop data is stored in SQLite; browser preview data stays in browser storage.', value: 'Local only' },
        { icon: Sparkles, title: 'Privacy', detail: 'No account, analytics, or library uploads. Provider lookups are not connected.', value: 'Private' },
      ],
    },
    {
      label: 'Planned settings',
      settings: [
        { icon: Sparkles, title: 'Rating scale and theme', detail: 'Ratings use a 0–100 scale internally. Display-scale and theme controls are not implemented yet.', value: 'Coming later' },
        { icon: Monitor, title: 'Backups and export', detail: 'Automatic backups and versioned export/restore are still on the MVP backlog.', value: 'Coming later' },
      ],
    },
    {
      label: 'About',
      // No icon: rendered as the MediaJack "J" mark.
      settings: [{ title: 'MediaJack', detail: 'Jack of all trades · Version 0.1.0', value: 'MVP' }],
    },
  ]
</script>

<Page>
  <PageHeader eyebrow="Make MediaJack yours" title="Settings" description="A few useful things for your local library." />
  {#each groups as group}
    <section class="my-[30px] grid gap-[9px]">
      <SectionLabel class="pl-0.5">{group.label}</SectionLabel>
      {#each group.settings as setting}
        <Card class="min-h-[73px] flex-row items-center gap-[13px] px-[15px] py-3">
          <span class={cn('grid size-[37px] flex-none place-items-center rounded-[11px] bg-[#30295f] text-lilac', !setting.icon && 'border border-[#6858ca] bg-[#211b49] font-bold text-pink')}>
            {#if setting.icon}<setting.icon size={18} />{:else}J{/if}
          </span>
          <span class="grid gap-1">
            <strong class="text-[13px] font-semibold">{setting.title}</strong>
            <small class="text-[12px] text-muted-foreground">{setting.detail}</small>
          </span>
          <span class="ml-auto rounded-full border border-line px-[9px] py-1.5 text-[11px] whitespace-nowrap text-muted-foreground">{setting.value}</span>
        </Card>
      {/each}
    </section>
  {/each}
</Page>
