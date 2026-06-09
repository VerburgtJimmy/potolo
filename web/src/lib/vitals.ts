// Web Vitals scoring (client-safe). Each metric maps to 0–100: 100 at/under the "good"
// threshold, 0 at/over the "poor" threshold, linear in between. The overall score is the
// equal-weighted mean of the metrics that have data. Bands follow Lighthouse: ≥90 good,
// 50–89 needs work, <50 poor.
export type VitalMetric = "lcp" | "cls" | "inp";

export const VITAL_THRESH: Record<VitalMetric, [number, number]> = {
	lcp: [2500, 4000],
	cls: [0.1, 0.25],
	inp: [200, 500]
};

export function metricScore(k: VitalMetric, v: number | null): number | null {
	if (v == null) return null;
	const [good, poor] = VITAL_THRESH[k];
	if (v <= good) return 100;
	if (v >= poor) return 0;
	return (100 * (poor - v)) / (poor - good);
}

export function vitalsScore(p75: { lcp: number | null; cls: number | null; inp: number | null }): number | null {
	const parts = (["lcp", "inp", "cls"] as VitalMetric[])
		.map((k) => metricScore(k, p75[k]))
		.filter((x): x is number => x != null);
	if (!parts.length) return null;
	return Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);
}

export type Band = "good" | "ni" | "poor";

export function scoreBand(score: number): Band {
	return score >= 90 ? "good" : score >= 50 ? "ni" : "poor";
}

// App-wide status trio. Kept in sync with --success / --warning / --destructive in
// app.css (used as literal hex here because SVG presentation attrs can't take var()).
export const BAND_COLOR: Record<Band, string> = {
	good: "#33C758", // success
	ni: "#FFA600", // warning
	poor: "#FF2F00" // destructive
};
export const BAND_LABEL: Record<Band, string> = { good: "Good", ni: "Needs work", poor: "Poor" };
