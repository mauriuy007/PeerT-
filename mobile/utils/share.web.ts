/** Browser share sheet where there is one; otherwise copies the text. */
export async function shareText(message: string): Promise<'shared' | 'copied' | 'failed'> {
  if (navigator.share) {
    try {
      await navigator.share({ text: message });
      return 'shared';
    } catch (e: any) {
      if (e?.name === 'AbortError') return 'shared'; // closed by the user
    }
  }
  try {
    await navigator.clipboard.writeText(message);
    return 'copied';
  } catch {
    return 'failed';
  }
}
