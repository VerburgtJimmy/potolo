<script lang="ts">
	import Button from "$lib/components/Button.svelte";
	import SiteFooter from "$lib/components/SiteFooter.svelte";
	import type { Snippet } from "svelte";

	let { children }: { children: Snippet } = $props();
</script>

<div class="flex min-h-screen flex-col">
	<header class="border-b border-border">
		<div class="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
			<a href="/" class="flex items-center gap-2 font-semibold">
				<span class="flex gap-1" aria-hidden="true">
					<span class="grid size-5 place-items-center rounded-full bg-primary"
						><span class="size-1.5 rounded-full bg-black"></span></span
					>
					<span class="grid size-5 place-items-center rounded-full bg-primary"
						><span class="size-1.5 rounded-full bg-black"></span></span
					>
				</span>
				potolo
			</a>
			<nav class="flex items-center gap-2">
				<a
					href="/how-it-works"
					class="hidden rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground sm:block"
				>
					How it works
				</a>
				<a
					href="/pricing"
					class="rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
				>
					Pricing
				</a>
				<Button variant="ghost" href="/login" fullWidth={false}>Sign in</Button>
				<Button href="/signup" fullWidth={false}>Get started</Button>
			</nav>
		</div>
	</header>

	<div class="flex-1">{@render children()}</div>

	<SiteFooter />
</div>
