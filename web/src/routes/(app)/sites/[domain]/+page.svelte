<script lang="ts">
	import Card from "$lib/components/Card.svelte";
	import SegmentedControl from "$lib/components/SegmentedControl.svelte";
	import PageHeader from "$lib/components/PageHeader.svelte";
	import MetricHeader from "$lib/components/MetricHeader.svelte";
	import BreakdownCard from "$lib/components/BreakdownCard.svelte";
	import ScoreRing from "$lib/components/ScoreRing.svelte";
	import CopyButton from "$lib/components/CopyButton.svelte";
	import { vitalsScore, scoreBand } from "$lib/vitals";
	import type { PageData } from "./$types";

	let { data }: { data: PageData } = $props();

	const base = $derived(`/sites/${data.site.domain}`);

	// Aggregated 0–100 Web Vitals score for the glance ring (full detail on the Vitals page).
	const vitalsHasData = $derived(
		data.vitals.lcp.samples + data.vitals.cls.samples + data.vitals.inp.samples > 0
	);
	const vScore = $derived(
		vitalsScore({ lcp: data.vitals.lcp.p75, cls: data.vitals.cls.p75, inp: data.vitals.inp.p75 })
	);
	const vBandLabel = $derived(
		vScore == null ? "" : { good: "Good", ni: "Needs work", poor: "Poor" }[scoreBand(vScore)]
	);
	const fmtLcp = $derived(data.vitals.lcp.p75 == null ? "—" : (data.vitals.lcp.p75 / 1000).toFixed(1) + "s");
	const fmtInp = $derived(data.vitals.inp.p75 == null ? "—" : Math.round(data.vitals.inp.p75) + "ms");
	const fmtCls = $derived(data.vitals.cls.p75 == null ? "—" : data.vitals.cls.p75.toFixed(2));

	const rangeOptions = [
		{ value: "24h", label: "24h" },
		{ value: "7d", label: "7d" },
		{ value: "30d", label: "30d" },
		{ value: "90d", label: "90d" }
	];

	// First-party, frequently-updated beacon → no SRI (intentional).
	const snippet = $derived(
		`<script defer data-domain="${data.site.domain}" src="http://localhost:8081/script.js"><\/script>`
	);

	const fmtTime = (ts: Date | string) =>
		new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
	const dash = (s: string) => (s && s.length ? s : "—");
	const hasData = $derived(data.recent.length > 0);

	// Group the flat server breakdowns into visitors.now-style cards (see DIMS in +page.server).
	// Pages = Top/Entry/Exit (entry/exit = first/last pageview per visitor per day);
	// Sources = Referrers/Links (Links = utm_source).
	const byTitle = (t: string) => data.breakdowns.find((b) => b.title === t)?.items ?? [];
</script>

<svelte:head><title>{data.site.domain} — Potolo</title></svelte:head>

{#if !hasData}
	<!-- First-run: centered install card. Switches to the dashboard once events arrive. -->
	<div class="flex min-h-[calc(100vh-3.5rem)] items-center justify-center p-6">
		<Card class="w-full max-w-xl p-8">
			<div class="flex justify-center gap-2.5" aria-hidden="true">
				<span class="grid size-10 place-items-center rounded-full bg-primary">
					<span class="size-3.5 rounded-full bg-black"></span>
				</span>
				<span class="grid size-10 place-items-center rounded-full bg-primary">
					<span class="size-3.5 rounded-full bg-black"></span>
				</span>
			</div>

			<h2 class="mt-5 text-center text-lg font-semibold tracking-tight">Waiting for your first pageview</h2>
			<p class="mx-auto mt-2 max-w-sm text-center text-sm text-muted-foreground">
				Add this snippet to the <code class="font-mono">&lt;head&gt;</code> of
				<span class="text-foreground">{data.site.domain}</span>. Your stats appear here within a minute
				of the first visit.
			</p>

			<div class="relative mt-5">
				<pre class="overflow-x-auto rounded-md bg-muted p-4 font-mono text-xs leading-relaxed">{snippet}</pre>
				<CopyButton text={snippet} class="absolute right-2 top-2" />
			</div>

			<div class="mt-5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
				<span class="relative flex size-2" aria-hidden="true">
					<span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60"></span>
					<span class="relative inline-flex size-2 rounded-full bg-primary"></span>
				</span>
				Listening for events…
			</div>
			<p class="mt-4 text-center text-xs text-muted-foreground">
				Unverified domains are released after 7 days without any events.
			</p>
		</Card>
	</div>
{:else}
	<div class="space-y-6 p-6">
		<PageHeader title="Dashboard" subtitle="{data.site.domain} · {data.rangeLabel} (UTC)">
			{#snippet actions()}<SegmentedControl options={rangeOptions} value={data.range} />{/snippet}
		</PageHeader>

		<MetricHeader metrics={data.metrics} labels={data.labels} />

		<!-- At-a-glance insight cards (compact) → link to the detail pages -->
		<div class="grid gap-4 lg:grid-cols-3">
			<Card href="{base}/vitals" padded={false} class="h-36 overflow-hidden p-4">
				<div class="flex items-center justify-between gap-2">
					<p class="text-base font-medium">Web Vitals</p>
					<span class="text-xs text-muted-foreground">View →</span>
				</div>
				{#if vitalsHasData && vScore != null}
					<div class="mt-2 flex items-center gap-4">
						<ScoreRing score={vScore} />
						<div class="min-w-0">
							<p class="text-sm font-medium">{vBandLabel}</p>
							<p class="mt-0.5 text-xs text-muted-foreground">Real-user score</p>
							<p class="mt-1 text-xs tabular-nums text-muted-foreground">
								LCP {fmtLcp} · INP {fmtInp} · CLS {fmtCls}
							</p>
						</div>
					</div>
				{:else}
					<p class="mt-3 text-sm text-muted-foreground">No vitals collected yet.</p>
				{/if}
			</Card>

			<Card href="{base}/funnels" padded={false} class="h-36 overflow-hidden p-4">
				<div class="flex items-center justify-between gap-2">
					<p class="text-base font-medium">Funnels</p>
					<span class="text-xs text-muted-foreground">View →</span>
				</div>
				{#if data.funnels.length}
					<ul class="mt-3 space-y-2">
						{#each data.funnels.slice(0, 2) as f (f.name)}
							<li class="text-sm">
								<div class="flex items-center justify-between gap-2">
									<span class="min-w-0 truncate">{f.name}</span>
									<span class="shrink-0 font-medium tabular-nums">{f.conversion}%</span>
								</div>
								<div class="mt-1 h-1 w-full overflow-hidden rounded-full bg-muted">
									<div class="h-full rounded-full bg-primary/60" style="width: {f.conversion}%"></div>
								</div>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="mt-3 text-sm text-muted-foreground">No funnels yet — create one.</p>
				{/if}
			</Card>

			<Card href="{base}/journeys" padded={false} class="h-36 overflow-hidden p-4">
				<div class="flex items-center justify-between gap-2">
					<p class="text-base font-medium">Journeys</p>
					<span class="text-xs text-muted-foreground">View →</span>
				</div>
				{#if data.journeys.focus && data.journeys.next.length}
					<p class="mt-3 truncate text-xs text-muted-foreground">
						From <span class="text-foreground">{data.journeys.focus}</span>, next:
					</p>
					<ul class="mt-2 space-y-1.5">
						{#each data.journeys.next.slice(0, 2) as n (n.label)}
							<li class="flex items-center justify-between gap-2 text-sm">
								<span class="min-w-0 truncate {n.label.startsWith('(') ? 'italic text-muted-foreground' : ''}">{n.label}</span>
								<span class="shrink-0 tabular-nums text-muted-foreground">
									{Math.round((n.value / (data.journeys.total || 1)) * 100)}%
								</span>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="mt-3 text-sm text-muted-foreground">Not enough data yet.</p>
				{/if}
			</Card>
		</div>

		<div class="grid gap-4 lg:grid-cols-2">
			<BreakdownCard
				title="Locations"
				sections={[{ id: "countries", label: "Countries", icon: "country", items: byTitle("Countries") }]}
			/>
			<BreakdownCard
				title="Devices"
				sections={[
					{ id: "browser", label: "Browser", icon: "browser", items: byTitle("Browsers") },
					{ id: "os", label: "OS", icon: "os", items: byTitle("Operating systems") },
					{ id: "device", label: "Device", icon: "device", items: byTitle("Devices") }
				]}
			/>
			<BreakdownCard
				title="Pages"
				sections={[
					{ id: "top", label: "Top", icon: "page", items: byTitle("Top pages") },
					{ id: "entry", label: "Entry", icon: "page", items: byTitle("Entry pages") },
					{ id: "exit", label: "Exit", icon: "page", items: byTitle("Exit pages") }
				]}
			/>
			<BreakdownCard
				title="Sources"
				sections={[
					{ id: "ref", label: "Referrers", icon: "referrer", items: byTitle("Top referrers") },
					{ id: "links", label: "Links", icon: "link", items: byTitle("Links") }
				]}
			/>
		</div>

		<Card padded={false} class="overflow-hidden">
			<div class="border-b border-border px-6 py-3"><p class="text-base font-medium">Recent pageviews</p></div>
			<table class="w-full text-sm">
				<thead>
					<tr class="bg-muted/40 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
						<th class="px-6 py-2.5">Time</th>
						<th class="px-6 py-2.5">Page</th>
						<th class="px-6 py-2.5">Referrer</th>
						<th class="px-6 py-2.5">Country</th>
						<th class="px-6 py-2.5">Device</th>
					</tr>
				</thead>
				<tbody>
					{#each data.recent as e (e.ts)}
						<tr class="border-b border-border last:border-0 hover:bg-accent">
							<td class="px-6 py-2.5 font-mono tabular-nums text-muted-foreground">{fmtTime(e.ts)}</td>
							<td class="px-6 py-2.5">{dash(e.pathname)}</td>
							<td class="px-6 py-2.5">{dash(e.referrerHost)}</td>
							<td class="px-6 py-2.5">{dash(e.country)}</td>
							<td class="px-6 py-2.5">{dash(e.device)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</Card>
	</div>
{/if}
