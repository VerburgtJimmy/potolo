<script lang="ts">
	import { goto } from "$app/navigation";
	import Card from "$lib/components/Card.svelte";
	import Badge from "$lib/components/Badge.svelte";
	import SegmentedControl from "$lib/components/SegmentedControl.svelte";
	import PageHeader from "$lib/components/PageHeader.svelte";
	import { BAND_COLOR, type Band } from "$lib/vitals";
	import type { PageData } from "./$types";

	let { data }: { data: PageData } = $props();

	const rangeOptions = [
		{ value: "24h", label: "24h" },
		{ value: "7d", label: "7d" },
		{ value: "30d", label: "30d" },
		{ value: "90d", label: "90d" }
	];
	const nf = new Intl.NumberFormat("en");

	type Metric = "lcp" | "cls" | "inp";
	type Tone = "success" | "warning" | "destructive";

	const META: Record<Metric, { name: string }> = {
		lcp: { name: "Largest Contentful Paint" },
		cls: { name: "Cumulative Layout Shift" },
		inp: { name: "Interaction to Next Paint" }
	};
	const THRESH: Record<Metric, [number, number]> = { lcp: [2500, 4000], cls: [0.1, 0.25], inp: [200, 500] };
	// Dial full-scale per metric (≈ 1.5× the "poor" threshold, so the marker keeps headroom).
	const SCALE: Record<Metric, number> = { lcp: 6000, inp: 1000, cls: 0.5 };

	function band(k: Metric, v: number | null): Band | null {
		if (v == null) return null;
		const [g, p] = THRESH[k];
		return v <= g ? "good" : v <= p ? "ni" : "poor";
	}
	function rating(k: Metric, v: number | null): { tone: Tone; label: string } | null {
		const b = band(k, v);
		if (!b) return null;
		const tone = { good: "success", ni: "warning", poor: "destructive" } as const;
		const label = { good: "Good", ni: "Needs work", poor: "Poor" } as const;
		return { tone: tone[b], label: label[b] };
	}
	function fmt(k: Metric, v: number | null): string {
		if (v == null) return "—";
		if (k === "lcp") return (v / 1000).toFixed(2) + " s";
		if (k === "inp") return Math.round(v) + " ms";
		return v.toFixed(3);
	}

	// Semicircle gauge geometry (same dial family as the dashboard ring).
	const R = 70, CX = 90, CY = 84, TOTAL = Math.PI * R;
	const arc = `M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`;
	const pt = (f: number) => {
		const a = Math.PI * (1 - Math.max(0, Math.min(1, f)));
		return [CX + R * Math.cos(a), CY - R * Math.sin(a)];
	};

	// URL builder that preserves range + the active device/os/browser segment.
	function href(overrides: Record<string, string>) {
		const cur: Record<string, string> = {
			range: data.range,
			device: data.segment.device,
			os: data.segment.os,
			browser: data.segment.browser,
			...overrides
		};
		const p = new URLSearchParams();
		for (const [k, v] of Object.entries(cur)) if (v) p.set(k, v);
		const qs = p.toString();
		return qs ? `?${qs}` : "?";
	}

	const filterDefs = $derived([
		{ key: "device" as const, allLabel: "All devices", options: data.filters.devices },
		{ key: "os" as const, allLabel: "All OS", options: data.filters.oses },
		{ key: "browser" as const, allLabel: "All browsers", options: data.filters.browsers }
	]);
	const segmented = $derived(!!(data.segment.device || data.segment.os || data.segment.browser));

	const hasAnyVitals = $derived(
		data.filters.devices.length + data.filters.oses.length + data.filters.browsers.length > 0
	);
	const hasData = $derived(data.metrics.lcp.samples + data.metrics.cls.samples + data.metrics.inp.samples > 0);
	const order: Metric[] = ["lcp", "inp", "cls"];

	const selectClass =
		"rounded-md border border-input bg-card px-2.5 py-1.5 text-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";
</script>

<svelte:head><title>Web Vitals — {data.site.domain} — Potolo</title></svelte:head>

{#snippet gauge(k: Metric)}
	{@const m = data.metrics[k]}
	{@const v = m.p75}
	{@const b = band(k, v)}
	{@const sm = SCALE[k]}
	{@const gf = THRESH[k][0] / sm}
	{@const nif = (THRESH[k][1] - THRESH[k][0]) / sm}
	{@const pf = (sm - THRESH[k][1]) / sm}
	{@const mk = pt(v == null ? 0 : Math.min(v / sm, 1))}
	<div class="text-center">
		<p class="text-xs font-medium uppercase tracking-wide text-muted-foreground">{k}</p>
		<svg viewBox="0 0 180 92" class="mx-auto mt-1 w-full max-w-[210px]">
			<path d={arc} fill="none" stroke="var(--color-muted)" stroke-width="11" stroke-linecap="round" />
			<path d={arc} fill="none" stroke={BAND_COLOR.good} stroke-width="11" stroke-dasharray="{gf * TOTAL} {TOTAL}" />
			<path d={arc} fill="none" stroke={BAND_COLOR.ni} stroke-width="11" stroke-dasharray="0 {gf * TOTAL} {nif * TOTAL} {TOTAL}" />
			<path d={arc} fill="none" stroke={BAND_COLOR.poor} stroke-width="11" stroke-dasharray="0 {(gf + nif) * TOTAL} {pf * TOTAL} {TOTAL}" />
			{#if b}<circle cx={mk[0]} cy={mk[1]} r="7" fill="var(--color-background)" stroke={BAND_COLOR[b]} stroke-width="3" />{/if}
			<text x={CX} y={CY - 14} text-anchor="middle" style="font-size:22px;font-weight:600;fill:{b ? BAND_COLOR[b] : 'var(--color-muted-foreground)'}">{fmt(k, v)}</text>
		</svg>
		<p class="text-sm">{META[k].name}</p>
		<p class="mt-0.5 text-xs tabular-nums text-muted-foreground">{nf.format(m.samples)} samples</p>
	</div>
{/snippet}

<div class="mx-auto max-w-5xl space-y-6 p-6">
	<PageHeader title="Web Vitals" subtitle="Real-user performance (p75) · cookieless · {data.site.domain}" />

	<!-- Filter bar: device/OS/browser segments left, timeframe right (shared control). -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-wrap items-center gap-2">
			{#if hasAnyVitals}
				{#each filterDefs as def (def.key)}
					<select
						value={data.segment[def.key]}
						onchange={(e) => goto(href({ [def.key]: e.currentTarget.value }))}
						class={selectClass}
						aria-label={def.allLabel}
					>
						<option value="">{def.allLabel}</option>
						{#each def.options as o (o)}<option value={o}>{o}</option>{/each}
					</select>
				{/each}
				{#if segmented}
					<a href={href({ device: "", os: "", browser: "" })} class="text-sm text-muted-foreground hover:text-foreground">
						Clear
					</a>
				{/if}
			{/if}
		</div>
		<SegmentedControl options={rangeOptions} value={data.range} />
	</div>

	{#if !hasAnyVitals}
		<div class="py-16 text-center">
			<p class="text-sm text-muted-foreground">No Web Vitals collected in this range yet.</p>
			<p class="mx-auto mt-2 max-w-md text-xs text-muted-foreground">
				Vitals are gathered by the tracking script as real visitors load your pages, and
				reported when a page is closed or backgrounded. They’ll appear here shortly after.
			</p>
		</div>
	{:else if hasData}
		<!-- Bare gauge trio, straight on the page (no card). -->
		<div class="grid gap-6 py-2 sm:grid-cols-3">
			{#each order as k (k)}
				{@render gauge(k)}
			{/each}
		</div>

		<Card>
			<p class="text-base font-medium">Slowest pages</p>
			<p class="mt-1 text-xs text-muted-foreground">By p75 Largest Contentful Paint</p>
			{#if data.slowPages.length === 0}
				<p class="py-6 text-center text-sm text-muted-foreground">No LCP samples for this segment</p>
			{:else}
				{@const max = Math.max(...data.slowPages.map((p) => p.p75), 1)}
				<ul class="mt-3 space-y-2.5">
					{#each data.slowPages as p (p.label)}
						{@const r = rating("lcp", p.p75)}
						<li class="text-sm">
							<div class="flex items-center justify-between gap-3">
								<span class="min-w-0 truncate">{p.label}</span>
								<span class="flex shrink-0 items-center gap-2 tabular-nums">
									<span class="text-muted-foreground">{nf.format(p.samples)}</span>
									<span class="font-medium">{fmt("lcp", p.p75)}</span>
									{#if r}<Badge tone={r.tone}>{r.label}</Badge>{/if}
								</span>
							</div>
							<div class="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted">
								<div class="h-full rounded-full bg-primary/60" style="width: {(p.p75 / max) * 100}%"></div>
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</Card>
	{:else}
		<div class="py-14 text-center">
			<p class="text-sm text-muted-foreground">No Web Vitals match these filters in this range.</p>
		</div>
	{/if}
</div>
