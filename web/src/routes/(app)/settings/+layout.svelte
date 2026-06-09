<script lang="ts">
	import PageLayout from "$lib/components/PageLayout.svelte";
	import PageHeader from "$lib/components/PageHeader.svelte";
	import IdentityStrip from "$lib/components/IdentityStrip.svelte";
	import DefinitionRow from "$lib/components/DefinitionRow.svelte";
	import { page } from "$app/state";
	import { cn } from "$lib/utils";
	import type { Snippet } from "svelte";
	import type { LayoutData } from "./$types";

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	const nav = [
		{ href: "/settings/account", label: "Account" },
		{ href: "/settings/security", label: "Security" },
		{ href: "/settings/billing", label: "Billing" }
	];
	const path = $derived(page.url.pathname);
	const memberSince = new Intl.DateTimeFormat("en", { year: "numeric", month: "long" });
	const planLabel = $derived(data.account.plan.charAt(0).toUpperCase() + data.account.plan.slice(1));
</script>

<svelte:head><title>Settings — Potolo</title></svelte:head>

<PageLayout width="3xl">
	<PageHeader title="Settings" size="lg">
		{#snippet actions()}
			<a
				href="/sites"
				class="rounded text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
			>
				← Back to sites
			</a>
		{/snippet}
	</PageHeader>

	<IdentityStrip>
		<DefinitionRow label="Email" value={data.profile.email} />
		<DefinitionRow label="Plan" value={planLabel} />
		<DefinitionRow label="Member since" value={memberSince.format(new Date(data.profile.createdAt))} />
	</IdentityStrip>

	<div class="mt-6 grid grid-cols-1 gap-6 md:grid-cols-[12rem_1fr] md:gap-8">
		<nav aria-label="Settings sections">
			<ul class="-mx-4 flex gap-1 overflow-x-auto px-4 md:mx-0 md:flex-col md:overflow-visible md:px-0">
				{#each nav as item (item.href)}
					{@const active = path === item.href || path.startsWith(item.href + "/")}
					<li class="shrink-0">
						<a
							href={item.href}
							aria-current={active ? "page" : undefined}
							class={cn(
								"block whitespace-nowrap rounded-md px-3 py-2 text-sm transition-colors duration-200 ease-out focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
								active
									? "bg-accent font-medium text-foreground"
									: "text-muted-foreground hover:bg-accent hover:text-foreground"
							)}
						>
							{item.label}
						</a>
					</li>
				{/each}
			</ul>
		</nav>

		<div class="min-w-0 space-y-6">{@render children()}</div>
	</div>
</PageLayout>
