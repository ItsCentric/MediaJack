// Shared class strings for controls styled the same way in several places.

/** Shared look for compact Select triggers (sort order, "add to list"). */
export const selectTriggerStyle =
  'relative inline-flex min-h-9 cursor-pointer gap-1.5 rounded-[9px] border-[#51449c] bg-[rgba(31,26,65,0.88)] py-0 pr-[9px] pl-3 text-[13px] text-muted-foreground dark:bg-[rgba(31,26,65,0.88)] dark:hover:bg-[rgba(31,26,65,0.88)]'

/**
 * Text inputs and Select triggers in forms (dark well, 41px tall). `outline-none!` keeps the
 * app-wide focus outline (unlayered in app.css, so it beats plain utilities) off these fields.
 */
export const fieldControl =
  'min-h-[41px] w-full min-w-0 rounded-[9px] border-[#49408f] bg-[#141126] px-[11px] py-0 text-foreground outline-none! dark:bg-[#141126]'

/** Extra classes for a Select trigger using `fieldControl`. */
export const fieldSelect = 'cursor-pointer appearance-none dark:hover:bg-[#141126]'

/** Borderless round icon button, e.g. a dialog's close button. */
export const ghostIconButton =
  'grid size-[39px] cursor-pointer place-items-center rounded-full border border-transparent bg-transparent text-muted-foreground transition-[background] duration-140 ease-[ease] hover:bg-[#453782]'
