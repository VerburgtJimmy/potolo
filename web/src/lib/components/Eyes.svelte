<!--
  The Potolo mark (two potoo eyes) with pupils that track the cursor. Orange iris
  (bg-primary) + black pupil, matching the logo. Respects prefers-reduced-motion
  (pupils stay centred, no blink).
-->
<script lang="ts">
	let { size = 64 }: { size?: number } = $props();

	const pupil = $derived(Math.round(size * 0.34)); // pupil diameter
	const travel = $derived(size * 0.17); // max pupil distance from centre

	let leftEye = $state<HTMLElement>();
	let rightEye = $state<HTMLElement>();
	let lx = $state(0);
	let ly = $state(0);
	let rx = $state(0);
	let ry = $state(0);
	let blinking = $state(false);
	let reduce = false;

	let mx = 0;
	let my = 0;
	let raf = 0;

	function offset(el: HTMLElement | undefined) {
		if (!el) return [0, 0];
		const r = el.getBoundingClientRect();
		const dx = mx - (r.left + r.width / 2);
		const dy = my - (r.top + r.height / 2);
		const dist = Math.hypot(dx, dy) || 1;
		const m = Math.min(travel, dist / 6); // ease: pupils drift, don't snap to the edge
		return [(dx / dist) * m, (dy / dist) * m];
	}

	function apply() {
		raf = 0;
		[lx, ly] = offset(leftEye);
		[rx, ry] = offset(rightEye);
	}

	function onMove(e: MouseEvent) {
		mx = e.clientX;
		my = e.clientY;
		if (!raf) raf = requestAnimationFrame(apply);
	}

	$effect(() => {
		reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		if (reduce) return;
		window.addEventListener("mousemove", onMove, { passive: true });

		// Occasional blink.
		let t: ReturnType<typeof setTimeout>;
		const loop = () => {
			blinking = true;
			setTimeout(() => (blinking = false), 130);
			t = setTimeout(loop, 2800 + Math.random() * 3500);
		};
		t = setTimeout(loop, 3000);

		return () => {
			window.removeEventListener("mousemove", onMove);
			clearTimeout(t);
			if (raf) cancelAnimationFrame(raf);
		};
	});
</script>

<div class="flex items-center" style="gap: {size * 0.22}px">
	<span
		bind:this={leftEye}
		class="grid origin-center place-items-center rounded-full bg-primary transition-transform duration-100 ease-out"
		style="width: {size}px; height: {size}px; transform: scaleY({blinking ? 0.1 : 1})"
	>
		<span
			class="rounded-full bg-black transition-transform duration-100 ease-out"
			style="width: {pupil}px; height: {pupil}px; transform: translate({lx}px, {ly}px)"
		></span>
	</span>
	<span
		bind:this={rightEye}
		class="grid origin-center place-items-center rounded-full bg-primary transition-transform duration-100 ease-out"
		style="width: {size}px; height: {size}px; transform: scaleY({blinking ? 0.1 : 1})"
	>
		<span
			class="rounded-full bg-black transition-transform duration-100 ease-out"
			style="width: {pupil}px; height: {pupil}px; transform: translate({rx}px, {ry}px)"
		></span>
	</span>
</div>
