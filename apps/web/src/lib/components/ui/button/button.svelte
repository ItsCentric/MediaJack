<script lang="ts" module>
	import { type VariantProps, tv } from "tailwind-variants";
	import { cn, type WithElementRef } from "#lib/utils.js";
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from "svelte/elements";

	// Styled to MediaJack's established button design (pill-ish, bold, lift on hover).
	// Focus uses the app-wide `button:focus-visible` outline from app.css.
	export const buttonVariants = tv({
		base: "group/button inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[11px] border border-transparent text-sm font-bold transition-[transform,background-color,border-color] duration-150 select-none hover:not-disabled:-translate-y-px disabled:cursor-wait disabled:opacity-65 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0",
		variants: {
			variant: {
				default: "border-primary bg-primary text-[#180e23] hover:not-disabled:bg-[#ff72b1]",
				outline: "border-[#6454bf] bg-transparent text-foreground hover:not-disabled:bg-[rgba(108,91,196,0.12)]",
				secondary: "bg-secondary text-secondary-foreground hover:not-disabled:bg-[#322b66]",
				ghost: "bg-transparent text-(--muted) hover:not-disabled:bg-[rgba(69,59,149,0.3)] hover:not-disabled:text-foreground",
				destructive: "border-[#9c495e] bg-transparent text-[#ffb4bc] hover:not-disabled:bg-[rgba(156,73,94,0.15)]",
				link: "text-primary underline-offset-4 hover:underline",
			},
			size: {
				default: "min-h-[43px] px-[17px]",
				xs: "min-h-7 gap-1 px-2 text-xs",
				sm: "min-h-[34px] px-[11px]",
				lg: "min-h-12 px-5",
				icon: "size-[39px] rounded-full",
				"icon-xs": "size-6 rounded-full",
				"icon-sm": "size-8 rounded-full",
				"icon-lg": "size-11 rounded-full",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "default",
		},
	});

	export type ButtonVariant = VariantProps<typeof buttonVariants>["variant"];
	export type ButtonSize = VariantProps<typeof buttonVariants>["size"];

	export type ButtonProps = WithElementRef<HTMLButtonAttributes> &
		WithElementRef<HTMLAnchorAttributes> & {
			variant?: ButtonVariant;
			size?: ButtonSize;
		};
</script>

<script lang="ts">
	let {
		class: className,
		variant = "default",
		size = "default",
		ref = $bindable(null),
		href = undefined,
		type = "button",
		disabled,
		children,
		...restProps
	}: ButtonProps = $props();
</script>

{#if href}
	<a
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		href={disabled ? undefined : href}
		aria-disabled={disabled}
		role={disabled ? "link" : undefined}
		tabindex={disabled ? -1 : undefined}
		{...restProps}
	>
		{@render children?.()}
	</a>
{:else}
	<button
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		{type}
		{disabled}
		{...restProps}
	>
		{@render children?.()}
	</button>
{/if}
