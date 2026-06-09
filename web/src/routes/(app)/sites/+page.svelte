<script lang="ts">
	import { enhance } from "$app/forms";
	import Card from "$lib/components/Card.svelte";
	import Button from "$lib/components/Button.svelte";
	import PageHeader from "$lib/components/PageHeader.svelte";
	import Dialog from "$lib/components/Dialog.svelte";
	import Alert from "$lib/components/Alert.svelte";
	import Spark from "$lib/components/Spark.svelte";
	import IconPlus from "phosphor-icons-svelte/IconPlusRegular.svelte";
	import type { ActionData, PageData } from "./$types";

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const nf = new Intl.NumberFormat("en");
	let addOpen = $state(false);
	const inputClass =
		"w-full rounded-md border border-input bg-card px-3 py-2.5 text-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
</script>

<svelte:head><title>Your sites — Potolo</title></svelte:head>

<div class="mx-auto max-w-5xl space-y-6 p-6">
	<PageHeader title="Your sites" subtitle="Pick a site to view its analytics.">
		{#snippet actions()}
			<Button fullWidth={false} onclick={() => (addOpen = true)}><IconPlus class="size-4" /> Add domain</Button>
		{/snippet}
	</PageHeader>

	{#if data.sites.length === 0}
		<div class="py-16 text-center">
			<p class="text-sm text-muted-foreground">No sites yet.</p>
			<p class="mt-2 text-xs text-muted-foreground">Add your first domain to start collecting analytics.</p>
		</div>
	{:else}
		<div class="grid gap-3 sm:grid-cols-2">
			{#each data.sites as s (s.domain)}
				<Card href={`/sites/${s.domain}`} class="overflow-hidden p-4">
					<div class="flex items-center justify-between gap-2">
						<div class="flex min-w-0 items-center gap-2.5">
							<span class="grid size-8 shrink-0 place-items-center rounded-md bg-primary/10 text-sm font-semibold text-primary">{s.domain[0].toUpperCase()}</span>
							<p class="truncate font-medium">{s.domain}</p>
						</div>
						{#if s.online > 0}
							<span class="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
								<span class="size-1.5 rounded-full bg-success"></span>{s.online} online
							</span>
						{/if}
					</div>
					<div class="mt-3 flex items-end justify-between gap-2">
						<div>
							<p class="text-2xl font-semibold tabular-nums">{nf.format(s.today)}</p>
							<p class="text-xs text-muted-foreground">visitors today</p>
						</div>
						{#if s.delta !== 0}
							<span class="text-xs font-medium tabular-nums {s.delta >= 0 ? 'text-success' : 'text-destructive'}">
								{s.delta >= 0 ? '+' : ''}{s.delta}%
							</span>
						{/if}
					</div>
					<div class="-mx-4 -mb-4 mt-3"><Spark points={s.spark} /></div>
				</Card>
			{/each}
		</div>
	{/if}
</div>

<Dialog bind:open={addOpen} title="Add a domain" description="We’ll generate a tracking snippet for it.">
	{#if form?.error}<div class="mb-4"><Alert tone="destructive">{form.error}</Alert></div>{/if}
	<form
		method="post"
		action="?/addSite"
		class="space-y-4"
		use:enhance={() =>
			async ({ result, update }) => {
				await update();
				if (result.type === "success") addOpen = false;
			}}
	>
		<div class="space-y-1">
			<label for="domain" class="text-sm font-medium">Domain</label>
			<input id="domain" name="domain" placeholder="example.com" class={inputClass} required />
		</div>
		<div class="flex justify-end gap-2">
			<Button variant="ghost" fullWidth={false} type="button" onclick={() => (addOpen = false)}>Cancel</Button>
			<Button fullWidth={false} type="submit">Add domain</Button>
		</div>
	</form>
</Dialog>
