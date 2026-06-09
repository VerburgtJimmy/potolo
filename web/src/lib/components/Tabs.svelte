<!-- In-place tab switcher (underline style). Bind `value`; the parent renders the
     panel for the active id. No reload. -->
<script lang="ts">
	import { cn } from "$lib/utils";

	let {
		tabs,
		value = $bindable(),
		class: className
	}: { tabs: { id: string; label: string }[]; value: string; class?: string } = $props();
</script>

<div role="tablist" class={cn("flex gap-1 overflow-x-auto border-b border-border", className)}>
	{#each tabs as t (t.id)}
		<button
			type="button"
			role="tab"
			aria-selected={value === t.id}
			onclick={() => (value = t.id)}
			class={cn(
				"-mb-px shrink-0 border-b-2 px-3 py-2 text-sm transition-colors duration-200 ease-out hover:cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
				value === t.id
					? "border-primary font-medium text-foreground"
					: "border-transparent text-muted-foreground hover:text-foreground"
			)}
		>
			{t.label}
		</button>
	{/each}
</div>
