<script lang="ts">
	import DropdownMenu from "$lib/components/DropdownMenu.svelte";
	import DropdownMenuItem from "$lib/components/DropdownMenuItem.svelte";
	import { page } from "$app/state";
	import type { Snippet } from "svelte";
	import type { LayoutData } from "./$types";

	let { data, children }: { data: LayoutData; children: Snippet } = $props();
	const currentDomain = $derived(page.params.domain);
</script>

<div class="flex min-h-screen flex-col">
	{#if !data.user.emailVerified}
		<div class="bg-warning/10 px-6 py-2 text-center text-sm text-warning-foreground">
			Verify your email to secure your account.
			<a class="underline" href="/verify-email">Resend link</a>
		</div>
	{/if}

	<header class="flex items-center justify-between border-b border-border px-6 py-3">
		<div class="flex items-center gap-2">
			<a href="/sites" class="flex items-center gap-2 font-semibold">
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

			{#if currentDomain}
				<span class="text-muted-foreground" aria-hidden="true">/</span>
				<DropdownMenu align="start" label="Switch site" triggerClass="rounded-md px-2 py-1.5 hover:bg-accent">
					{#snippet trigger()}
						<span class="text-sm font-medium">{currentDomain}</span>
						<span class="text-xs text-muted-foreground" aria-hidden="true">▾</span>
					{/snippet}
					{#snippet children(close)}
						{#each data.sites as s (s.domain)}
							<DropdownMenuItem href={`/sites/${s.domain}`} onSelect={close}>{s.domain}</DropdownMenuItem>
						{/each}
						<div class="my-1 border-t border-border"></div>
						<DropdownMenuItem href="/sites" onSelect={close}>All sites</DropdownMenuItem>
					{/snippet}
				</DropdownMenu>
			{/if}
		</div>

		<DropdownMenu align="end" label="Account menu" triggerClass="rounded-md px-2 py-1.5 hover:bg-accent">
			{#snippet trigger()}
				<span class="grid size-7 place-items-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
					{data.user.email[0].toUpperCase()}
				</span>
				<span class="hidden text-sm text-muted-foreground sm:inline">{data.user.email}</span>
			{/snippet}
			{#snippet children(close)}
				<div class="truncate px-3 py-2 text-xs text-muted-foreground">{data.user.email}</div>
				<DropdownMenuItem href="/sites" onSelect={close}>All sites</DropdownMenuItem>
				<DropdownMenuItem href="/settings" onSelect={close}>Account settings</DropdownMenuItem>
				<div class="my-1 border-t border-border"></div>
				<form method="post" action="/logout">
					<button
						type="submit"
						role="menuitem"
						class="inline-flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-destructive-foreground hover:cursor-pointer hover:bg-destructive/10 focus:outline-none focus-visible:bg-destructive/10"
					>
						Sign out
					</button>
				</form>
			{/snippet}
		</DropdownMenu>
	</header>

	<div class="flex-1">{@render children()}</div>
</div>
