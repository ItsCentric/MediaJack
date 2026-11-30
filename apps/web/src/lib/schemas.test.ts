import { describe, expect, it } from 'vitest'
import type { ZodType } from 'zod'
import { initialForm } from './add-item'
import { addItemSchema, createListSchema } from './schemas'

const valid = initialForm({ mediaType: 'game', title: 'Hades', statusName: 'Backlog', statusBase: 'planned' }, new Date('2026-11-30'))

/** The first error message for a field, or undefined when the field is valid. */
function errorFor(input: unknown, field: string, schema: ZodType = addItemSchema): string | undefined {
  const result = schema.safeParse(input)
  return result.success ? undefined : result.error.issues.find((issue) => issue.path[0] === field)?.message
}

describe('addItemSchema', () => {
  it('accepts a complete form', () => {
    expect(addItemSchema.safeParse(valid).success).toBe(true)
  })

  it('trims the title and requires one', () => {
    expect(addItemSchema.parse({ ...valid, title: '  Hades  ' }).title).toBe('Hades')
    expect(errorFor({ ...valid, title: '   ' }, 'title')).toBe('Add a title to continue.')
  })

  it('limits the title to 160 characters', () => {
    expect(errorFor({ ...valid, title: 'x'.repeat(160) }, 'title')).toBeUndefined()
    expect(errorFor({ ...valid, title: 'x'.repeat(161) }, 'title')).toBeDefined()
  })

  it.each([
    [1800, true],
    [2200, true],
    [1799, false],
    [2201, false],
    [2019.5, false],
    [null, true],
    [undefined, true],
  ])('year %s is valid: %s', (year, ok) => {
    expect(errorFor({ ...valid, year }, 'year') === undefined).toBe(ok)
  })

  it('needs at least one episode in a total and no negative progress', () => {
    expect(errorFor({ ...valid, total: 0 }, 'total')).toBeDefined()
    expect(errorFor({ ...valid, total: 1 }, 'total')).toBeUndefined()
    expect(errorFor({ ...valid, progress: -1 }, 'progress')).toBeDefined()
  })

  it('only accepts known status bases, ownership and locations', () => {
    expect(errorFor({ ...valid, statusBase: 'someday' }, 'statusBase')).toBeDefined()
    expect(errorFor({ ...valid, ownership: 'stolen' }, 'ownership')).toBeDefined()
    expect(errorFor({ ...valid, location: 'airplane' }, 'location')).toBeDefined()
  })
})

describe('createListSchema', () => {
  it('trims the name and requires one', () => {
    expect(createListSchema.parse({ name: ' Cozy weekend ' }).name).toBe('Cozy weekend')
    expect(errorFor({ name: '  ' }, 'name', createListSchema)).toBe('Give your list a name.')
  })

  it('limits the name to 60 characters', () => {
    expect(createListSchema.safeParse({ name: 'x'.repeat(60) }).success).toBe(true)
    expect(createListSchema.safeParse({ name: 'x'.repeat(61) }).success).toBe(false)
  })
})
