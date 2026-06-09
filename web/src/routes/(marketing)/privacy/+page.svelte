<svelte:head>
	<title>Privacy — Potolo</title>
	<meta name="robots" content="index" />
</svelte:head>

<article class="mx-auto max-w-3xl space-y-8 px-6 py-20">
	<header class="space-y-2">
		<h1 class="text-3xl font-semibold tracking-tight">Privacy</h1>
		<p class="text-sm text-muted-foreground">
			How Potolo handles data — for the people running sites, and for their visitors.
		</p>
		<p class="rounded-md bg-warning/10 px-3 py-2 text-xs text-warning-foreground">
			Draft — have this reviewed by a lawyer before launch.
		</p>
	</header>

	<section class="space-y-2">
		<h2 class="text-xl font-semibold">For your visitors</h2>
		<p class="text-sm text-muted-foreground">
			Potolo does not use cookies and does not store any personal data about your visitors. We don't
			build profiles, follow people across sites, or sell or share data with anyone.
		</p>
		<p class="text-sm text-muted-foreground">
			To count unique visitors, we generate a one-way hash from the IP address, user-agent, and site,
			mixed with a secret salt that rotates every 24 hours and is then destroyed. The hash can't be
			reversed to a person and can't be linked across days. The raw IP and user-agent are used only to
			compute that hash and for coarse country/device detection, then discarded — never stored.
		</p>
		<p class="text-sm text-muted-foreground">
			We honour the Do Not Track and Global Privacy Control browser signals: visitors sending them are
			not counted.
		</p>
	</section>

	<section class="space-y-2">
		<h2 class="text-xl font-semibold">What we store</h2>
		<p class="text-sm text-muted-foreground">
			Per pageview: the page path, referrer host, coarse country, browser/OS/device class, and UTM
			parameters — none of which identify a person. Raw events are kept for up to 12 months; aggregated
			daily totals (which contain no personal data) are kept indefinitely.
		</p>
	</section>

	<section class="space-y-2">
		<h2 class="text-xl font-semibold">Where it's stored</h2>
		<p class="text-sm text-muted-foreground">
			Visitor analytics data is stored on EU-based infrastructure and does not leave the EU. Payment
			and billing information is processed by our payment provider (Polar) and may be handled outside
			the EU; that covers customer billing details, never visitor analytics data.
		</p>
	</section>

	<section class="space-y-2">
		<h2 class="text-xl font-semibold">Your account</h2>
		<p class="text-sm text-muted-foreground">
			If you run a site with Potolo, we store your email and an encrypted password to operate your
			account. You can delete your account and all associated data at any time from settings.
		</p>
	</section>

	<section class="space-y-2">
		<h2 class="text-xl font-semibold">Contact</h2>
		<p class="text-sm text-muted-foreground">Questions? Email privacy@potolo.app.</p>
	</section>
</article>
