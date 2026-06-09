import { sha256 } from "@oslojs/crypto/sha2";
import { encodeBase32LowerCaseNoPadding, encodeHexLowerCase } from "@oslojs/encoding";

// Plaintext codes are shown to the user once; only hashes are stored.
export function generateRecoveryCodes(count = 8): string[] {
	const codes: string[] = [];
	for (let i = 0; i < count; i++) {
		const bytes = crypto.getRandomValues(new Uint8Array(8));
		codes.push(encodeBase32LowerCaseNoPadding(bytes).slice(0, 10));
	}
	return codes;
}

export function hashRecoveryCode(code: string): string {
	const normalized = code.trim().toLowerCase().replace(/\s/g, "");
	return encodeHexLowerCase(sha256(new TextEncoder().encode(normalized)));
}
