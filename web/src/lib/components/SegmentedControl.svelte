<!-- Part F.5: time-range switch. Link-based so it works without JS (SSR re-runs
     the load on navigation). Pass the current value to highlight the active one.
     Preserves other query params (e.g. vitals device/os/browser segment) when switching. -->
<script lang="ts">
	import { cn } from "$lib/utils";
	import { page } from "$app/state";

	let {
		options,
		value,
		param = "range"
	}: { options: { value: string; label: string }[]; value: string; param?: string } = $props();

	function hrefFor(v: string) {
		const sp = new URLSearchParams(page.url.search);
		sp.set(param, v);
		return `?${sp.toString()}`;
	}
</script>

<div class="inline-flex rounded-md border border-border bg-card p-0.5">
	{#each options as opt (opt.value)}
		<a
			href={hrefFor(opt.value)}
			data-sveltekit-noscroll
			aria-current={value === opt.value ? "page" : undefined}
			class={cn(
				"rounded px-3 py-1.5 text-sm transition-colors",
				value === opt.value
					? "bg-accent text-foreground"
					: "text-muted-foreground hover:text-foreground"
			)}
		>
			{opt.label}
		</a>
	{/each}
</div>
