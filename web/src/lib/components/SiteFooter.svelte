<script lang="ts">
	const year = new Date().getFullYear();
</script>

<footer class="border-t border-border">
	<div
		class="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground sm:flex-row"
	>
		<p>© {year} Potolo · Privacy-first web analytics · EU-hosted</p>
		<nav class="flex gap-5">
			<a href="/how-it-works" class="hover:text-foreground">How it works</a>
			<a href="/pricing" class="hover:text-foreground">Pricing</a>
			<a href="/privacy" class="hover:text-foreground">Privacy</a>
			<a href="/terms" class="hover:text-foreground">Terms</a>
			<a href="/login" class="hover:text-foreground">Sign in</a>
		</nav>
	</div>
</footer>
