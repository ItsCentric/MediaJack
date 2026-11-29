<script lang="ts">
  import type { Snippet } from 'svelte'
  import { cn } from '#lib/utils'

  let { class: className, children }: { class?: string; children: Snippet } = $props()
</script>

<p class={cn('mb-1.5 px-3 text-[11px] font-semibold tracking-[1.15px] text-muted-foreground uppercase', className)}>{@render children()}</p>
