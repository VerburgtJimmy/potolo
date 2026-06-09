<script lang="ts">
	import { goto } from "$app/navigation";
	import Card from "$lib/components/Card.svelte";
	import SegmentedControl from "$lib/components/SegmentedControl.svelte";
	import PageHeader from "$lib/components/PageHeader.svelte";
	import JourneySankey from "$lib/components/JourneySankey.svelte";
	import type { PageData } from "./$types";

	let { data }: { data: PageData } = $props();

	const rangeOptions = [
		{ value: "24h", label: "24h" },
		{ value: "7d", label: "7d" },
		{ value: "30d", label: "30d" },
		{ value: "90d", label: "90d" }
	];

	const selectPage = (p: string) => goto(`?range=${data.range}&page=${encodeURIComponent(p)}`);
</script>

<svelte:head><title>Journeys — {data.site.domain} — Potolo</title></svelte:head>

<div class="mx-auto max-w-5xl space-y-6 p-6">
	<PageHeader
		title="Journeys"
		subtitle="Where visitors go before & after a page · within a single visit · {data.site.domain}"
	>
		{#snippet actions()}<SegmentedControl options={rangeOptions} value={data.range} />{/snippet}
	</PageHeader>

	{#if !data.focus}
		<div class="py-16 text-center">
			<p class="text-sm text-muted-foreground">No pageviews in this range yet.</p>
		</div>
	{:else}
		<div class="flex flex-wrap items-center gap-2">
			<label for="page-select" class="text-sm text-muted-foreground">Page</label>
			<select
				id="page-select"
				value={data.focus}
				onchange={(e) => selectPage(e.currentTarget.value)}
				class="max-w-md rounded-md border border-input bg-card px-3 py-2 text-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
			>
				{#each data.pages as p (p)}
					<option value={p}>{p}</option>
				{/each}
			</select>
		</div>

		{#if data.incoming.length === 0 && data.outgoing.length === 0}
			<div class="py-14 text-center">
				<p class="text-sm text-muted-foreground">No in-visit transitions for this page in range.</p>
			</div>
		{:else}
			<Card>
				<JourneySankey
					focus={data.focus}
					incoming={data.incoming}
					outgoing={data.outgoing}
					totals={data.totals}
				/>
			</Card>
		{/if}
	{/if}
</div>
