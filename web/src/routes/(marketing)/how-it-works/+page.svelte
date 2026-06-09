<script lang="ts">
	import Button from "$lib/components/Button.svelte";

	// The journey of a single pageview, in the order it actually happens (see the
	// Go ingest service: event.go → enrich.go → hash.go).
	const steps = [
		{
			title: "A tiny script sends a beacon",
			body: "When someone opens a page, a script around 1 KB (gzipped) sends the page path and referrer. It sets no cookies and reads nothing from the device."
		},
		{
			title: "Privacy signals come first",
			body: "Requests carrying Do Not Track or Global Privacy Control are dropped before anything else. Obvious bots are filtered out too."
		},
		{
			title: "Context is derived in memory",
			body: "From the request we read a coarse country (from the IP) and the browser, OS and device class (from the user-agent) — held only for a moment."
		},
		{
			title: "The visitor is anonymized",
			body: "The IP, user-agent and site are folded into a one-way daily hash. The raw IP and user-agent are then discarded — never written to disk."
		},
		{
			title: "Only counts are stored",
			body: "What lands in the database is that hash plus non-identifying fields. Each night they roll up into daily totals that contain no personal data at all."
		}
	];

	const ingredients = [
		{
			name: "daily_salt",
			note: "32 random bytes generated on the server, rotated every 24 hours and then destroyed. Without it the hash can't be recomputed."
		},
		{
			name: "one-way",
			note: "SHA-256 can't be reversed. There is no lookup table from a hash back to an IP, a device, or a person."
		},
		{
			name: "per-site",
			note: "The site is part of the input, so the same visitor on two sites produces two unrelated hashes. No cross-site profile is possible."
		},
		{
			name: "per-day",
			note: "When the salt rotates, yesterday's hashes can never be reproduced. A visitor can't be followed from one day to the next."
		}
	];

	const collect = [
		"Page path",
		"Referrer host — e.g. google.com, not the full URL",
		"Coarse country",
		"Browser, OS & device class",
		"UTM campaign tags",
		"The daily visitor hash"
	];

	const never = [
		"No cookies or local storage",
		"No raw IP addresses",
		"No raw user-agent strings",
		"No device fingerprints",
		"No cross-site or cross-day identity",
		"Nothing sold or shared, ever"
	];
</script>

<svelte:head>
	<title>How it works — Potolo</title>
	<meta
		name="description"
		content="How Potolo counts visitors without cookies, fingerprints or personal data: a one-way daily hash, raw IPs and user-agents never stored, DNT/GPC honoured, EU-hosted."
	/>
	<meta name="robots" content="index" />
</svelte:head>

<!-- Hero -->
<section class="mx-auto max-w-3xl px-6 pb-12 pt-20 text-center">
	<p class="text-sm font-medium uppercase tracking-wider text-primary">Methodology</p>
	<h1 class="mt-3 text-balance text-4xl font-semibold tracking-tight sm:text-5xl">How Potolo works</h1>
	<p class="mx-auto mt-5 max-w-xl text-balance text-lg text-muted-foreground">
		We measure your traffic without identifying anyone — and we publish exactly how. No cookies, no
		fingerprints, no profiles. <span class="text-foreground">Sees the numbers, not the people.</span>
	</p>
</section>

<!-- The journey of a pageview -->
<section class="mx-auto max-w-3xl px-6 py-12">
	<h2 class="text-2xl font-semibold tracking-tight">What happens on a pageview</h2>
	<p class="mt-2 text-muted-foreground">Five steps, in the order they actually run.</p>

	<ol class="mt-8">
		{#each steps as step, i (step.title)}
			<li class="flex gap-4">
				<div class="flex flex-col items-center">
					<span
						class="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
					>
						{i + 1}
					</span>
					{#if i < steps.length - 1}
						<span class="my-1 w-px flex-1 bg-border" aria-hidden="true"></span>
					{/if}
				</div>
				<div class="pb-8">
					<h3 class="font-medium leading-8">{step.title}</h3>
					<p class="mt-1 text-sm text-muted-foreground">{step.body}</p>
				</div>
			</li>
		{/each}
	</ol>
</section>

<!-- The visitor hash (the centrepiece) -->
<section class="mx-auto max-w-3xl px-6 py-12">
	<h2 class="text-2xl font-semibold tracking-tight">The visitor hash</h2>
	<p class="mt-2 text-muted-foreground">
		To tell visitors apart without identifying them, we don't store who someone is — we store a
		fingerprint that can't be turned back into a person.
	</p>

	<div class="mt-6 overflow-x-auto rounded-xl border border-border bg-card p-5 shadow-sm">
		<code class="font-mono text-sm sm:text-base">
			<span class="text-muted-foreground">visitor_hash =</span>
			<span class="text-primary">sha256</span><span class="text-muted-foreground">(</span><span
				class="text-foreground">daily_salt</span
			>
			<span class="text-muted-foreground">·</span>
			<span class="text-foreground">ip</span> <span class="text-muted-foreground">·</span>
			<span class="text-foreground">user_agent</span> <span class="text-muted-foreground">·</span>
			<span class="text-foreground">site</span><span class="text-muted-foreground">)</span>
		</code>
	</div>

	<dl class="mt-6 grid gap-4 sm:grid-cols-2">
		{#each ingredients as ing (ing.name)}
			<div class="rounded-xl border border-border bg-card p-4 shadow-sm">
				<dt class="font-mono text-sm text-primary">{ing.name}</dt>
				<dd class="mt-1 text-sm text-muted-foreground">{ing.note}</dd>
			</div>
		{/each}
	</dl>
</section>

<!-- What we collect vs. never store -->
<section class="mx-auto max-w-5xl px-6 py-12">
	<div class="grid gap-6 sm:grid-cols-2">
		<div class="rounded-xl border border-border bg-card p-6 shadow-sm">
			<h2 class="font-medium">What we collect</h2>
			<p class="mt-1 text-sm text-muted-foreground">Per pageview — none of it identifies a person.</p>
			<ul class="mt-4 space-y-2.5">
				{#each collect as item (item)}
					<li class="flex items-start gap-2.5 text-sm">
						<span class="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true"></span>
						{item}
					</li>
				{/each}
			</ul>
		</div>

		<div class="rounded-xl border border-border bg-card p-6 shadow-sm">
			<h2 class="font-medium">What we never store</h2>
			<p class="mt-1 text-sm text-muted-foreground">Used for a moment, if at all, then gone.</p>
			<ul class="mt-4 space-y-2.5">
				{#each never as item (item)}
					<li class="flex items-start gap-2.5 text-sm">
						<span class="mt-0.5 shrink-0 font-semibold text-success" aria-hidden="true">✓</span>
						{item}
					</li>
				{/each}
			</ul>
		</div>
	</div>
</section>

<!-- Open-source tracker -->
<section class="mx-auto max-w-5xl px-6 py-12">
	<div
		class="rounded-xl border border-border bg-card p-6 shadow-sm sm:flex sm:items-center sm:justify-between sm:gap-8"
	>
		<div>
			<h2 class="font-medium">Read the script we serve</h2>
			<p class="mt-2 max-w-xl text-sm text-muted-foreground">
				The tracker is MIT-licensed and served unminified — about 80 lines of plain JavaScript, no
				dependencies. What you read is exactly what runs on your site.
			</p>
		</div>
		<div class="mt-4 shrink-0 sm:mt-0">
			<Button variant="ghost" href="https://events.potolo.app/script.js" fullWidth={false}>
				View the source
			</Button>
		</div>
	</div>
</section>

<!-- Trust strip -->
<section class="mx-auto max-w-5xl px-6 py-12">
	<div class="grid gap-6 sm:grid-cols-3">
		<div class="rounded-xl border border-border bg-card p-6 shadow-sm">
			<h2 class="font-medium">No consent banner</h2>
			<p class="mt-2 text-sm text-muted-foreground">
				Because nothing is stored on your visitors' devices, there's nothing to consent to.
				GDPR-friendly by construction.
			</p>
		</div>
		<div class="rounded-xl border border-border bg-card p-6 shadow-sm">
			<h2 class="font-medium">Cookieless Web Vitals</h2>
			<p class="mt-2 text-sm text-muted-foreground">
				The same script measures real-user LCP, CLS and INP in the browser, reported once when the
				page is closed — with no identity attached.
			</p>
		</div>
		<div class="rounded-xl border border-border bg-card p-6 shadow-sm">
			<h2 class="font-medium">EU-hosted, end to end</h2>
			<p class="mt-2 text-sm text-muted-foreground">
				Visitor data is stored on European infrastructure and never leaves the EU. No black box —
				the method is documented right here.
			</p>
		</div>
	</div>
</section>

<!-- CTA -->
<section class="mx-auto max-w-3xl px-6 pb-24 pt-12 text-center">
	<h2 class="text-2xl font-semibold tracking-tight">Measure honestly.</h2>
	<p class="mx-auto mt-3 max-w-md text-muted-foreground">
		Real numbers about your site, without collecting data about your visitors.
	</p>
	<div class="mt-6 flex items-center justify-center gap-3">
		<Button href="/signup" fullWidth={false}>Get started</Button>
		<Button variant="ghost" href="/privacy" fullWidth={false}>Read the privacy policy</Button>
	</div>
</section>
