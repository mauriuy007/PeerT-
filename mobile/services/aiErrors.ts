import i18n from '../i18n';
import { ApiError } from './api';

/** Localised message for a failed AI call (the backend's messages are in English). */
export function aiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 429) return i18n.t('ai.errorLimit');
    if (error.status === 422) return i18n.t('ai.errorDeclined');
    if (error.status >= 500) return i18n.t('ai.errorUnavailable');
  }
  return error instanceof Error ? error.message : i18n.t('errors.unknown');
}
