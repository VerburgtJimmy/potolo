<!--
  A static replica of the Potolo dashboard, for marketing pages. Four views
  (overview / funnels / journeys / vitals). Uses CONTAINER queries (@container)
  so it adapts to its frame's width — full-width dashboard or a narrow feature
  window. Demo data is hardcoded and self-contained.
-->
<script lang="ts">
	let { view = "overview" }: { view?: "overview" | "funnels" | "journeys" | "vitals" } = $props();

	const metrics = [
		{ label: "Visitors", value: "12,840", delta: 8.2 },
		{ label: "Pageviews", value: "31,204", delta: 5.1 },
		{ label: "Bounce rate", value: "42%", delta: -3.4 },
		{ label: "Avg. visit", value: "2m 18s", delta: 1.7 }
	];

	const chart = [
		120, 138, 131, 150, 162, 149, 170, 165, 182, 190, 178, 201, 212, 198, 225, 234, 221, 248, 239,
		262, 275, 268, 290, 305, 295, 322, 318, 340, 358, 349
	];

	const topPages = [
		{ label: "/", share: 100, count: "8,120" },
		{ label: "/pricing", share: 64, count: "5,210" },
		{ label: "/blog/cookieless-analytics", share: 41, count: "3,330" },
		{ label: "/how-it-works", share: 28, count: "2,270" },
		{ label: "/signup", share: 19, count: "1,540" }
	];

	const sources = [
		{ label: "Google", share: 100, count: "6,400" },
		{ label: "Direct / none", share: 72, count: "4,600" },
		{ label: "Twitter / X", share: 38, count: "2,430" },
		{ label: "GitHub", share: 24, count: "1,530" }
	];

	const funnel = [
		{ label: "/", count: "8,120", share: 100 },
		{ label: "/pricing", count: "5,210", share: 64 },
		{ label: "/signup", count: "1,540", share: 19 },
		{ label: "Account created", count: "612", share: 7.5 }
	];

	const journeyIn = [
		{ label: "/", share: 100, count: "3,200" },
		{ label: "Direct entry", share: 58, count: "1,860" },
		{ label: "/blog/cookieless", share: 31, count: "990" }
	];

	const journeyOut = [
		{ label: "/signup", share: 100, count: "2,100" },
		{ label: "Exit", share: 47, count: "990" },
		{ label: "/docs", share: 22, count: "460" }
	];

	const vitals = [
		{ key: "LCP", value: "1.8", unit: "s", band: "good", label: "Largest Contentful Paint" },
		{ key: "CLS", value: "0.04", unit: "", band: "good", label: "Cumulative Layout Shift" },
		{ key: "INP", value: "210", unit: "ms", band: "ni", label: "Interaction to Next Paint" }
	] as const;

	// Inline area-chart geometry.
	const W = 600,
		H = 220,
		pad = 12;
	const paths = (() => {
		const max = Math.max(...chart);
		const min = Math.min(...chart);
		const range = max - min || 1;
		const step = W / Math.max(chart.length - 1, 1);
		const pts = chart.map((p, i) => [i * step, H - pad - ((p - min) / range) * (H - pad * 2)]);
		const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
		return { line, area: `${line} L${W} ${H} L0 ${H} Z` };
	})();

	const bandText: Record<string, string> = {
		good: "text-success",
		ni: "text-warning",
		poor: "text-destructive"
	};
	const bandLabel: Record<string, string> = { good: "Good", ni: "Needs work", poor: "Poor" };
</script>

<div class="@container p-4 @lg:p-6">
	<!-- Toolbar -->
	<div class="mb-5 flex items-center justify-between">
		<div>
			<p class="text-sm font-semibold">acme.com</p>
			<p class="text-xs text-muted-foreground">Last 30 days · UTC</p>
		</div>
		<div class="flex gap-1 rounded-md border border-border p-0.5 text-xs">
			<span class="rounded px-2 py-1 text-muted-foreground">24h</span>
			<span class="rounded bg-accent px-2 py-1 font-medium">7d</span>
			<span class="rounded px-2 py-1 text-muted-foreground">30d</span>
		</div>
	</div>

	{#if view === "overview"}
		<!-- Metric tiles -->
		<div class="grid grid-cols-2 gap-3 @2xl:grid-cols-4">
			{#each metrics as m (m.label)}
				<div class="rounded-lg border border-border p-3">
					<p class="text-xs text-muted-foreground">{m.label}</p>
					<p class="mt-1 text-xl font-semibold tabular-nums">{m.value}</p>
					<p class="text-xs font-medium tabular-nums {m.delta >= 0 ? 'text-success' : 'text-destructive'}">
						{m.delta >= 0 ? "+" : ""}{m.delta}%
					</p>
				</div>
			{/each}
		</div>

		<!-- Area chart -->
		<div class="mt-4 rounded-lg border border-border p-4">
			<svg viewBox="0 0 600 220" preserveAspectRatio="none" class="h-40 w-full">
				<defs>
					<linearGradient id="mockfill" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0%" style="stop-color: var(--color-primary); stop-opacity: 0.28" />
						<stop offset="100%" style="stop-color: var(--color-primary); stop-opacity: 0" />
					</linearGradient>
				</defs>
				<path d={paths.area} fill="url(#mockfill)" />
				<path d={paths.line} style="stroke: var(--color-primary); fill: none" stroke-width="2.5" vector-effect="non-scaling-stroke" />
			</svg>
		</div>

		<!-- Breakdowns -->
		<div class="mt-4 grid gap-3 @2xl:grid-cols-2">
			{#each [{ title: "Top pages", rows: topPages }, { title: "Sources", rows: sources }] as col (col.title)}
				<div class="rounded-lg border border-border p-4">
					<p class="mb-3 text-xs font-medium text-muted-foreground">{col.title}</p>
					<div class="space-y-2">
						{#each col.rows as r (r.label)}
							<div class="relative flex items-center justify-between rounded px-2 py-1 text-sm">
								<span class="absolute inset-y-0 left-0 rounded bg-primary/10" style="width: {r.share}%"></span>
								<span class="relative z-10 truncate pr-2">{r.label}</span>
								<span class="relative z-10 tabular-nums text-muted-foreground">{r.count}</span>
							</div>
						{/each}
					</div>
				</div>
			{/each}
		</div>
	{:else if view === "funnels"}
		<div class="rounded-lg border border-border p-4 @lg:p-5">
			<div class="mb-4 flex items-end justify-between">
				<div>
					<p class="text-sm font-medium">Signup funnel</p>
					<p class="text-xs text-muted-foreground">4 steps · last 7 days</p>
				</div>
				<div class="text-right">
					<p class="text-2xl font-semibold tabular-nums text-success">7.5%</p>
					<p class="text-xs text-muted-foreground">conversion</p>
				</div>
			</div>
			<div class="space-y-2.5">
				{#each funnel as step, i (step.label)}
					<div>
						<div class="mb-1 flex items-center justify-between text-sm">
							<span class="truncate pr-2"><span class="text-muted-foreground">{i + 1}.</span> {step.label}</span>
							<span class="tabular-nums text-muted-foreground">{step.count}</span>
						</div>
						<div class="h-7 overflow-hidden rounded bg-muted">
							<div class="flex h-full items-center rounded bg-primary/80 px-2 text-xs font-medium text-primary-foreground" style="width: max({step.share}%, 2.75rem)">
								{step.share}%
							</div>
						</div>
					</div>
				{/each}
			</div>
		</div>
	{:else if view === "journeys"}
		<div class="rounded-lg border border-border p-4 @lg:p-5">
			<p class="text-sm font-medium">Journeys around <span class="text-primary">/pricing</span></p>
			<p class="text-xs text-muted-foreground">Within a single visit · last 7 days</p>
			<div class="mt-4 grid grid-cols-2 gap-3">
				{#each [{ title: "← Came from", rows: journeyIn }, { title: "Went to →", rows: journeyOut }] as col (col.title)}
					<div>
						<p class="mb-2 text-xs font-medium text-muted-foreground">{col.title}</p>
						<div class="space-y-1.5">
							{#each col.rows as r (r.label)}
								<div class="relative rounded px-2 py-1 text-xs">
									<span class="absolute inset-y-0 left-0 rounded bg-primary/10" style="width: {r.share}%"></span>
									<span class="relative z-10 block truncate">{r.label}</span>
								</div>
							{/each}
						</div>
					</div>
				{/each}
			</div>
		</div>
	{:else}
		<div class="grid gap-3 @xl:grid-cols-3">
			{#each vitals as v (v.key)}
				<div class="rounded-lg border border-border p-4 text-center">
					<p class="text-xs text-muted-foreground">{v.key}</p>
					<p class="mt-2 text-3xl font-semibold tabular-nums {bandText[v.band]}">
						{v.value}<span class="text-base">{v.unit}</span>
					</p>
					<p class="mt-2 text-xs font-medium {bandText[v.band]}">{bandLabel[v.band]}</p>
					<p class="mt-1 text-[11px] leading-tight text-muted-foreground">{v.label}</p>
				</div>
			{/each}
		</div>
		<p class="mt-3 text-center text-xs text-muted-foreground">Real-user performance (p75) · cookieless</p>
	{/if}
</div>
