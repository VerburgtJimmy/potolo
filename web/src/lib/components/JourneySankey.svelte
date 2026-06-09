<!-- Journey Sankey: incoming sources fan into the focus hub, which fans out to outgoing
     destinations. Ribbon thickness ∝ volume (scaled per side so a top-N slice fills the
     height). "(entry)" / "(exit)" are the off-site ends, drawn muted. -->
<script lang="ts">
	type Flow = { label: string; value: number };
	let {
		focus,
		incoming,
		outgoing,
		totals
	}: {
		focus: string;
		incoming: Flow[];
		outgoing: Flow[];
		totals: { pageviews: number; visitors: number };
	} = $props();

	const nf = new Intl.NumberFormat("en");
	const isEnd = (l: string) => l.startsWith("(");
	const pct = (v: number) => Math.round((v / (totals.pageviews || 1)) * 100);
	const trunc = (s: string, n = 22) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

	const top = 30, usable = 400, gap = 12, nodeW = 14;
	const Lx = 209, Cx = 383, Rx = 557;

	type N = Flow & { y: number; h: number };
	const stack = (items: Flow[], scale: number, withGap: boolean): N[] => {
		let y = top;
		return items.map((it) => {
			const h = it.value * scale;
			const n = { ...it, y, h };
			y += h + (withGap ? gap : 0);
			return n;
		});
	};

	const geo = $derived.by(() => {
		const sumIn = incoming.reduce((s, r) => s + r.value, 0) || 1;
		const sumOut = outgoing.reduce((s, r) => s + r.value, 0) || 1;
		return {
			leftNodes: stack(incoming, (usable - Math.max(incoming.length - 1, 0) * gap) / sumIn, true),
			rightNodes: stack(outgoing, (usable - Math.max(outgoing.length - 1, 0) * gap) / sumOut, true),
			cIn: stack(incoming, usable / sumIn, false),
			cOut: stack(outgoing, usable / sumOut, false)
		};
	});

	const ribbon = (x1: number, yt1: number, yb1: number, x2: number, yt2: number, yb2: number) => {
		const mx = (x1 + x2) / 2;
		return `M${x1},${yt1} C${mx},${yt1} ${mx},${yt2} ${x2},${yt2} L${x2},${yb2} C${mx},${yb2} ${mx},${yb1} ${x1},${yb1} Z`;
	};
</script>

<div class="mb-1 flex items-center justify-between text-xs font-medium uppercase tracking-wide text-muted-foreground">
	<span>Came from</span>
	<span>Went to</span>
</div>

<svg viewBox="0 0 780 460" class="w-full">
	{#each geo.leftNodes as n, i (n.label)}
		<path d={ribbon(Lx + nodeW, n.y, n.y + n.h, Cx, geo.cIn[i].y, geo.cIn[i].y + geo.cIn[i].h)} fill="var(--color-primary)" opacity={isEnd(n.label) ? 0.12 : 0.22} />
	{/each}
	{#each geo.rightNodes as n, i (n.label)}
		<path d={ribbon(Cx + nodeW, geo.cOut[i].y, geo.cOut[i].y + geo.cOut[i].h, Rx, n.y, n.y + n.h)} fill="var(--color-primary)" opacity={isEnd(n.label) ? 0.12 : 0.22} />
	{/each}

	<rect x={Cx} y={top} width={nodeW} height={usable} rx="3" fill="var(--color-primary)" />

	{#each geo.leftNodes as n (n.label)}
		<rect x={Lx} y={n.y} width={nodeW} height={n.h} rx="2.5" fill={isEnd(n.label) ? "var(--color-muted-foreground)" : "var(--color-primary)"} opacity={isEnd(n.label) ? 0.55 : 1} />
		<text x={Lx - 8} y={n.y + n.h / 2 - (n.h > 26 ? 1 : 0)} text-anchor="end" dominant-baseline="middle" class="fill-foreground" class:italic={isEnd(n.label)} style="font-size:13px">{trunc(n.label)}</text>
		{#if n.h > 26}
			<text x={Lx - 8} y={n.y + n.h / 2 + 13} text-anchor="end" dominant-baseline="middle" class="fill-muted-foreground" style="font-size:11px">{nf.format(n.value)} · {pct(n.value)}%</text>
		{/if}
	{/each}

	{#each geo.rightNodes as n (n.label)}
		<rect x={Rx} y={n.y} width={nodeW} height={n.h} rx="2.5" fill={isEnd(n.label) ? "var(--color-muted-foreground)" : "var(--color-primary)"} opacity={isEnd(n.label) ? 0.55 : 1} />
		<text x={Rx + nodeW + 8} y={n.y + n.h / 2 - (n.h > 26 ? 1 : 0)} dominant-baseline="middle" class="fill-foreground" class:italic={isEnd(n.label)} style="font-size:13px">{trunc(n.label)}</text>
		{#if n.h > 26}
			<text x={Rx + nodeW + 8} y={n.y + n.h / 2 + 13} dominant-baseline="middle" class="fill-muted-foreground" style="font-size:11px">{nf.format(n.value)} · {pct(n.value)}%</text>
		{/if}
	{/each}
</svg>

<div class="mt-2 text-center">
	<span class="font-medium">{focus}</span>
	<span class="text-sm text-muted-foreground"> · {nf.format(totals.pageviews)} views · {nf.format(totals.visitors)} visitors</span>
</div>
