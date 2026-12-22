export class ExternalServiceError extends Error {
  /** HTTP status to answer the client with (502 upstream failure, 503 unavailable, 504 timeout…). */
  readonly status: number;

  constructor(message = 'External service error', status = 502) {
    super(message);
    this.status = status;
  }
}
