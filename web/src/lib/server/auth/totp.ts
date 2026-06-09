import { createTOTPKeyURI, verifyTOTP } from "@oslojs/otp";
import {
	decodeBase64,
	encodeBase64,
	encodeBase32UpperCaseNoPadding
} from "@oslojs/encoding";

const ISSUER = "Potolo";
const PERIOD = 30; // seconds
const DIGITS = 6;

export function generateTotpSecret(): Uint8Array {
	return crypto.getRandomValues(new Uint8Array(20));
}

export function encodeTotpSecret(secret: Uint8Array): string {
	return encodeBase64(secret); // stored in users.totp_key
}

export function decodeTotpSecret(encoded: string): Uint8Array {
	return decodeBase64(encoded);
}

export function totpKeyURI(accountName: string, secret: Uint8Array): string {
	return createTOTPKeyURI(ISSUER, accountName, secret, PERIOD, DIGITS);
}

// For manual entry into an authenticator app.
export function totpManualKey(secret: Uint8Array): string {
	return encodeBase32UpperCaseNoPadding(secret);
}

export function verifyTotpCode(secret: Uint8Array, code: string): boolean {
	return verifyTOTP(secret, PERIOD, DIGITS, code.replace(/\s/g, ""));
}
