import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Compose Tailwind classes; twMerge resolves conflicts (last wins). */
export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

/* ─── Dense-data formatting (centralise so every number reads consistently) ───
   Always pair a metric with its window/timezone in the label — numbers honesty. */

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const full = new Intl.NumberFormat("en");

/** 1234 → "1.2K", 3_400_000 → "3.4M" */
export function formatCount(n: number): string {
	return compact.format(n);
}

/** 1234 → "1,234" */
export function formatExact(n: number): string {
	return full.format(n);
}

/** 0.1234 → "12.3%" */
export function formatPercent(ratio: number, digits = 1): string {
	return `${(ratio * 100).toFixed(digits)}%`;
}

/** Signed delta for up/down chips: +12.3% / -4.0%. Returns sign for colouring. */
export function formatDelta(ratio: number, digits = 1): { label: string; sign: "up" | "down" | "flat" } {
	const pct = ratio * 100;
	const sign = pct > 0 ? "up" : pct < 0 ? "down" : "flat";
	const prefix = pct > 0 ? "+" : "";
	return { label: `${prefix}${pct.toFixed(digits)}%`, sign };
}

/** Seconds → "1m 23s" / "45s" / "2h 5m" */
export function formatDuration(seconds: number): string {
	if (seconds < 60) return `${Math.round(seconds)}s`;
	const m = Math.floor(seconds / 60);
	const s = Math.round(seconds % 60);
	if (m < 60) return s ? `${m}m ${s}s` : `${m}m`;
	const h = Math.floor(m / 60);
	const rm = m % 60;
	return rm ? `${h}h ${rm}m` : `${h}h`;
}
