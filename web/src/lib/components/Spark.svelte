<!-- Tiny sparkline (area + line), stretches to fill its container. -->
<script lang="ts">
	let { points, class: cls = "h-8", strong = false }: { points: number[]; class?: string; strong?: boolean } = $props();
	const W = 100, H = 32;
	const path = $derived.by(() => {
		const max = Math.max(...points), min = Math.min(...points), range = max - min || 1;
		const step = W / Math.max(points.length - 1, 1);
		const pts = points.map((p, i) => [i * step, H - ((p - min) / range) * (H - 4) - 2]);
		const line = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
		return { line, area: `${line} L${W} ${H} L0 ${H} Z` };
	});
</script>

<svg viewBox="0 0 {W} {H}" preserveAspectRatio="none" class="w-full {cls}">
	<path d={path.area} fill="var(--color-primary)" opacity={strong ? 0.18 : 0.1} />
	<path d={path.line} fill="none" stroke="var(--color-primary)" stroke-width={strong ? 2 : 1.5} vector-effect="non-scaling-stroke" />
</svg>
