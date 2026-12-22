// Same key and version as aiConsent.ts. The browser has no secure store, and a
// yes/no answer isn't a secret, so it goes to localStorage.
const consentKey = (userId: number) => `peert.aiConsent.v1.${userId}`;

export async function hasAiConsent(userId: number): Promise<boolean> {
  try {
    return localStorage.getItem(consentKey(userId)) === 'yes';
  } catch {
    return false;
  }
}

export async function saveAiConsent(userId: number): Promise<void> {
  try {
    localStorage.setItem(consentKey(userId), 'yes');
  } catch {
    // Storage blocked: the consent holds for this visit and is asked again next time.
  }
}
