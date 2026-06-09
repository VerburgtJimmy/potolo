<!-- Destructive "type-the-name-to-confirm" delete, in a focused modal with live match
     feedback. Renders the trigger button + the Dialog. Submits a native form to `action`
     (the Confirm stays disabled until the typed text matches), so server validation still
     guards it. Pass `error` (the action's error) to reopen + show it after a failed submit. -->
<script lang="ts">
	import Dialog from "./Dialog.svelte";
	import Button from "./Button.svelte";
	import Alert from "./Alert.svelte";
	import IconCheck from "phosphor-icons-svelte/IconCheckRegular.svelte";
	import IconTrash from "phosphor-icons-svelte/IconTrashRegular.svelte";

	let {
		target,
		action,
		title,
		body,
		triggerLabel,
		confirmLabel,
		error
	}: {
		target: string;
		action: string;
		title: string;
		body: string;
		triggerLabel: string;
		confirmLabel?: string;
		error?: string;
	} = $props();

	let open = $state(false);
	let v = $state("");
	const matchState = $derived(
		v.trim().length === 0 ? "idle" : v.trim().toLowerCase() === target.toLowerCase() ? "ok" : "bad"
	);

	// Reopen to surface a server-side error (e.g. mismatch on a no-JS submit).
	$effect(() => {
		if (error) open = true;
	});
</script>

<Button variant="destructive" fullWidth={false} onclick={() => { v = ""; open = true; }}>
	<IconTrash class="size-4" /> {triggerLabel}
</Button>

<Dialog bind:open {title}>
	<form method="post" {action} class="space-y-4">
		<p class="text-sm text-muted-foreground">{body}</p>

		{#if error}<Alert tone="destructive">{error}</Alert>{/if}

		<div>
			<label for="confirm-input" class="text-xs text-muted-foreground">
				Type <span class="font-medium text-foreground">{target}</span> to confirm
			</label>
			<input
				id="confirm-input"
				name="confirm"
				bind:value={v}
				placeholder={target}
				autocomplete="off"
				class="mt-1.5 w-full rounded-md border bg-card px-3 py-2.5 text-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring {matchState ===
				'ok'
					? 'border-success'
					: matchState === 'bad'
						? 'border-destructive'
						: 'border-input'}"
			/>
			<p class="mt-2 flex items-center gap-1.5 text-xs">
				{#if matchState === "ok"}
					<IconCheck class="size-3.5 text-success" /><span class="text-success">Matches — ready to delete</span>
				{:else if matchState === "bad"}
					<span class="text-destructive">Doesn’t match yet</span>
				{:else}
					<span class="text-muted-foreground">Exact match required</span>
				{/if}
			</p>
		</div>

		<div class="flex justify-end gap-2">
			<Button variant="ghost" fullWidth={false} type="button" onclick={() => (open = false)}>Cancel</Button>
			<Button
				fullWidth={false}
				type="submit"
				disabled={matchState !== "ok"}
				class={matchState === "ok" ? "bg-destructive px-4 text-white shadow-sm hover:bg-destructive/90" : ""}
			>
				{confirmLabel ?? triggerLabel}
			</Button>
		</div>
	</form>
</Dialog>
