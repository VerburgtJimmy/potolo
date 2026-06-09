<!-- Inline confirm that morphs out of its trigger as a glass panel. Place INSIDE a <form>:
     the Confirm is the form's submit, so it still works (without the popover) if JS is off.
     The trigger snippet receives a `toggle` fn — wire it to the trigger's onclick.

     Misclick-safe: the trigger fades out and Confirm appears OFFSET inside the panel (not
     where you clicked), and Confirm is disabled for ~280ms (arm delay) to absorb a stray
     double-click. Cancel is focused; click-outside + Escape dismiss. -->
<script lang="ts">
	import type { Snippet } from "svelte";
	import { cn } from "$lib/utils";
	import { pop } from "$lib/transitions";

	let {
		message = "Are you sure?",
		confirmLabel = "Delete",
		cancelLabel = "Cancel",
		onconfirm,
		align = "end",
		trigger
	}: {
		message?: string;
		confirmLabel?: string;
		cancelLabel?: string;
		/** If given, Confirm calls this instead of submitting the enclosing form. */
		onconfirm?: () => void;
		align?: "start" | "end";
		trigger: Snippet<[(e?: Event) => void]>;
	} = $props();

	let open = $state(false);
	let armed = $state(false);
	let wrap = $state<HTMLElement | null>(null);
	let cancelEl = $state<HTMLButtonElement | null>(null);
	let armTimer: ReturnType<typeof setTimeout>;

	function toggle(e?: Event) {
		e?.preventDefault();
		if (open) {
			open = false;
			return;
		}
		open = true;
		armed = false;
		clearTimeout(armTimer);
		armTimer = setTimeout(() => (armed = true), 280); // arm delay: blocks a double-click
	}
	const close = () => (open = false);

	function onwin(e: MouseEvent) {
		if (open && wrap && !wrap.contains(e.target as Node)) open = false;
	}
	function onkey(e: KeyboardEvent) {
		if (e.key === "Escape") open = false;
	}
	$effect(() => {
		if (open) cancelEl?.focus();
	});

	const confirmCls =
		"rounded-md bg-destructive px-2.5 py-1.5 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:bg-destructive/90 disabled:cursor-not-allowed disabled:opacity-40";
</script>

<svelte:window onclick={onwin} onkeydown={onkey} />

<span class="relative inline-flex" bind:this={wrap}>
	<span class={open ? "pointer-events-none opacity-0" : ""}>{@render trigger(toggle)}</span>
	{#if open}
		<div
			role="dialog"
			aria-label={message}
			transition:pop={{ start: 0.7, duration: 240 }}
			class={cn(
				"absolute top-0 z-30 w-60 rounded-xl border border-border bg-card/65 p-3 shadow-xl backdrop-blur-xl",
				align === "end" ? "right-0 origin-top-right" : "left-0 origin-top-left"
			)}
		>
			<p class="text-sm">{message}</p>
			<div class="mt-3 flex justify-end gap-2">
				<button
					bind:this={cancelEl}
					type="button"
					class="rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
					onclick={close}
				>
					{cancelLabel}
				</button>
				{#if onconfirm}
					<button type="button" disabled={!armed} class={confirmCls} onclick={() => { onconfirm?.(); close(); }}>
						{confirmLabel}
					</button>
				{:else}
					<button type="submit" disabled={!armed} class={confirmCls}>{confirmLabel}</button>
				{/if}
			</div>
		</div>
	{/if}
</span>
