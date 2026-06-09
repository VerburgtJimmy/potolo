// In-memory fixed-window rate limiter. Single-process only: the app runs as one
// `node build` daemon (see deploy/README.md), so a process-local map is correct.
// It resets on restart — acceptable for the brute-force / abuse threat model it
// defends against (it raises attacker cost; it is not a durable lockout store).

type Window = { count: number; resetAt: number };

const windows = new Map<string, Window>();
let lastSweep = 0;

function sweep(now: number) {
	if (now - lastSweep < 60_000) return; // amortise cleanup to ~once a minute
	lastSweep = now;
	for (const [k, w] of windows) if (now >= w.resetAt) windows.delete(k);
}

/**
 * Returns true if the action is allowed (and records one hit). Once `limit` hits
 * occur within `windowMs`, further calls return false until the window rolls over.
 * A blocked call does NOT extend the window.
 */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
	const now = Date.now();
	sweep(now);
	const w = windows.get(key);
	if (!w || now >= w.resetAt) {
		windows.set(key, { count: 1, resetAt: now + windowMs });
		return true;
	}
	if (w.count >= limit) return false;
	w.count++;
	return true;
}

/** Clear a key's window (e.g. after a successful login, so good actors aren't penalised). */
export function resetLimit(key: string): void {
	windows.delete(key);
}

const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1", ""]);

/**
 * The real client IP, or null when only a loopback/proxy address is visible —
 * i.e. the Node adapter's ADDRESS_HEADER isn't configured behind nginx. Callers
 * then skip IP-based limits (fail open) rather than throttle every user as one IP.
 */
export function clientIp(getAddress: () => string): string | null {
	try {
		const ip = getAddress();
		return LOOPBACK.has(ip) ? null : ip;
	} catch {
		return null;
	}
}
