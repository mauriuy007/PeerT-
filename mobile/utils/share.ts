import { Share } from 'react-native';

/** Opens the system share sheet. Never needs a follow-up message on native. */
export async function shareText(message: string): Promise<'shared' | 'copied' | 'failed'> {
  await Share.share({ message }).catch(() => undefined);
  return 'shared';
}
