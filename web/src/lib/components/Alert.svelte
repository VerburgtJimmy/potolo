<script lang="ts">
	import { cn } from "$lib/utils";
	import type { Snippet } from "svelte";

	type Tone = "destructive" | "success" | "info" | "warning";

	let {
		tone = "info",
		class: className,
		children
	}: { tone?: Tone; class?: string; children: Snippet } = $props();

	const tones: Record<Tone, string> = {
		destructive: "bg-destructive/10 text-destructive-foreground",
		success: "bg-success/10 text-success-foreground",
		info: "bg-info/10 text-info-foreground",
		warning: "bg-warning/10 text-warning-foreground"
	};
</script>

<div role="alert" aria-live="polite" class={cn("rounded-md px-3 py-2.5 text-sm", tones[tone], className)}>
	{@render children()}
</div>
