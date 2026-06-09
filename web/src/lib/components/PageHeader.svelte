<script lang="ts">
	import { cn } from "$lib/utils";
	import type { Snippet } from "svelte";

	interface Props {
		title: string;
		/** Optional supporting line under the title. */
		subtitle?: string;
		/** "md" = compact in-page header (dashboard, default); "lg" = large standalone header (settings). */
		size?: "md" | "lg";
		align?: "left" | "center";
		/** Right-aligned controls (timeframe, primary action…). Omit for a plain title block. */
		actions?: Snippet;
		class?: string;
	}

	let { title, subtitle, size = "md", align = "left", actions, class: className }: Props = $props();

	const lg = $derived(size === "lg");
	const center = $derived(align === "center");

	const innerClass = $derived(
		lg
			? cn("flex flex-col gap-2", center && "items-center")
			: cn("space-y-1", center && "flex flex-col items-center")
	);
</script>

<header
	class={cn(
		lg && "mb-12",
		center
			? "text-center"
			: actions && cn("flex flex-wrap justify-between", lg ? "items-end gap-4" : "items-center gap-3"),
		className
	)}
>
	<div class={innerClass}>
		<h1 class={cn("font-semibold tracking-tight text-foreground", lg ? "text-2xl sm:text-3xl" : "text-2xl")}>
			{title}
		</h1>
		{#if subtitle}
			<p class={cn(lg ? "text-muted-foreground" : "text-sm text-muted-foreground", center && "max-w-xl text-balance")}>
				{subtitle}
			</p>
		{/if}
	</div>

	{#if actions}
		<div class="flex items-center gap-2">{@render actions()}</div>
	{/if}
</header>
