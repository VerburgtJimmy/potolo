<!-- A faux browser chrome to frame product mocks / screenshots on marketing pages. -->
<script lang="ts">
	import type { Snippet } from "svelte";
	let { url = "app.potolo.app/sites/acme.com", children }: { url?: string; children: Snippet } =
		$props();
</script>

<div class="overflow-hidden rounded-xl border border-border bg-card shadow-xl">
	<div class="flex items-center gap-3 border-b border-border bg-muted/40 px-4 py-2.5">
		<div class="flex gap-1.5" aria-hidden="true">
			<span class="size-2.5 rounded-full bg-destructive/60"></span>
			<span class="size-2.5 rounded-full bg-warning/60"></span>
			<span class="size-2.5 rounded-full bg-success/60"></span>
		</div>
		<div
			class="mx-auto w-full max-w-xs truncate rounded-md bg-background px-3 py-1 text-center text-xs text-muted-foreground"
		>
			{url}
		</div>
	</div>
	<div class="bg-background">{@render children()}</div>
</div>
