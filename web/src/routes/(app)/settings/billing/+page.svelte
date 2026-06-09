<script lang="ts">
	import Alert from "$lib/components/Alert.svelte";
	import Button from "$lib/components/Button.svelte";
	import DividerRow from "$lib/components/DividerRow.svelte";
	import { formatExact } from "$lib/utils";
	import { page } from "$app/state";
	import type { PageData } from "./$types";

	let { data }: { data: PageData } = $props();

	const active = $derived(data.status === "active" || data.status === "past_due");
	const pct = $derived(Math.min(100, Math.round((data.usage / data.allowance) * 100)));
	const overage = $derived(Math.max(0, data.usage - data.allowance));
	const overageCost = $derived((overage * 0.00005).toFixed(2)); // €0.50 / 10k
	const periodEnd = $derived(
		data.currentPeriodEnd
			? new Date(data.currentPeriodEnd).toLocaleDateString("en", { dateStyle: "medium" })
			: null
	);
</script>

{#if page.url.searchParams.get("status") === "success"}
	<Alert tone="success">Subscription active — thanks!</Alert>
{/if}

{#if !data.billingEnabled}
	<Alert tone="info">
		Billing isn't configured in this environment. Set the <code class="font-mono">POLAR_*</code> env
		vars to enable checkout and metering.
	</Alert>
{:else}
	<DividerRow title="Subscription" body="€5/mo (or €50/yr) — includes 10,000 events, then €0.50 per 10k.">
		{#snippet actions()}
			{#if active}
				<Button variant="secondary" href="/api/portal" fullWidth={false}>Manage billing</Button>
			{:else}
				<Button href="/api/checkout" fullWidth={false}>Subscribe</Button>
			{/if}
		{/snippet}
		{#snippet expanded()}
			<p class="text-sm">
				Status: <span class="font-medium">{data.status}</span>
				{#if periodEnd}· renews {periodEnd}{/if}
			</p>
			{#if !active}
				<p class="text-sm text-muted-foreground">A subscription is required to use Potolo.</p>
			{/if}
		{/snippet}
	</DividerRow>

	<DividerRow title="Usage this month" body="Events counted across all your sites (UTC).">
		{#snippet expanded()}
			<div class="space-y-2">
				<div class="h-2 w-full overflow-hidden rounded-full bg-muted">
					<div class="h-full bg-primary" style="width: {pct}%"></div>
				</div>
				<p class="text-sm tabular-nums">
					{formatExact(data.usage)} / {formatExact(data.allowance)} included events
					{#if overage > 0}
						· <span class="text-foreground">{formatExact(overage)} over</span>
						(≈ €{overageCost})
					{/if}
				</p>
			</div>
		{/snippet}
	</DividerRow>
{/if}
