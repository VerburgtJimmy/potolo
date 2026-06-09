<script lang="ts">
	import TextInput from "$lib/components/TextInput.svelte";
	import Alert from "$lib/components/Alert.svelte";
	import Button from "$lib/components/Button.svelte";
	import type { ActionData } from "./$types";

	let { form }: { form: ActionData } = $props();
</script>

<svelte:head><title>Two-factor — Potolo</title></svelte:head>

<div class="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-6">
	<div class="space-y-1">
		<h1 class="text-2xl font-semibold tracking-tight">Two-factor authentication</h1>
		<p class="text-sm text-muted-foreground">Enter the 6-digit code from your authenticator app.</p>
	</div>

	{#if form?.error}<Alert tone="destructive">{form.error}</Alert>{/if}

	<form method="post" action="?/totp" class="space-y-4">
		<TextInput
			label="Authentication code"
			name="code"
			inputmode="numeric"
			autocomplete="one-time-code"
			placeholder="123456"
			required
		/>
		<Button fullWidth type="submit">Verify</Button>
	</form>

	<details class="text-sm">
		<summary class="cursor-pointer text-muted-foreground">Use a recovery code instead</summary>
		{#if form?.recoveryError}<div class="mt-3"><Alert tone="destructive">{form.recoveryError}</Alert></div>{/if}
		<form method="post" action="?/recovery" class="mt-3 space-y-3">
			<TextInput label="Recovery code" name="code" required />
			<Button fullWidth variant="secondary" type="submit">Verify recovery code</Button>
		</form>
	</details>

	<form method="post" action="/logout">
		<button class="text-sm text-muted-foreground hover:text-foreground">Sign out</button>
	</form>
</div>
