<!-- Circular 0–100 score ring. Colour follows the band (good/needs-work/poor) using the
     bright Core Web Vitals palette (inline `style` stroke — SVG presentation attrs don't
     take var(), but the CSS `stroke` property does). -->
<script lang="ts">
	import { scoreBand, BAND_COLOR } from "$lib/vitals";

	let { score, size = 64, stroke = 6 }: { score: number; size?: number; stroke?: number } = $props();

	const r = $derived((size - stroke) / 2);
	const circ = $derived(2 * Math.PI * r);
	const band = $derived(scoreBand(score));
	const offset = $derived(circ * (1 - Math.max(0, Math.min(100, score)) / 100));
</script>

<div class="relative inline-grid shrink-0 place-items-center" style="width:{size}px;height:{size}px">
	<svg width={size} height={size} viewBox="0 0 {size} {size}" class="-rotate-90">
		<circle cx={size / 2} cy={size / 2} {r} fill="none" stroke-width={stroke} class="stroke-muted" />
		<circle
			cx={size / 2}
			cy={size / 2}
			{r}
			fill="none"
			stroke-width={stroke}
			stroke-linecap="round"
			stroke-dasharray={circ}
			stroke-dashoffset={offset}
			class="transition-[stroke-dashoffset] duration-700 ease-out"
			style="stroke: {BAND_COLOR[band]}"
		/>
	</svg>
	<span class="absolute text-sm font-semibold tabular-nums">{score}</span>
</div>
