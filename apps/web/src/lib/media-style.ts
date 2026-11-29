import type { MediaType } from '@mediajack/core'

/** Per-media-type accent colours as Tailwind classes (full strings so Tailwind can detect them). */
export const mediaColor: Record<MediaType, { text: string; bg: string }> = {
  game: { text: 'text-mint', bg: 'bg-mint' },
  show: { text: 'text-lilac', bg: 'bg-lilac' },
  movie: { text: 'text-yellow', bg: 'bg-yellow' },
}
