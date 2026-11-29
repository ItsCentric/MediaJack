<script lang="ts">
  import type { Snippet } from 'svelte'
  import { cn } from '#lib/utils'

  let {
    children,
    class: className = '',
    ...rest
  }: { children?: Snippet; class?: string; [key: string]: unknown } = $props()
</script>

<span class={cn('mj-badge', className)} {...rest}>
  {@render children?.()}
</span>
