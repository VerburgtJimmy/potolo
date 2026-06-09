<!-- Funnel scorecard: headline overall conversion (coloured by health) + a dense step
     list with mini-bars, count, % of entry, and per-step drop-off. -->
<script lang="ts">
	import type { Snippet } from "svelte";
	import Card from "./Card.svelte";
	import { BAND_COLOR } from "$lib/vitals";

	type Step = { label: string; count: number };
	let {
		funnel,
		action
	}: { funnel: { id: string; name: string; steps: Step[] }; action?: Snippet } = $props();

	const nf = new Intl.NumberFormat("en");
	const s = $derived(funnel.steps);
	const top = $derived(s[0]?.count ?? 0);
	const last = $derived(s[s.length - 1]?.count ?? 0);
	const pct = (n: number) => (top ? Math.round((n / top) * 100) : 0);
	const drop = (i: number) => {
		const p = s[i - 1]?.count ?? 0;
		return i === 0 || p === 0 ? null : Math.round(((s[i].count - p) / p) * 100);
	};
	const conv = $derived(pct(last));
	const color = $derived(conv >= 40 ? BAND_COLOR.good : conv >= 15 ? BAND_COLOR.ni : BAND_COLOR.poor);
</script>

<Card>
	<div class="flex items-start justify-between gap-3">
		<div class="flex flex-wrap items-center gap-x-6 gap-y-2">
			<p class="text-4xl font-semibold tabular-nums" style="color: {color}">{conv}%</p>
			<div class="text-sm text-muted-foreground">
				<p>
					<span class="font-medium text-foreground tabular-nums">{nf.format(last)}</span>
					of
					<span class="font-medium text-foreground tabular-nums">{nf.format(top)}</span>
					completed <span class="font-medium text-foreground">{funnel.name}</span>
				</p>
				<p class="text-xs">{s.length} steps · {s[0]?.label} → {s[s.length - 1]?.label}</p>
			</div>
		</div>
		{#if action}{@render action()}{/if}
	</div>

	<div class="mt-5 space-y-2.5 border-t border-border pt-4">
		{#each s as step, i (i)}
			{@const p = pct(step.count)}
			{@const d = drop(i)}
			<div class="flex items-center gap-3 text-sm">
				<span class="w-44 shrink-0 truncate" title={step.label}>
					<span class="tabular-nums text-muted-foreground">{i + 1}.</span>
					{step.label}
				</span>
				<div class="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
					<div class="h-full rounded-full bg-primary" style="width: {p}%"></div>
				</div>
				<span class="w-16 shrink-0 text-right font-medium tabular-nums">{nf.format(step.count)}</span>
				<span class="w-9 shrink-0 text-right tabular-nums text-muted-foreground">{p}%</span>
				<span class="w-12 shrink-0 text-right tabular-nums text-destructive">{d !== null ? d + "%" : ""}</span>
			</div>
		{/each}
	</div>
</Card>
