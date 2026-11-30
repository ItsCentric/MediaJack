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
