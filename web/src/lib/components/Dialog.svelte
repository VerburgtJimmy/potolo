<!-- Reusable modal dialog. Backdrop + Escape + close button all dismiss; locks body
     scroll and focuses the panel while open. Render content as the default snippet. -->
<script lang="ts">
	import type { Snippet } from "svelte";
	import { fade } from "svelte/transition";
	import { pop } from "$lib/transitions";
	import IconX from "phosphor-icons-svelte/IconXRegular.svelte";

	let {
		open = $bindable(false),
		title,
		description,
		children
	}: { open?: boolean; title?: string; description?: string; children: Snippet } = $props();

	let panel = $state<HTMLDivElement | null>(null);

	function onkey(e: KeyboardEvent) {
		if (e.key === "Escape") open = false;
	}

	$effect(() => {
		if (!open) return;
		const prev = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		panel?.focus();
		return () => {
			document.body.style.overflow = prev;
		};
	});
</script>

<svelte:window onkeydown={onkey} />

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4">
		<button
			type="button"
			aria-label="Close dialog"
			class="absolute inset-0 cursor-default bg-black/40 backdrop-blur-sm"
			transition:fade={{ duration: 120 }}
			onclick={() => (open = false)}
		></button>
		<div
			bind:this={panel}
			tabindex="-1"
			role="dialog"
			aria-modal="true"
			aria-label={title}
			transition:pop={{ start: 0.96, duration: 200 }}
			class="relative z-10 max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-lg focus:outline-none"
		>
			<div class="flex items-start justify-between gap-3">
				<div class="space-y-1">
					{#if title}<h2 class="text-base font-medium">{title}</h2>{/if}
					{#if description}<p class="text-sm text-muted-foreground">{description}</p>{/if}
				</div>
				<button
					type="button"
					aria-label="Close"
					class="-m-1.5 shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
					onclick={() => (open = false)}
				>
					<IconX class="size-4" />
				</button>
			</div>
			<div class="mt-4">{@render children()}</div>
		</div>
	</div>
{/if}
