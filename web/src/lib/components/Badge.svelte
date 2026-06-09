<script lang="ts">
	import { cn } from "$lib/utils";
	import type { Snippet } from "svelte";

	type Tone = "neutral" | "primary" | "success" | "destructive" | "warning" | "info";

	let {
		tone = "neutral",
		class: className,
		children
	}: { tone?: Tone; class?: string; children: Snippet } = $props();

	const tones: Record<Tone, string> = {
		neutral: "bg-muted text-muted-foreground",
		primary: "bg-primary/15 text-primary",
		success: "bg-success/15 text-success-foreground",
		destructive: "bg-destructive/10 text-destructive-foreground",
		warning: "bg-warning/15 text-warning-foreground",
		info: "bg-info/15 text-info-foreground"
	};
</script>

<span class={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", tones[tone], className)}>
	{@render children()}
</span>
