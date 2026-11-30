<script lang="ts">
  import type { Snippet } from 'svelte'
  import { cn } from '#lib/utils'

  let { class: className, children }: { class?: string; children: Snippet } = $props()
</script>

<section class={cn('mx-auto w-[min(100%,1680px)] px-[clamp(28px,3vw,58px)] pt-[35px] pb-[70px] max-tablet:px-[17px] max-tablet:pt-6 max-tablet:pb-[55px]', className)}>
  {@render children()}
</section>
