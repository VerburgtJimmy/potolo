<script lang="ts">
	import Button from "$lib/components/Button.svelte";
	import type { PageData } from "./$types";

	let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>Verify email — Potolo</title></svelte:head>

<div class="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-6 text-center">
	{#if data.ok}
		<h1 class="text-2xl font-semibold tracking-tight">Email verified</h1>
		<p class="text-sm text-muted-foreground">Thanks — your email is confirmed.</p>
	{:else}
		<h1 class="text-2xl font-semibold tracking-tight">Link invalid or expired</h1>
		<p class="text-sm text-muted-foreground">Request a fresh verification email from your dashboard.</p>
	{/if}
	<Button href="/sites">Go to dashboard</Button>
</div>
