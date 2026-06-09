<script lang="ts">
	import Button from "$lib/components/Button.svelte";

	const included = [
		"All features — no gating",
		"Unlimited sites",
		"Mandatory two-factor auth",
		"Cookieless, EU-hosted",
		"Email support"
	];
</script>

<svelte:head>
	<title>Pricing — Potolo</title>
	<meta name="description" content="From €5/mo for 10,000 events, then €0.50 per 10k. All features included. No free plan." />
</svelte:head>

<section class="mx-auto max-w-3xl px-6 py-20 text-center">
	<h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">Simple, usage-based pricing</h1>
	<p class="mx-auto mt-4 max-w-xl text-muted-foreground">
		One plan. You pay for the traffic you measure — nothing else. No free plan, no per-seat fees, no
		surprises.
	</p>

	<div class="mx-auto mt-10 max-w-md rounded-lg border border-border bg-card p-8 text-left">
		<div class="flex items-baseline gap-2">
			<span class="text-4xl font-semibold tabular-nums">€5</span>
			<span class="text-muted-foreground">/ month</span>
		</div>
		<p class="mt-1 text-sm text-muted-foreground">or €50/year — two months free</p>

		<ul class="mt-6 space-y-3 text-sm">
			<li class="flex items-start gap-2">
				<span class="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true"></span>
				<span><span class="font-medium text-foreground">10,000 events</span> included each month</span>
			</li>
			<li class="flex items-start gap-2">
				<span class="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true"></span>
				<span>then <span class="font-medium text-foreground">€0.50 per additional 10,000</span> events</span>
			</li>
			{#each included as item (item)}
				<li class="flex items-start gap-2">
					<span class="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true"></span>
					<span>{item}</span>
				</li>
			{/each}
		</ul>

		<div class="mt-8"><Button href="/signup">Get started</Button></div>
	</div>

	<div class="mx-auto mt-12 max-w-xl space-y-4 text-left text-sm text-muted-foreground">
		<p>
			<span class="font-medium text-foreground">What's an event?</span> A pageview. We count events across
			all your sites in a calendar month.
		</p>
		<p>
			<span class="font-medium text-foreground">Why no free plan?</span> A low entry price keeps the
			product sustainable and free of ads, resale, or tracking — the things that make "free" analytics
			expensive in other ways.
		</p>
		<p>
			<span class="font-medium text-foreground">Cancel anytime.</span> Billing is handled by Polar, our
			payment provider and merchant of record.
		</p>
	</div>
</section>
