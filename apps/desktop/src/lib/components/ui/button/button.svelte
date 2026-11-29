<script lang="ts">
  import type { Snippet } from 'svelte'
  import { cn } from '#lib/utils'

  type Variant = 'default' | 'outline' | 'ghost' | 'destructive'
  type Size = 'default' | 'sm' | 'icon'

  let {
    variant = 'default',
    size = 'default',
    children,
    class: className = '',
    type = 'button',
    ...rest
  }: {
    variant?: Variant
    size?: Size
    children?: Snippet
    class?: string
    type?: 'button' | 'submit' | 'reset'
    [key: string]: unknown
  } = $props()

  const variantClass: Record<Variant, string> = {
    default: 'button-primary',
    outline: 'button-outline',
    ghost: 'button-ghost',
    destructive: 'button-outline danger-button',
  }
</script>

<button
  class={cn('button', variantClass[variant], size === 'sm' && 'button-small', size === 'icon' && 'icon-button', className)}
  {type}
  {...rest}
>
  {@render children?.()}
</button>
