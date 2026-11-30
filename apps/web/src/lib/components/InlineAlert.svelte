<script lang="ts">
  import type { Snippet } from 'svelte'

  let { children }: { children: Snippet } = $props()
</script>

<div class="my-[9px] rounded-[9px] border border-[rgba(255,122,132,0.55)] bg-[rgba(150,41,70,0.22)] px-3 py-2.5 text-[12px] text-[#ffb4bc]" role="alert">{@render children()}</div>
