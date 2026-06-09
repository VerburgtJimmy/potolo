<!-- Dashboard area chart (LayerChart). Clay gradient + draw-in + tween morph + hover
     tooltip/crosshair (always on). `axes={false}` drops the axes/grid for compact or
     background use but KEEPS the hover tooltip. NOTE the LayerChart-on-Tailwind-v4 rules
     (see docs/design-system.md):
       • line needs explicit `fill: "none"` (its fill-none *class* isn't generated)
       • gradient uses explicit color-mix stops (default `var(--tw-gradient-*)` → black in v4)
       • style axes/tooltip with explicit classes, not LayerChart's internal ones -->
<script lang="ts">
	import { Chart, Svg, Area, Axis, Highlight, LinearGradient, Tooltip } from "layerchart";

	type Point = { label: string; value: number };
	type Pad = { top?: number; right?: number; bottom?: number; left?: number };
	let {
		points,
		height = "h-72",
		axes = true,
		unit = "pageviews",
		format = (v: number) => new Intl.NumberFormat("en").format(Math.round(v)),
		padding,
		yMax
	}: {
		points: Point[];
		height?: string;
		axes?: boolean;
		unit?: string;
		format?: (v: number) => string;
		padding?: Pad;
		yMax?: number; // fixed y-axis max (disables yNice) so an external axis can align exactly
	} = $props();

	const data = $derived(points.map((p, i) => ({ i, label: p.label, value: p.value })));
	const tickCount = $derived(Math.min(7, Math.max(2, data.length)));
	const pad = $derived(padding ?? (axes ? { top: 8, left: 32, bottom: 24 } : { top: 6, bottom: 6 }));
</script>

<div class="{height} w-full">
	<Chart
		{data}
		x="i"
		y="value"
		yDomain={[0, yMax ?? null]}
		yNice={yMax == null}
		padding={pad}
		tooltip={{ mode: "bisect-x" }}
	>
		<Svg>
			{#if axes}
				<Axis
					placement="left"
					grid={{ class: "stroke-border/60" }}
					ticks={4}
					tickLabelProps={{ class: "fill-muted-foreground text-[10px]" }}
				/>
				<Axis
					placement="bottom"
					rule={{ class: "stroke-border" }}
					ticks={tickCount}
					format={(d) => data[d as number]?.label ?? ""}
					tickLabelProps={{ class: "fill-muted-foreground text-[10px]" }}
				/>
			{/if}
			<LinearGradient
				stops={[
					["0%", "color-mix(in srgb, var(--color-primary) 32%, transparent)"],
					["100%", "color-mix(in srgb, var(--color-primary) 10%, transparent)"]
				]}
				vertical
				let:gradient
			>
				<Area
					fill={gradient}
					line={{ class: "stroke-primary stroke-2", fill: "none", draw: { duration: 800 } }}
					tweened={{ duration: 500 }}
				/>
			</LinearGradient>
			<Highlight points={{ class: "fill-primary stroke-background stroke-2" }} lines={{ class: "stroke-primary/30" }} />
		</Svg>
		<Tooltip.Root let:data class="rounded-lg border border-border bg-card px-3 py-1.5 text-xs shadow-md">
			<div class="font-medium text-foreground">{data.label}</div>
			<div class="text-muted-foreground">
				<span class="tabular-nums text-foreground">{format(data.value)}</span>{unit ? ` ${unit}` : ""}
			</div>
		</Tooltip.Root>
	</Chart>
</div>
