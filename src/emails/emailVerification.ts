/**
 * Email-verification code email. The code stays out of the subject: subjects
 * show up in logs (see emailService) and in lock-screen previews.
 */
import { escapeHtml } from './tripInvite';

export type EmailLanguage = 'es' | 'en';

export interface EmailVerificationInput {
  lang: EmailLanguage;
  name: string;
  code: string;
  ttlMinutes: number;
}

const copy = {
  es: {
    subject: 'Verifica tu email en PeerT',
    hello: (name: string) => `Hola ${name},`,
    intro: 'Ingresa este código en PeerT para verificar tu email:',
    expires: (min: number) => `El código vence en ${min} minutos.`,
    why: 'Verificar tu email te permite recibir invitaciones a viajes.',
    footer: 'Si no creaste una cuenta en PeerT, puedes ignorar este email.',
  },
  en: {
    subject: 'Verify your email on PeerT',
    hello: (name: string) => `Hi ${name},`,
    intro: 'Enter this code in PeerT to verify your email:',
    expires: (min: number) => `The code expires in ${min} minutes.`,
    why: 'Verifying your email lets you receive trip invitations.',
    footer: "If you didn't create a PeerT account, you can ignore this email.",
  },
} as const;

export function emailVerificationEmail({ lang, name, code, ttlMinutes }: EmailVerificationInput) {
  const c = copy[lang];
  const safeName = escapeHtml(name);

  const html = `<!doctype html>
<html><body style="margin:0;background:#FFF8F4;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#2B2320">
  <div style="max-width:480px;margin:0 auto;padding:32px 24px">
    <p style="font-size:28px;font-weight:800;margin:0 0 24px">PeerT</p>
    <p style="font-size:16px;line-height:1.5;margin:0 0 12px">${c.hello(safeName)}</p>
    <p style="font-size:16px;line-height:1.5;margin:0 0 16px">${c.intro}</p>
    <p style="font-size:36px;font-weight:800;letter-spacing:8px;margin:0 0 16px;font-family:Menlo,Consolas,monospace">${code}</p>
    <p style="font-size:14px;line-height:1.5;margin:0 0 8px;color:#6B5E57">${c.expires(ttlMinutes)}</p>
    <p style="font-size:14px;line-height:1.5;margin:0 0 24px;color:#6B5E57">${c.why}</p>
    <p style="font-size:13px;line-height:1.5;margin:0;color:#6B5E57">${c.footer}</p>
  </div>
</body></html>`;

  const text = [
    c.hello(name),
    '',
    c.intro,
    code,
    '',
    c.expires(ttlMinutes),
    c.why,
    '',
    c.footer,
  ].join('\n');

  return { subject: c.subject, html, text };
}
