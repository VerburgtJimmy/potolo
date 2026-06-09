<script lang="ts">
	import { cn } from "$lib/utils";

	let { label, value, class: className }: { label: string; value: string; class?: string } = $props();
</script>

<div class={cn("flex min-w-0 flex-col gap-0.5", className)}>
	<dt class="text-xs font-normal text-muted-foreground">{label}</dt>
	<dd class="m-0 break-words text-sm text-foreground">{value}</dd>
</div>
