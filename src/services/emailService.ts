/**
 * Transactional email via Resend (https://resend.com/docs/api-reference/emails/send-email).
 * Without RESEND_API_KEY nothing is sent: the email is logged and reported as
 * SKIPPED, so every flow keeps working in development.
 *
 * Note: until a domain is verified in Resend, it only delivers to the Resend
 * account owner's own address (403 otherwise) — reported here as FAILED.
 */
const RESEND_URL = 'https://api.resend.com/emails';
const TIMEOUT_MS = 8000;

export type EmailDeliveryResult = 'SENT' | 'FAILED' | 'SKIPPED';

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Same key ⇒ Resend sends at most once (24h window). */
  idempotencyKey?: string;
}

export async function sendEmail(email: OutgoingEmail): Promise<EmailDeliveryResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.info(`[email] skipped (RESEND_API_KEY not set): "${email.subject}"`);
    return 'SKIPPED';
  }

  try {
    const res = await fetch(RESEND_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        ...(email.idempotencyKey && { 'Idempotency-Key': email.idempotencyKey }),
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'PeerT <onboarding@resend.dev>',
        to: [email.to],
        subject: email.subject,
        html: email.html,
        text: email.text,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.ok) return 'SENT';
    const body = await res.text().catch(() => '');
    console.error(`[email] resend ${res.status}: ${body.slice(0, 300)}`);
    return 'FAILED';
  } catch (error) {
    console.error('[email] resend request failed:', (error as Error).message);
    return 'FAILED';
  }
}
