<script lang="ts">
	import { enhance } from "$app/forms";
	import Button from "$lib/components/Button.svelte";
	import Alert from "$lib/components/Alert.svelte";
	import Dialog from "$lib/components/Dialog.svelte";
	import ConfirmPopover from "$lib/components/ConfirmPopover.svelte";
	import SegmentedControl from "$lib/components/SegmentedControl.svelte";
	import PageHeader from "$lib/components/PageHeader.svelte";
	import FunnelScorecard from "$lib/components/FunnelScorecard.svelte";
	import IconPlus from "phosphor-icons-svelte/IconPlusRegular.svelte";
	import IconX from "phosphor-icons-svelte/IconXRegular.svelte";
	import IconTrash from "phosphor-icons-svelte/IconTrashRegular.svelte";
	import IconSearch from "phosphor-icons-svelte/IconMagnifyingGlassRegular.svelte";
	import type { ActionData, PageData } from "./$types";

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const rangeOptions = [
		{ value: "24h", label: "24h" },
		{ value: "7d", label: "7d" },
		{ value: "30d", label: "30d" },
		{ value: "90d", label: "90d" }
	];

	const inputClass =
		"w-full rounded-md border border-input bg-card px-3 py-2.5 text-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

	// Client-side search across funnel name + step paths.
	let q = $state("");
	const filtered = $derived(
		data.funnels.filter((f) => {
			const needle = q.trim().toLowerCase();
			if (!needle) return true;
			return (
				f.name.toLowerCase().includes(needle) ||
				f.steps.some((s) => s.label.toLowerCase().includes(needle))
			);
		})
	);

	// New-funnel dialog + builder state (the form posts native fields).
	let dialogOpen = $state(false);
	let name = $state("");
	let steps = $state(["", ""]);

	const addStep = () => {
		if (steps.length < 8) steps = [...steps, ""];
	};
	const removeStep = (i: number) => {
		if (steps.length > 2) steps = steps.filter((_, idx) => idx !== i);
	};
	function openNew() {
		name = "";
		steps = ["", ""];
		dialogOpen = true;
	}
</script>

<svelte:head><title>Funnels — {data.site.domain} — Potolo</title></svelte:head>

<div class="mx-auto max-w-3xl space-y-6 p-6">
	<PageHeader title="Funnels" subtitle="Ordered conversion paths · within a single day · {data.site.domain}">
		{#snippet actions()}<SegmentedControl options={rangeOptions} value={data.range} />{/snippet}
	</PageHeader>

	{#if data.funnels.length === 0}
		<div class="py-16 text-center">
			<p class="text-sm text-muted-foreground">No funnels yet.</p>
			<p class="mx-auto mt-2 max-w-md text-xs text-muted-foreground">
				Define the ordered pages a visitor passes through and we’ll compute the conversion +
				drop-off at each step.
			</p>
			<div class="mt-4 flex justify-center">
				<Button fullWidth={false} onclick={openNew}><IconPlus class="size-4" /> New funnel</Button>
			</div>
		</div>
	{:else}
		<div class="flex items-center justify-between gap-3">
			<div class="relative w-full max-w-xs">
				<IconSearch class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
				<input
					type="search"
					bind:value={q}
					placeholder="Search funnels"
					aria-label="Search funnels"
					class="{inputClass} py-2 pl-9"
				/>
			</div>
			<Button fullWidth={false} onclick={openNew}><IconPlus class="size-4" /> New funnel</Button>
		</div>

		{#if filtered.length === 0}
			<div class="py-14 text-center">
				<p class="text-sm text-muted-foreground">No funnels match “{q}”.</p>
			</div>
		{:else}
			{#each filtered as f (f.id)}
				<FunnelScorecard funnel={f}>
					{#snippet action()}
						<form method="post" action="?/delete" use:enhance>
							<input type="hidden" name="id" value={f.id} />
							<ConfirmPopover message="Delete “{f.name}”? This can’t be undone.">
								{#snippet trigger(toggle)}
									<Button variant="ghost" iconOnly type="submit" onclick={toggle} aria-label="Delete funnel">
										<IconTrash class="size-4" />
									</Button>
								{/snippet}
							</ConfirmPopover>
						</form>
					{/snippet}
				</FunnelScorecard>
			{/each}
		{/if}
	{/if}
</div>

<Dialog
	bind:open={dialogOpen}
	title="New funnel"
	description="Add the pages a visitor passes through, in order. Steps match the exact path."
>
	{#if form?.error}<div class="mb-4"><Alert tone="destructive">{form.error}</Alert></div>{/if}

	<form
		method="post"
		action="?/create"
		class="space-y-4"
		use:enhance={() =>
			async ({ result, update }) => {
				await update({ reset: false });
				if (result.type === "success") {
					name = "";
					steps = ["", ""];
					dialogOpen = false;
				}
			}}
	>
		<div class="space-y-1">
			<label for="funnel-name" class="text-sm font-medium">Name</label>
			<input id="funnel-name" name="name" bind:value={name} placeholder="Signup" class={inputClass} />
		</div>

		<div class="space-y-2">
			<span class="text-sm font-medium">Steps</span>
			{#each steps as _, i (i)}
				<div class="flex items-center gap-2">
					<span class="w-5 shrink-0 text-sm tabular-nums text-muted-foreground">{i + 1}.</span>
					<input
						name="step"
						bind:value={steps[i]}
						placeholder={i === 0 ? "/" : "/pricing"}
						class={inputClass}
					/>
					<Button
						variant="ghost"
						iconOnly
						type="button"
						aria-label="Remove step"
						disabled={steps.length <= 2}
						onclick={() => removeStep(i)}
					>
						<IconX class="size-4" />
					</Button>
				</div>
			{/each}
			<Button variant="ghost" fullWidth={false} type="button" onclick={addStep} disabled={steps.length >= 8}>
				<IconPlus class="size-4" /> Add step
			</Button>
		</div>

		<div class="flex justify-end gap-2 pt-2">
			<Button variant="secondary" fullWidth={false} type="button" onclick={() => (dialogOpen = false)}>
				Cancel
			</Button>
			<Button fullWidth={false} type="submit">Create funnel</Button>
		</div>
	</form>
</Dialog>
