/**
 * Trip invitation email. Trip and inviter names are user-controlled, so they
 * are HTML-escaped; the code is from our own alphabet.
 */
export type EmailLanguage = 'es' | 'en';

export interface TripInviteEmailInput {
  lang: EmailLanguage;
  inviterName: string;
  tripName: string;
  inviteCode: string;
}

const copy = {
  es: {
    subject: (inviter: string, trip: string) => `${inviter} te invitó a "${trip}" en PeerT`,
    heading: (inviter: string, trip: string) => `${inviter} te invitó a <strong>${trip}</strong>`,
    intro: 'Súmate al viaje para proponer destinos y votar con el grupo.',
    steps: 'Abre PeerT con una cuenta a este email, verifícalo y acepta la invitación desde Inicio. O usa este código en "Unirme con código":',
    open: 'Abrir en PeerT',
    footer: 'Si no esperabas este email, puedes ignorarlo. La invitación vence en 14 días.',
  },
  en: {
    subject: (inviter: string, trip: string) => `${inviter} invited you to "${trip}" on PeerT`,
    heading: (inviter: string, trip: string) => `${inviter} invited you to <strong>${trip}</strong>`,
    intro: 'Join the trip to propose destinations and vote with the group.',
    steps: 'Open PeerT with an account on this email, verify it and accept the invite from Home. Or use this code in "Join with code":',
    open: 'Open in PeerT',
    footer: "If you weren't expecting this email, you can ignore it. The invite expires in 14 days.",
  },
} as const;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** "K7QX29MDXY" → "K7QX-29MD-XY" for readability. */
export function formatInviteCode(code: string): string {
  return code.match(/.{1,4}/g)?.join('-') ?? code;
}

export function tripInviteEmail({ lang, inviterName, tripName, inviteCode }: TripInviteEmailInput) {
  const c = copy[lang];
  const code = formatInviteCode(inviteCode);
  const link = `peert://join/${inviteCode}`;
  const inviter = escapeHtml(inviterName);
  const trip = escapeHtml(tripName);

  const html = `<!doctype html>
<html><body style="margin:0;background:#FFF8F4;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#2B2320">
  <div style="max-width:480px;margin:0 auto;padding:32px 24px">
    <p style="font-size:28px;font-weight:800;margin:0 0 24px">PeerT</p>
    <p style="font-size:20px;line-height:1.4;margin:0 0 12px">${c.heading(inviter, trip)}</p>
    <p style="font-size:16px;line-height:1.5;margin:0 0 20px;color:#6B5E57">${c.intro}</p>
    <p style="font-size:16px;line-height:1.5;margin:0 0 12px">${c.steps}</p>
    <p style="font-size:28px;font-weight:700;letter-spacing:2px;background:#FFF0EC;border-radius:16px;padding:16px;text-align:center;margin:0 0 20px">${code}</p>
    <p style="text-align:center;margin:0 0 28px"><a href="${link}" style="display:inline-block;background:#FF6B4A;color:#2B2320;font-weight:700;font-size:16px;text-decoration:none;padding:14px 28px;border-radius:16px">${c.open}</a></p>
    <p style="font-size:14px;line-height:1.5;color:#6B5E57;margin:0">${c.footer}</p>
  </div>
</body></html>`;

  const text = [
    c.subject(inviterName, tripName),
    '',
    c.intro,
    c.steps.replace(/<[^>]+>/g, ''),
    code,
    '',
    `${c.open}: ${link}`,
    '',
    c.footer,
  ].join('\n');

  // Names may contain newlines; keep the subject a single line.
  return { subject: c.subject(inviterName, tripName).replace(/\s+/g, ' ').trim(), html, text };
}
