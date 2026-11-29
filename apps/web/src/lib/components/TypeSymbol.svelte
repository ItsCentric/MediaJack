<script lang="ts">
  import { mediaTypes, type MediaType } from '@mediajack/core'
  import { mediaColor } from '#lib/media-style'
  import { cn } from '#lib/utils'

  let { type, class: className }: { type: MediaType; class?: string } = $props()
  const symbol = $derived(mediaTypes.find((media) => media.id === type)?.symbol)
</script>

<span class={cn('inline-flex w-4 items-center justify-center text-[13px]', mediaColor[type].text, className)} aria-hidden="true">{symbol}</span>
