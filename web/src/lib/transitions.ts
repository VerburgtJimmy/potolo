import { backOut, cubicOut } from "svelte/easing";

/**
 * Liquid "pop" — scale up from the element's transform-origin with a gentle, non-bouncy
 * spring (backOut) while fading in. Shared by popovers / menus / dialogs so overlays all
 * open with the same motion. Tune `start` for how much it grows (0.7 = morph-from-button,
 * 0.96 = subtle for big surfaces).
 */
export function pop(_node: Element, { duration = 220, start = 0.92 }: { duration?: number; start?: number } = {}) {
	return {
		duration,
		css: (t: number) => `transform: scale(${start + (1 - start) * backOut(t)}); opacity: ${cubicOut(t)}`
	};
}
