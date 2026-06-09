<script lang="ts">
	import DividerRow from "$lib/components/DividerRow.svelte";
	import ConfirmDeleteDialog from "$lib/components/ConfirmDeleteDialog.svelte";
	import type { ActionData, PageData } from "./$types";

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<DividerRow
	title="Delete account"
	body="Permanently delete your account, all sites, and all analytics. This can't be undone."
>
	{#snippet actions()}
		<ConfirmDeleteDialog
			target={data.profile.email}
			action="?/delete"
			title="Delete account?"
			body="This permanently deletes your account, all sites, and all analytics. This can’t be undone."
			triggerLabel="Delete account"
			error={form?.error}
		/>
	{/snippet}
</DividerRow>
