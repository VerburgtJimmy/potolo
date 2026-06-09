import nodemailer from "nodemailer";
import { env } from "$env/dynamic/private";

// Scaleway TEM is SMTP. With no creds set, we log to the console (dev) so the
// flows are fully testable locally.
const host = env.SMTP_HOST;
const port = Number(env.SMTP_PORT ?? "587");
const user = env.SMTP_USER;
const pass = env.SMTP_PASS;
const from = env.EMAIL_FROM ?? "Potolo <hello@potolo.app>";

const transport =
	host && user && pass
		? nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } })
		: null;

export async function sendEmail(to: string, subject: string, text: string): Promise<void> {
	if (!transport) {
		console.log(`\n[email:dev] to=${to}\nsubject=${subject}\n${text}\n`);
		return;
	}
	await transport.sendMail({ from, to, subject, text });
}
