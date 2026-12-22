import { ExternalServiceError } from './externalService';

/** The model declined to answer (safety classifiers), even after the server-side fallback. */
export class AiDeclinedError extends ExternalServiceError {
  constructor() {
    super('The assistant could not help with that request');
  }
}

export class AiUnavailableError extends ExternalServiceError {
  constructor() {
    super('The assistant is temporarily unavailable');
  }
}

export class SupportConversationNotFoundError extends Error {
  constructor() {
    super('Support conversation not found');
  }
}
