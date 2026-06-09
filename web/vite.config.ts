import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	optimizeDeps: {
		// `phosphor-icons-svelte` exposes its per-icon `.svelte` files only via the `svelte`
		// export condition, which Vite 8's rolldown dependency *scanner* doesn't apply — so the
		// scan errors ("Package subpath is not defined by exports") and dumps a wall of errors.
		// `noDiscovery` turns the scanner off; deps resolve on-demand via the svelte plugin.
		noDiscovery: true,
		// With discovery off, CJS deps must be listed explicitly so they get pre-bundled
		// (ESM interop). layerchart's only CJS dep is @dagrejs/dagre; everything else
		// (d3-*, layercake, lodash-es, phosphor) is ESM and resolves fine on-demand.
		include: ['@dagrejs/dagre']
	}
});
