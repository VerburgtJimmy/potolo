<!-- Dashboard header: a full-bleed hover-able trend chart with a connected, outlined,
     glass group of metric cards (top-right). Click a card to switch the charted metric.
     Both axes sit OUTSIDE the card (y in a left gutter, x below). The card is h-64 and the
     chart uses padding top:36 / bottom:0, which the y-gutter geometry mirrors. -->
<script lang="ts">
	import Card from "$lib/components/Card.svelte";
	import AreaChart from "$lib/components/AreaChart.svelte";
	import { cn } from "$lib/utils";
	import IconUp from "phosphor-icons-svelte/IconArrowUpRegular.svelte";
	import IconDown from "phosphor-icons-svelte/IconArrowDownRegular.svelte";

	type MetricKey = "pageviews" | "visitors" | "perVisitor" | "duration" | "bounce";
	type Metric = { value: number; delta: number; series: number[] };

	let { metrics, labels }: { metrics: Record<MetricKey, Metric>; labels: string[] } = $props();

	const ORDER: MetricKey[] = ["pageviews", "visitors", "perVisitor", "duration", "bounce"];
	const META: Record<MetricKey, { short: string; unit: string; invert?: boolean }> = {
		pageviews: { short: "Pageviews", unit: "pageviews" },
		visitors: { short: "Visitors", unit: "visitors" },
		perVisitor: { short: "Views/visit", unit: "views/visit" },
		duration: { short: "Duration", unit: "" },
		bounce: { short: "Bounce", unit: "", invert: true } // lower is better
	};
	const nf = new Intl.NumberFormat("en");
	function fmt(k: MetricKey, v: number): string {
		if (k === "perVisitor") return v.toFixed(2);
		if (k === "bounce") return Math.round(v) + "%";
		if (k === "duration") {
			const m = Math.floor(v / 60);
			const s = Math.round(v % 60);
			return m ? `${m}m ${s}s` : `${s}s`;
		}
		return nf.format(Math.round(v));
	}

	let active = $state<MetricKey>("pageviews");
	const series = $derived(metrics[active].series);
	const points = $derived(series.map((value, i) => ({ label: labels[i] ?? "", value })));

	function niceCeil(m: number): number {
		if (m <= 0) return 1;
		const pow = Math.pow(10, Math.floor(Math.log10(m)));
		const n = m / pow;
		const steps = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10];
		return (steps.find((s) => n <= s) ?? 10) * pow;
	}
	// yMax is the data peak ×1.35, rounded up to a nice number — the headroom that keeps the
	// line below the metric cards comes from this (so the chart fills the full card height
	// and the hover crosshair can span the whole card). Card is h-64 (256px), padding ~0.
	const nice = $derived(niceCeil(Math.max(...series, 0) * 1.35));
	const yTicks = $derived(
		[1, 0.75, 0.5, 0.25, 0].map((f) => ({ label: fmt(active, nice * f), y: Math.min(248, Math.max(8, (1 - f) * 256)) }))
	);
	// x-axis tick indices. Positioned at each data point's x (i/(n-1)) so they line up
	// exactly with the hover crosshair — `justify-between` would drift on short ranges.
	const xTickIdx = $derived.by(() => {
		const n = labels.length;
		if (n <= 1) return [0];
		if (n <= 8) return labels.map((_, i) => i);
		return [...new Set([0, 0.2, 0.4, 0.6, 0.8, 1].map((f) => Math.round(f * (n - 1))))];
	});
</script>

<div>
	<div class="flex">
		<div class="relative w-12 shrink-0" style="height: 256px">
			{#each yTicks as t (t.y)}
				<span class="absolute right-2 -translate-y-1/2 text-[10px] tabular-nums text-muted-foreground" style="top: {t.y}px">
					{t.label}
				</span>
			{/each}
		</div>

		<Card padded={false} class="relative h-64 flex-1 overflow-hidden">
			<div class="absolute inset-0">
				<AreaChart
					{points}
					height="h-full"
					axes={false}
					padding={{ top: 0, bottom: 0 }}
					yMax={nice}
					unit={META[active].unit}
					format={(v) => fmt(active, v)}
				/>
			</div>

			<div class="absolute right-4 top-4 flex overflow-hidden rounded-xl border border-border bg-card/60 shadow-sm backdrop-blur-md">
				{#each ORDER as k, i (k)}
					{@const m = metrics[k]}
					{@const up = m.delta >= 0}
					{@const good = META[k].invert ? !up : up}
					<button
						onclick={() => (active = k)}
						class={cn(
							"px-3 py-2 text-left transition-colors",
							i > 0 && "border-l border-border",
							active === k ? "bg-primary/10" : "hover:bg-accent/40"
						)}
					>
						<span class="block text-[11px] text-muted-foreground">{META[k].short}</span>
						<span class="mt-0.5 flex items-baseline gap-1.5">
							<span class={cn("text-base font-semibold tabular-nums", active === k && "text-primary")}>{fmt(k, m.value)}</span>
							{#if m.delta !== 0}
								<span
									class={cn(
										"inline-flex items-center gap-0.5 text-xs font-medium tabular-nums",
										good ? "text-success-foreground" : "text-destructive-foreground"
									)}
								>
									{#if up}<IconUp class="size-3" />{:else}<IconDown class="size-3" />{/if}{Math.abs(m.delta).toFixed(1)}%
								</span>
							{/if}
						</span>
					</button>
				{/each}
			</div>
		</Card>
	</div>

	<div class="relative ml-12 mt-2 h-4 text-[10px] tabular-nums text-muted-foreground">
		{#each xTickIdx as i (i)}
			<span
				class={[
					"absolute whitespace-nowrap",
					i === 0 ? "" : i === labels.length - 1 ? "-translate-x-full" : "-translate-x-1/2"
				]}
				style="left: {(i / Math.max(1, labels.length - 1)) * 100}%"
			>
				{labels[i]}
			</span>
		{/each}
	</div>
</div>
