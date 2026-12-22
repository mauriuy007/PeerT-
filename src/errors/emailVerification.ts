/**
 * Email-verification errors carry their HTTP status and a stable `code`, so the
 * app can tell them apart without parsing messages.
 */
export class EmailVerificationError extends Error {
  constructor(message: string, readonly status: number, readonly code: string) {
    super(message);
  }
}

/** Invites by email are only shown or accepted once the account email is verified. */
export class EmailNotVerifiedError extends EmailVerificationError {
  constructor() {
    super('Verify your email to see and answer trip invitations', 403, 'EMAIL_NOT_VERIFIED');
  }
}

export class EmailAlreadyVerifiedError extends EmailVerificationError {
  constructor() {
    super('Email is already verified', 409, 'EMAIL_ALREADY_VERIFIED');
  }
}

export class VerificationCooldownError extends EmailVerificationError {
  constructor(readonly retryAfterSeconds: number) {
    super('A code was sent moments ago, wait before asking for another', 429, 'VERIFICATION_COOLDOWN');
  }
}

export class InvalidVerificationCodeError extends EmailVerificationError {
  constructor(readonly attemptsLeft: number) {
    super('Wrong code', 400, 'INVALID_VERIFICATION_CODE');
  }
}

/** Expired, used up its attempts, never requested, or sent to a previous email. */
export class VerificationCodeExpiredError extends EmailVerificationError {
  constructor() {
    super('This code is no longer valid, ask for a new one', 400, 'VERIFICATION_CODE_EXPIRED');
  }
}
