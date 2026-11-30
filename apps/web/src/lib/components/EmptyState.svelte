<script lang="ts">
  import type { Component, Snippet } from 'svelte'

  let { icon: Icon, title, description, children }: { icon: Component<{ size?: number }>; title: string; description: string; children?: Snippet } = $props()
</script>

<div class="grid min-h-[340px] content-center justify-items-center px-5 py-[38px] text-center">
  <span class="grid size-[55px] place-items-center rounded-[17px] border border-line bg-panel text-lilac"><Icon size={24} /></span>
  <h2 class="mt-[19px] mb-[5px] font-display text-[20px]">{title}</h2>
  <p class="mb-5 text-[14px] text-muted-foreground">{description}</p>
  {@render children?.()}
</div>
