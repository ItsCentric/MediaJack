import type { MediaType, StatusBase } from '@mediajack/core'

/** Per-media-type accent colours as Tailwind classes (full strings so Tailwind can detect them). */
export const mediaColor: Record<MediaType, { text: string; bg: string }> = {
  game: { text: 'text-mint', bg: 'bg-mint' },
  show: { text: 'text-lilac', bg: 'bg-lilac' },
  movie: { text: 'text-yellow', bg: 'bg-yellow' },
}

/** Background colour of a status badge, by base status. */
export const statusColor: Record<StatusBase, string> = {
  active: 'bg-[#56db9a]',
  paused: 'bg-[#ffc64b]',
  finished: 'bg-[#77b5ff]',
  planned: 'bg-[#c9c7d8]',
  wishlist: 'bg-[#ef80ba]',
  stopped: 'bg-[#f16f76]',
}

/** Shared look for compact Select triggers (sort order, "add to list"). */
export const selectTriggerStyle =
  'relative inline-flex min-h-9 cursor-pointer gap-1.5 rounded-[9px] border-[#51449c] bg-[rgba(31,26,65,0.88)] py-0 pr-[9px] pl-3 text-[13px] text-muted-foreground dark:bg-[rgba(31,26,65,0.88)] dark:hover:bg-[rgba(31,26,65,0.88)]'
