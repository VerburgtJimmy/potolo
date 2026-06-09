<script lang="ts">
	import TextInput from "$lib/components/TextInput.svelte";
	import Alert from "$lib/components/Alert.svelte";
	import Button from "$lib/components/Button.svelte";
	import type { ActionData } from "./$types";

	let { form }: { form: ActionData } = $props();
</script>

<svelte:head><title>Sign up — Potolo</title></svelte:head>

<div class="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-6">
	<div class="space-y-1">
		<h1 class="text-2xl font-semibold tracking-tight">Create your account</h1>
		<p class="text-sm text-muted-foreground">Start tracking — privately.</p>
	</div>

	{#if form?.error}<Alert tone="destructive">{form.error}</Alert>{/if}

	<form method="post" class="space-y-4">
		<TextInput label="Email" name="email" type="email" autocomplete="email" required value={form?.email ?? ""} />
		<TextInput label="Password" name="password" type="password" autocomplete="new-password" required />
		<Button fullWidth type="submit">Create account</Button>
	</form>

	<p class="text-sm text-muted-foreground">
		Already have an account? <a class="text-primary" href="/login">Sign in</a>
	</p>
</div>
