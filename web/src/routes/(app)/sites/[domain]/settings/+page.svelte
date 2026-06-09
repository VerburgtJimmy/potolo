<script lang="ts">
	import TextInput from "$lib/components/TextInput.svelte";
	import Alert from "$lib/components/Alert.svelte";
	import Button from "$lib/components/Button.svelte";
	import PageHeader from "$lib/components/PageHeader.svelte";
	import DividerRow from "$lib/components/DividerRow.svelte";
	import ConfirmDeleteDialog from "$lib/components/ConfirmDeleteDialog.svelte";
	import CopyButton from "$lib/components/CopyButton.svelte";
	import type { ActionData, PageData } from "./$types";

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const snippet = $derived(
		`<script defer data-domain="${data.site.domain}" src="http://localhost:8081/script.js"><\/script>`
	);
</script>

<svelte:head><title>{data.site.domain} settings — Potolo</title></svelte:head>

<div class="max-w-2xl space-y-2 p-6">
	<PageHeader title="Site settings" subtitle={data.site.domain} class="mb-4" />

	<DividerRow title="Display name" body="Shown in your dashboard. Doesn't affect tracking.">
		{#snippet expanded()}
			{#if form?.renamed}<Alert tone="success">Saved.</Alert>{/if}
			{#if form?.renameError}<Alert tone="destructive">{form.renameError}</Alert>{/if}
			<form method="post" action="?/rename" class="flex flex-wrap items-end gap-2">
				<div class="min-w-0 flex-1 basis-64">
					<TextInput label="Name" name="name" value={data.site.name ?? data.site.domain} required />
				</div>
				<Button fullWidth={false} type="submit">Save</Button>
			</form>
		{/snippet}
	</DividerRow>

	<DividerRow title="Tracking snippet" body="Add this to the <head> of every page you want to track.">
		{#snippet expanded()}
			<div class="relative">
				<pre class="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs">{snippet}</pre>
				<CopyButton text={snippet} class="absolute right-2 top-2" />
			</div>
		{/snippet}
	</DividerRow>

	<DividerRow
		title="Export data"
		body="Download this site's stats as CSV. Aggregated daily totals — no personal data."
	>
		{#snippet actions()}
			{@const dl =
				"inline-flex items-center gap-2 rounded-md border border-input px-3 py-2 text-sm font-medium transition-colors hover:bg-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"}
			<a class={dl} href={`/sites/${data.site.domain}/export?dataset=summary`} download>Daily summary</a>
			<a class={dl} href={`/sites/${data.site.domain}/export?dataset=breakdowns`} download>Breakdowns</a>
		{/snippet}
	</DividerRow>

	<DividerRow
		title="Delete site"
		body="Permanently delete this site and all its analytics. This can't be undone."
	>
		{#snippet actions()}
			<ConfirmDeleteDialog
				target={data.site.domain}
				action="?/delete"
				title="Delete site?"
				body={`This permanently deletes ${data.site.domain} and all its analytics. This can’t be undone.`}
				triggerLabel="Delete site"
				error={form?.deleteError}
			/>
		{/snippet}
	</DividerRow>
</div>
