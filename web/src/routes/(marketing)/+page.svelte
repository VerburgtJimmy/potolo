<script lang="ts">
	import Button from "$lib/components/Button.svelte";
	import Eyes from "$lib/components/Eyes.svelte";
	import BrowserFrame from "$lib/components/BrowserFrame.svelte";
	import ProductMock from "$lib/components/ProductMock.svelte";

	const stats = [
		{ n: "~1 KB", l: "tracking script" },
		{ n: "0", l: "cookies set" },
		{ n: "100%", l: "EU-hosted" },
		{ n: "€5", l: "per month" }
	];

	const windows = [
		{ view: "funnels", title: "Funnels", desc: "See exactly where visitors drop off.", url: "app.potolo.app/sites/acme.com/funnels" },
		{ view: "journeys", title: "Journeys", desc: "Follow the paths through your site.", url: "app.potolo.app/sites/acme.com/journeys" },
		{ view: "vitals", title: "Web Vitals", desc: "Real-user speed, measured cookieless.", url: "app.potolo.app/sites/acme.com/vitals" }
	] as const;

	const props = [
		{ t: "No cookies, no banner", b: "Visitors are counted with a daily-rotating hash that can't be tied to a person. Nothing to consent to." },
		{ t: "EU-hosted, end to end", b: "Your visitors' data is stored in the EU and never leaves it — European infrastructure throughout." },
		{ t: "One-line install", b: "Drop a script around 1 KB into your page and you're live in minutes — no tag manager, no build step." }
	];

	const included = [
		"Unlimited sites",
		"All metrics & breakdowns",
		"Funnels & journeys",
		"Core Web Vitals",
		"Data export",
		"Email support"
	];

	const faqs = [
		{ q: "Do I really not need a cookie banner?", a: "Correct. Potolo sets no cookies and stores no personal data, so there's nothing to consent to under GDPR/ePrivacy. (Not legal advice — check your jurisdiction.)" },
		{ q: "How are unique visitors counted without cookies?", a: "A one-way hash of IP + user-agent + site, mixed with a salt that rotates every 24 hours and is then destroyed. It can't be reversed or linked across days." },
		{ q: "Where is my data stored?", a: "On EU-based infrastructure. Visitor analytics never leave the EU." },
		{ q: "What happens if I go over my plan?", a: "Usage is billed at €0.50 per extra 10k events. No overage surprises, no feature gating." }
	];
</script>

<svelte:head>
	<title>Potolo — privacy-first web analytics</title>
	<meta
		name="description"
		content="Cookieless, EU-hosted web analytics. Potolo measures your traffic without tracking your visitors — no cookies, no consent banner, no personal data."
	/>
</svelte:head>

<!-- Hero -->
<section class="relative overflow-hidden">
	<div class="pointer-events-none absolute left-1/2 top-24 -z-10 size-[480px] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"></div>
	<div class="mx-auto max-w-5xl px-6 pb-12 pt-24 text-center">
		<div class="mb-8 flex justify-center"><Eyes size={76} /></div>
		<h1 class="text-balance text-5xl font-semibold leading-[1.05] tracking-tight sm:text-7xl">
			Sees the numbers.<br /><span class="text-muted-foreground">Not the people.</span>
		</h1>
		<p class="mx-auto mt-6 max-w-xl text-balance text-lg text-muted-foreground">
			Cookieless, EU-hosted web analytics. Get the traffic insights you need — without tracking a
			single visitor.
		</p>
		<div class="mt-8 flex items-center justify-center gap-3">
			<Button href="/signup" fullWidth={false}>Start free trial</Button>
			<Button variant="ghost" href="/how-it-works" fullWidth={false}>See how it works</Button>
		</div>
	</div>
</section>

<!-- Stat band -->
<section class="border-y border-border bg-muted/30">
	<div class="mx-auto grid max-w-5xl grid-cols-2 divide-x divide-border px-6 sm:grid-cols-4">
		{#each stats as s (s.l)}
			<div class="px-4 py-8 text-center">
				<p class="text-3xl font-semibold tracking-tight">{s.n}</p>
				<p class="mt-1 text-sm text-muted-foreground">{s.l}</p>
			</div>
		{/each}
	</div>
</section>

<!-- The dashboard -->
<section class="mx-auto max-w-5xl px-6 pb-16 pt-16">
	<BrowserFrame><ProductMock view="overview" /></BrowserFrame>
	<p class="mt-4 text-center text-sm text-muted-foreground">
		Your whole dashboard, the moment you paste the snippet.
	</p>
</section>

<!-- 3 feature windows -->
<section class="mx-auto max-w-6xl px-6 pb-20">
	<h2 class="text-center text-3xl font-semibold tracking-tight">More than pageviews</h2>
	<p class="mx-auto mt-3 max-w-lg text-balance text-center text-muted-foreground">
		Funnels, journeys and real-user performance — all from the same cookieless script.
	</p>
	<div class="mt-10 grid gap-6 lg:grid-cols-3">
		{#each windows as w (w.title)}
			<div>
				<BrowserFrame url={w.url}><ProductMock view={w.view} /></BrowserFrame>
				<div class="mt-3 px-1">
					<h3 class="font-medium">{w.title}</h3>
					<p class="text-sm text-muted-foreground">{w.desc}</p>
				</div>
			</div>
		{/each}
	</div>
</section>

<!-- Value props -->
<section class="mx-auto grid max-w-5xl gap-6 px-6 pb-16 sm:grid-cols-3">
	{#each props as v (v.t)}
		<div class="rounded-xl border border-border bg-card p-6 shadow-sm">
			<h3 class="font-medium">{v.t}</h3>
			<p class="mt-2 text-sm text-muted-foreground">{v.b}</p>
		</div>
	{/each}
</section>

<!-- Methodology teaser -->
<section class="mx-auto max-w-5xl px-6 pb-16">
	<div class="rounded-2xl bg-primary/5 p-8 text-center sm:p-12">
		<h2 class="text-2xl font-semibold tracking-tight">No black box.</h2>
		<p class="mx-auto mt-3 max-w-xl text-muted-foreground">
			We publish exactly how the anonymisation works — the one-way daily hash, what we collect, and
			what we never store.
		</p>
		<div class="mt-6 flex justify-center">
			<Button variant="secondary" href="/how-it-works" fullWidth={false}>Read the methodology</Button>
		</div>
	</div>
</section>

<!-- Pricing card + CTA -->
<section class="mx-auto max-w-5xl px-6 pb-20">
	<div class="rounded-2xl border border-border bg-card p-8 shadow-sm">
		<div class="flex flex-wrap items-end justify-between gap-4">
			<div>
				<p class="text-sm text-muted-foreground">One plan, everything included</p>
				<p class="mt-1">
					<span class="text-4xl font-semibold tracking-tight">€5</span><span class="text-muted-foreground"> / month</span>
				</p>
				<p class="mt-1 text-sm text-muted-foreground">10k events included, then €0.50 per 10k.</p>
			</div>
			<Button href="/signup" fullWidth={false}>Get started</Button>
		</div>
		<ul class="mt-6 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
			{#each included as f (f)}
				<li class="flex items-center gap-2 text-sm">
					<span class="font-semibold text-success" aria-hidden="true">✓</span>{f}
				</li>
			{/each}
		</ul>
	</div>
</section>

<!-- FAQ -->
<section class="mx-auto max-w-5xl px-6 pb-24">
	<h2 class="text-center text-2xl font-semibold tracking-tight">Questions</h2>
	<div class="mt-8 divide-y divide-border border-y border-border">
		{#each faqs as f (f.q)}
			<details class="group py-4">
				<summary class="flex cursor-pointer items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
					{f.q}
					<span class="text-muted-foreground transition-transform duration-200 group-open:rotate-45">+</span>
				</summary>
				<p class="mt-2 text-sm text-muted-foreground">{f.a}</p>
			</details>
		{/each}
	</div>
</section>
