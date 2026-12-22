import * as SecureStore from 'expo-secure-store';

// Bump the version when what we send, or who receives it, changes: everyone is asked again.
const consentKey = (userId: number) => `peert.aiConsent.v1.${userId}`;

export async function hasAiConsent(userId: number): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(consentKey(userId))) === 'yes';
  } catch {
    return false;
  }
}

export async function saveAiConsent(userId: number): Promise<void> {
  try {
    await SecureStore.setItemAsync(consentKey(userId), 'yes');
  } catch {
    // Keychain write failed: the consent holds for this visit and is asked again next time.
  }
}
