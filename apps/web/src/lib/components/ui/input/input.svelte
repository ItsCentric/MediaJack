<script lang="ts">
  import { cn } from '#lib/utils'

  let {
    value = $bindable(),
    class: className = '',
    ...rest
  }: { value?: string | number | null; class?: string; [key: string]: unknown } = $props()
</script>

<input class={cn('mj-input', className)} bind:value {...rest} />

<style>
  .mj-input {
    min-width: 0;
  }
</style>
