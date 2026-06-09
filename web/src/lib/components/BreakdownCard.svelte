<!-- Dashboard breakdown card: title + optional sub-tabs + ranked list with icons
     (country flags, referrer favicons, device glyphs) and thin clay share bars.
     The list scrolls (scrollbar hidden) when it overflows; its bottom padding lives
     INSIDE the scroll so the last row always has breathing room, and a fade sits over
     that bottom padding — at the end it covers the empty padding (row stays readable),
     mid-scroll it covers content (hints there's more). -->
<script lang="ts">
	import Card from "$lib/components/Card.svelte";
	import IconFile from "phosphor-icons-svelte/IconFileRegular.svelte";
	import IconGlobe from "phosphor-icons-svelte/IconGlobeRegular.svelte";
	import IconLink from "phosphor-icons-svelte/IconLinkRegular.svelte";
	import IconDesktop from "phosphor-icons-svelte/IconDesktopRegular.svelte";
	import IconDeviceMobile from "phosphor-icons-svelte/IconDeviceMobileRegular.svelte";
	import IconDeviceTablet from "phosphor-icons-svelte/IconDeviceTabletRegular.svelte";

	export type BreakdownItem = { label: string; value: number };
	export type IconKind = "page" | "referrer" | "link" | "country" | "device" | "browser" | "os";
	export type BreakdownSection = { id: string; label: string; icon: IconKind; items: BreakdownItem[] };

	let { title, sections }: { title: string; sections: BreakdownSection[] } = $props();

	let selected = $state<string | null>(null);
	const active = $derived(selected ?? sections[0].id);
	const current = $derived(sections.find((s) => s.id === active) ?? sections[0]);
	const max = $derived(Math.max(...current.items.map((i) => i.value), 1));

	const nf = new Intl.NumberFormat("en");
	const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

	// Country values are 2-letter ISO codes (from MaxMind). Derive flag + name.
	function flag(code: string) {
		if (!/^[a-zA-Z]{2}$/.test(code)) return "🌐";
		return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
	}
	function countryName(code: string) {
		try {
			return regionNames.of(code.toUpperCase()) ?? code;
		} catch {
			return code;
		}
	}

	// Show the bottom fade only when the list actually overflows. Reset scroll on tab switch.
	let listEl = $state<HTMLUListElement | null>(null);
	let overflowing = $state(false);
	$effect(() => {
		void current.items.length; // re-measure when the active section changes
		overflowing = !!listEl && listEl.scrollHeight > listEl.clientHeight + 1;
	});
	function selectSection(id: string) {
		selected = id;
		if (listEl) listEl.scrollTop = 0;
	}
</script>

<Card padded={false} class="relative overflow-hidden">
	<div class="flex items-center justify-between gap-3 px-6 pt-6">
		<p class="text-base font-medium">{title}</p>
		{#if sections.length > 1}
			<div class="flex items-center gap-0.5 text-sm">
				{#each sections as s (s.id)}
					<button
						onclick={() => selectSection(s.id)}
						class={[
							"rounded-md px-2 py-1 font-medium transition-colors",
							active === s.id ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"
						]}>{s.label}</button>
				{/each}
			</div>
		{/if}
	</div>

	{#if current.items.length === 0}
		<p class="px-6 py-10 text-center text-sm text-muted-foreground">No data for this range yet</p>
	{:else}
		<ul
			bind:this={listEl}
			class="mt-3 max-h-64 space-y-2.5 overflow-y-auto px-6 pb-6 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
		>
			{#each current.items as it (it.label)}
				<li class="text-sm">
					<div class="flex items-center gap-2.5">
						{#if current.icon === "country"}
							<span class="text-base leading-none">{flag(it.label)}</span>
						{:else if current.icon === "referrer"}
							<img src={`https://icons.duckduckgo.com/ip3/${it.label}.ico`} alt="" class="size-4 shrink-0 rounded-sm" />
						{:else if current.icon === "device"}
							{#if it.label === "Desktop"}<IconDesktop class="size-4 shrink-0 text-muted-foreground" />
							{:else if it.label === "Mobile"}<IconDeviceMobile class="size-4 shrink-0 text-muted-foreground" />
							{:else}<IconDeviceTablet class="size-4 shrink-0 text-muted-foreground" />{/if}
						{:else if current.icon === "page"}
							<IconFile class="size-4 shrink-0 text-muted-foreground" />
						{:else if current.icon === "link"}
							<IconLink class="size-4 shrink-0 text-muted-foreground" />
						{:else}
							<IconGlobe class="size-4 shrink-0 text-muted-foreground" />
						{/if}
						<span class="flex-1 truncate" title={it.label}>
							{current.icon === "country" ? countryName(it.label) : it.label}
						</span>
						<span class="shrink-0 tabular-nums text-muted-foreground">{nf.format(it.value)}</span>
					</div>
					<div class="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted">
						<div class="h-full rounded-full bg-primary/60" style="width: {(it.value / max) * 100}%"></div>
					</div>
				</li>
			{/each}
		</ul>
		{#if overflowing}
			<div
				class="pointer-events-none absolute inset-x-0 bottom-0 h-8"
				style="background: linear-gradient(to top, var(--color-card), transparent)"
			></div>
		{/if}
	{/if}
</Card>
