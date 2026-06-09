<script lang="ts">
	import { page } from "$app/state";
	import { cn } from "$lib/utils";
	import type { Snippet } from "svelte";
	import type { LayoutData } from "./$types";

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	const base = $derived(`/sites/${data.site.domain}`);
	const nav = $derived([
		{ href: base, label: "Dashboard", exact: true },
		{ href: `${base}/funnels`, label: "Funnels", exact: false },
		{ href: `${base}/journeys`, label: "Journeys", exact: false },
		{ href: `${base}/vitals`, label: "Vitals", exact: false },
		{ href: `${base}/settings`, label: "Settings", exact: false }
	]);
	const path = $derived(page.url.pathname);
</script>

<div class="flex">
	<aside class="hidden w-64 shrink-0 md:block">
		<!-- Plain nav, centered vertically in the viewport and horizontally in the column. -->
		<nav class="sticky top-0 flex h-[calc(100vh-3.5rem)] flex-col items-center justify-center gap-1">
			{#each nav as item (item.href)}
				{@const active = item.exact ? path === item.href : path.startsWith(item.href)}
				<a
					href={item.href}
					aria-current={active ? "page" : undefined}
					class={cn(
						"rounded-md px-3 py-1.5 text-sm transition-colors duration-200 ease-out",
						active ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground"
					)}
				>
					{item.label}
				</a>
			{/each}
		</nav>
	</aside>

	<div class="min-w-0 flex-1">{@render children()}</div>
</div>
