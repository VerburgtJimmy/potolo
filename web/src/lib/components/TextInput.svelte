<script lang="ts">
	import { cn } from "$lib/utils";
	import type { HTMLInputAttributes } from "svelte/elements";

	let {
		label,
		name,
		error,
		class: className,
		...rest
	}: { label: string; name: string; error?: string; class?: string } & Omit<
		HTMLInputAttributes,
		"name" | "class"
	> = $props();

	const errorId = $derived(error ? `${name}-error` : undefined);
</script>

<div class="space-y-1">
	<label for={name} class="text-sm font-medium">{label}</label>
	<input
		id={name}
		{name}
		aria-describedby={errorId}
		aria-invalid={error ? "true" : undefined}
		class={cn(
			"w-full rounded-md border border-input bg-card px-3 py-2.5 text-sm",
			"focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
			error && "border-destructive",
			className
		)}
		{...rest}
	/>
	{#if error}
		<p id={errorId} class="text-xs text-destructive-foreground" role="alert">{error}</p>
	{/if}
</div>
