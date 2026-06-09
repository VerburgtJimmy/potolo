<script lang="ts">
	import { cn } from "$lib/utils";
	import type { Snippet } from "svelte";

	let { class: className, children }: { class?: string; children: Snippet } = $props();
</script>

<dl class={cn("mb-8 flex flex-wrap gap-x-10 gap-y-2.5 px-1", className)}>
	{@render children()}
</dl>
