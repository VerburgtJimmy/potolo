<script lang="ts">
	import TextInput from "$lib/components/TextInput.svelte";
	import Alert from "$lib/components/Alert.svelte";
	import Button from "$lib/components/Button.svelte";
	import type { ActionData } from "./$types";

	let { form }: { form: ActionData } = $props();
</script>

<svelte:head><title>Set a new password — Potolo</title></svelte:head>

<div class="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-6">
	<div class="space-y-1">
		<h1 class="text-2xl font-semibold tracking-tight">Set a new password</h1>
		<p class="text-sm text-muted-foreground">Choose a new password for your account.</p>
	</div>

	{#if form?.error}<Alert tone="destructive">{form.error}</Alert>{/if}

	<form method="post" class="space-y-4">
		<TextInput label="New password" name="password" type="password" autocomplete="new-password" required />
		<Button fullWidth type="submit">Update password</Button>
	</form>

	<a class="text-sm text-primary" href="/login">Back to sign in</a>
</div>
