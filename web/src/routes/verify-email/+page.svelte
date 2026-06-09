<script lang="ts">
	import Alert from "$lib/components/Alert.svelte";
	import Button from "$lib/components/Button.svelte";
	import type { ActionData, PageData } from "./$types";

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head><title>Verify email — Potolo</title></svelte:head>

<div class="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-6">
	<div class="space-y-1">
		<h1 class="text-2xl font-semibold tracking-tight">Verify your email</h1>
		<p class="text-sm text-muted-foreground">We'll send a confirmation link to {data.email}.</p>
	</div>

	{#if form?.sent}
		<Alert tone="success">Sent — check your inbox.</Alert>
	{:else if form?.error}
		<Alert tone="destructive">{form.error}</Alert>
	{/if}

	<form method="post">
		<Button fullWidth type="submit">Send verification email</Button>
	</form>

	<a class="text-sm text-muted-foreground hover:text-foreground" href="/sites">Back to dashboard</a>
</div>
