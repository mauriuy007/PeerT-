/**
 * Pseudo-locale for layout testing (Notion design spec §6: every label must
 * survive +40% text expansion). Accents every letter, pads the string by ~40%
 * and brackets it so truncation is easy to spot. `{{placeholders}}` are kept
 * intact so interpolation still works.
 */
const ACCENTED: Record<string, string> = {
  a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', c: 'ç', n: 'ñ', y: 'ý',
  A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú', C: 'Ç', N: 'Ñ', Y: 'Ý',
};

function pseudoString(value: string): string {
  const parts = value.split(/(\{\{[^}]+\}\})/g);
  const visibleLength = parts.reduce((n, p) => (p.startsWith('{{') ? n : n + p.length), 0);
  const body = parts
    .map((p) => (p.startsWith('{{') ? p : p.replace(/[A-Za-z]/g, (ch) => ACCENTED[ch] ?? ch)))
    .join('');
  const padding = '~'.repeat(Math.ceil(visibleLength * 0.4));
  return `[${body}${padding}]`;
}

export function pseudoLocalize<T>(resource: T): T {
  if (typeof resource === 'string') return pseudoString(resource) as T;
  if (resource && typeof resource === 'object') {
    return Object.fromEntries(
      Object.entries(resource).map(([k, v]) => [k, pseudoLocalize(v)]),
    ) as T;
  }
  return resource;
}
