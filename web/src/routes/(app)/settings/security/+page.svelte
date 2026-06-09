<script lang="ts">
	import TextInput from "$lib/components/TextInput.svelte";
	import Alert from "$lib/components/Alert.svelte";
	import Button from "$lib/components/Button.svelte";
	import DividerRow from "$lib/components/DividerRow.svelte";
	import ConfirmPopover from "$lib/components/ConfirmPopover.svelte";
	import type { ActionData } from "./$types";

	let { form }: { form: ActionData } = $props();
</script>

<DividerRow title="Password" body="Change your password. Your other sessions will be signed out.">
	{#snippet expanded()}
		{#if form?.pwSuccess}<Alert tone="success">Password updated.</Alert>{/if}
		{#if form?.pwError}<Alert tone="destructive">{form.pwError}</Alert>{/if}
		<form method="post" action="?/password" class="max-w-sm space-y-3">
			<TextInput label="Current password" name="current" type="password" autocomplete="current-password" required />
			<TextInput label="New password" name="new" type="password" autocomplete="new-password" required />
			<Button fullWidth={false} type="submit">Update password</Button>
		</form>
	{/snippet}
</DividerRow>

<DividerRow
	title="Recovery codes"
	body="Single-use codes for signing in if you lose your authenticator. Regenerating replaces all existing codes."
>
	{#snippet actions()}
		<form method="post" action="?/recovery">
			<ConfirmPopover
				message="Regenerate recovery codes? Your current codes will stop working."
				confirmLabel="Regenerate"
			>
				{#snippet trigger(toggle)}
					<Button variant="secondary" fullWidth={false} type="submit" onclick={toggle}>Regenerate</Button>
				{/snippet}
			</ConfirmPopover>
		</form>
	{/snippet}
	{#snippet expanded()}
		{#if form?.recoveryCodes}
			<Alert tone="warning">New codes — save them now. They won't be shown again.</Alert>
			<ul class="grid grid-cols-2 gap-2 rounded-md border border-border bg-muted p-4 font-mono text-sm">
				{#each form.recoveryCodes as code (code)}<li>{code}</li>{/each}
			</ul>
		{/if}
	{/snippet}
</DividerRow>

<DividerRow title="Two-factor authentication" body="Required for every account.">
	{#snippet actions()}
		<span class="text-sm text-success-foreground">Enabled</span>
	{/snippet}
</DividerRow>
