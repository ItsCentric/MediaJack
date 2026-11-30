<script lang="ts">
  import type { Snippet } from 'svelte'
  import Eyebrow from '#lib/components/Eyebrow.svelte'
  import { cn } from '#lib/utils'

  let {
    eyebrow,
    title,
    description,
    actions,
    class: className,
  }: { eyebrow: string; title: string; description?: string; actions?: Snippet; class?: string } = $props()
</script>

{#snippet heading()}
  <Eyebrow>{eyebrow}</Eyebrow>
  <h1 class="font-display text-[clamp(31px,3vw,43px)] leading-[1.12] font-semibold tracking-[-1.35px] text-foreground max-mobile:text-[32px]">{title}</h1>
  {#if description}<p class="mt-2 text-[15px] text-muted-foreground">{description}</p>{/if}
{/snippet}

<header class={cn(actions ? 'mb-[25px] flex items-center justify-between gap-6' : 'mb-[27px]', className)}>
  {#if actions}
    <div>{@render heading()}</div>
    {@render actions()}
  {:else}
    {@render heading()}
  {/if}
</header>
