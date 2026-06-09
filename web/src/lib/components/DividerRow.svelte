<script lang="ts">
	import { cn } from "$lib/utils";
	import type { Snippet } from "svelte";

	interface Props {
		title: string;
		body?: string;
		actions?: Snippet;
		expanded?: Snippet;
		class?: string;
	}

	let { title, body, actions, expanded, class: className }: Props = $props();
</script>

<section class={cn("flex flex-col border-t border-border px-1 py-6 last:pb-2", className)}>
	<div class="flex flex-wrap items-center justify-between gap-4">
		<div class="min-w-0 flex-1 basis-64">
			<h3 class="text-sm font-medium text-foreground">{title}</h3>
			{#if body}
				<p class="mt-0.5 text-pretty text-xs text-muted-foreground">{body}</p>
			{/if}
		</div>
		{#if actions}
			<div class="inline-flex shrink-0 items-center gap-1.5">{@render actions()}</div>
		{/if}
	</div>

	{#if expanded}
		<div class="mt-4 flex w-full flex-col gap-3">{@render expanded()}</div>
	{/if}
</section>
