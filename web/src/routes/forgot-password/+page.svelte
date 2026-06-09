<script lang="ts">
	import TextInput from "$lib/components/TextInput.svelte";
	import Alert from "$lib/components/Alert.svelte";
	import Button from "$lib/components/Button.svelte";
	import type { ActionData } from "./$types";

	let { form }: { form: ActionData } = $props();
</script>

<svelte:head><title>Reset password — Potolo</title></svelte:head>

<div class="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-6">
	<div class="space-y-1">
		<h1 class="text-2xl font-semibold tracking-tight">Reset your password</h1>
		<p class="text-sm text-muted-foreground">Enter your email and we'll send a reset link.</p>
	</div>

	{#if form?.sent}
		<Alert tone="success">If that email has an account, a reset link is on its way.</Alert>
	{/if}

	<form method="post" class="space-y-4">
		<TextInput label="Email" name="email" type="email" autocomplete="email" required />
		<Button fullWidth type="submit">Send reset link</Button>
	</form>

	<a class="text-sm text-primary" href="/login">Back to sign in</a>
</div>
