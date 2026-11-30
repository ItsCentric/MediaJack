<script lang="ts">
  import type { Snippet } from 'svelte'
  import { cn } from '#lib/utils'

  let { class: className, children }: { class?: string; children: Snippet } = $props()
</script>

<p class={cn('mb-2 text-[11px] font-bold tracking-[1.15px] text-[#a7a0d2] uppercase', className)}>{@render children()}</p>
