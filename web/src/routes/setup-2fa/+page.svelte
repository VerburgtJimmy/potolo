<script lang="ts">
	import TextInput from "$lib/components/TextInput.svelte";
	import Alert from "$lib/components/Alert.svelte";
	import Button from "$lib/components/Button.svelte";
	import type { ActionData, PageData } from "./$types";

	let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head><title>Set up 2FA — Potolo</title></svelte:head>

<div class="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-6 py-10">
	{#if form?.recoveryCodes}
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold tracking-tight">Save your recovery codes</h1>
			<p class="text-sm text-muted-foreground">
				Each works once if you lose your authenticator. Store them safely — they won't be shown again.
			</p>
		</div>
		<ul class="grid grid-cols-2 gap-2 rounded-md border border-border bg-muted p-4 font-mono text-sm">
			{#each form.recoveryCodes as code}<li>{code}</li>{/each}
		</ul>
		<Button href="/sites">I've saved them — continue</Button>
	{:else}
		<div class="space-y-1">
			<h1 class="text-2xl font-semibold tracking-tight">Set up two-factor auth</h1>
			<p class="text-sm text-muted-foreground">
				Scan the QR with your authenticator app, then enter the 6-digit code. Required for every account.
			</p>
		</div>

		<div class="flex justify-center rounded-lg border border-border bg-card p-4">
			<!-- QR SVG generated server-side from the otpauth URI (trusted source). -->
			{@html data.qrSvg}
		</div>

		<div class="space-y-1">
			<p class="text-sm text-muted-foreground">Can't scan? Enter this key manually:</p>
			<code class="block break-all rounded-md bg-muted p-3 font-mono text-sm">{data.manualKey}</code>
		</div>

		{#if form?.error}<Alert tone="destructive">{form.error}</Alert>{/if}

		<form method="post" class="space-y-4">
			<TextInput
				label="Authentication code"
				name="code"
				inputmode="numeric"
				autocomplete="one-time-code"
				placeholder="123456"
				required
			/>
			<Button fullWidth type="submit">Verify & enable</Button>
		</form>
	{/if}
</div>
