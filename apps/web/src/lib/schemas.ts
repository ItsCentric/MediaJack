import { z } from 'zod'

const optionalNumber = (min: number, max?: number) => {
  let schema = z.number().int().min(min)
  if (max !== undefined) schema = schema.max(max)
  return schema.nullish()
}

export const addItemSchema = z.object({
  title: z.string().trim().min(1, 'Add a title to continue.').max(160),
  mediaType: z.enum(['game', 'show', 'movie']),
  year: optionalNumber(1800, 2200),
  statusName: z.string().min(1),
  statusBase: z.enum(['wishlist', 'planned', 'active', 'paused', 'stopped', 'finished']),
  startedOn: z.string(),
  progress: z.number().int().min(0).default(0),
  total: optionalNumber(1),
  platform: z.string().trim().max(80),
  ownership: z.enum(['owned', 'used_to_own', 'borrowed', 'rented', 'subscription', 'not_owned']),
  store: z.string().trim().max(80),
  location: z.enum(['home', 'theatre']),
})

export type AddItemForm = z.infer<typeof addItemSchema>

export const createListSchema = z.object({
  name: z.string().trim().min(1, 'Give your list a name.').max(60),
})
