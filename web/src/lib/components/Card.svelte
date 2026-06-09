<!-- The single canonical surface: hairline border + soft shadow (shadow-sm) on a
     white card. `interactive`/`href` lift to shadow-md on hover; `padded={false}`
     for cards with edge-to-edge tables/tabs. -->
<script lang="ts">
	import { cn } from "$lib/utils";
	import type { Snippet } from "svelte";
	import type { HTMLAnchorAttributes, HTMLAttributes } from "svelte/elements";

	interface BaseProps {
		interactive?: boolean;
		padded?: boolean;
		class?: string;
		children: Snippet;
	}
	type DivProps = BaseProps & Omit<HTMLAttributes<HTMLDivElement>, "class"> & { href?: undefined };
	type AnchorProps = BaseProps & Omit<HTMLAnchorAttributes, "class"> & { href: string };
	type Props = DivProps | AnchorProps;

	let { interactive = false, padded = true, href, class: className, children, ...rest }: Props = $props();

	const cls = $derived(
		cn(
			"rounded-xl border border-border bg-card shadow-sm",
			padded && "p-6",
			(href || interactive) && "transition-shadow duration-200 ease-out hover:shadow-md",
			href && "block",
			className
		)
	);
</script>

{#if href}
	<a {href} class={cls} {...rest as HTMLAnchorAttributes}>{@render children()}</a>
{:else}
	{@const divRest = rest as HTMLAttributes<HTMLDivElement>}
	<div class={cls} {...divRest}>{@render children()}</div>
{/if}
