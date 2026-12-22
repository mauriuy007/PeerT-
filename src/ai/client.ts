import Anthropic from '@anthropic-ai/sdk';
import { AiDeclinedError, AiUnavailableError } from '../errors/ai';

export const AI_MODEL = 'claude-opus-5-6';

/**
 * If the model's safety classifiers decline a request, the API re-runs it on
 * the fallback model Anthropic recommends, inside the same call.
 */
export const AI_FALLBACK = {
  betas: ['server-side-fallback-2026-07-01'],
  fallbacks: 'default',
} satisfies Pick<Anthropic.Beta.Messages.MessageCreateParamsNonStreaming, 'betas' | 'fallbacks'>;

let client: Anthropic | undefined;

/** Created on first use so the API still boots when AI is not configured. */
export function getAiClient(): Anthropic {
  client ??= new Anthropic({ timeout: 60_000, maxRetries: 1 });
  return client;
}

// USD per million tokens for AI_MODEL. Only used for the cost estimate in logs.
const PRICE = { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 };

/** Logs tokens and estimated cost. Never logs prompts, replies or user data. */
export function logAiUsage(feature: string, message: Anthropic.Beta.Messages.BetaMessage): number {
  const u = message.usage;
  const costUsd =
    (u.input_tokens * PRICE.input +
      u.output_tokens * PRICE.output +
      (u.cache_creation_input_tokens ?? 0) * PRICE.cacheWrite +
      (u.cache_read_input_tokens ?? 0) * PRICE.cacheRead) /
    1_000_000;
  console.log(
    `[ai] feature=${feature} model=${message.model} stop=${message.stop_reason} ` +
      `in=${u.input_tokens} out=${u.output_tokens} cache_read=${u.cache_read_input_tokens ?? 0} ` +
      `cost_usd~${costUsd.toFixed(4)}`,
  );
  return costUsd;
}

/** Throws unless the model finished its answer normally. Call before reading `content`. */
export function assertCompleted(message: Anthropic.Beta.Messages.BetaMessage): void {
  if (message.stop_reason === 'end_turn') return;
  if (message.stop_reason === 'refusal') throw new AiDeclinedError();
  console.error(`[ai] unusable response: stop_reason=${message.stop_reason}`);
  throw new AiUnavailableError();
}

/** Maps SDK failures to app errors. Anything that is not an SDK error is rethrown unchanged. */
export function toAiError(error: unknown): unknown {
  if (error instanceof Anthropic.AuthenticationError) {
    console.error('[ai] authentication failed: check ANTHROPIC_API_KEY');
  } else if (error instanceof Anthropic.RateLimitError) {
    console.error('[ai] rate limited by the Claude API');
  } else if (error instanceof Anthropic.APIError) {
    console.error(`[ai] Claude API error status=${error.status ?? 'none'} type=${error.name}`);
  } else if (error instanceof Anthropic.AnthropicError) {
    // Missing credentials, or structured output that could not be parsed.
    console.error(`[ai] SDK error: ${error.name}`);
  } else {
    return error;
  }
  return new AiUnavailableError();
}
