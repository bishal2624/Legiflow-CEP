import { getAiModelChain } from '@/ai/genkit';

export const MAX_DOCUMENT_CHARS = 120_000;
export const DEFAULT_AI_TIMEOUT_MS = 55_000;
export const DEFAULT_ATTEMPT_TIMEOUT_MS = 20_000;

export class AiConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiConfigurationError';
  }
}

export class AiTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiTimeoutError';
  }
}

export class AiUnprocessableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiUnprocessableError';
  }
}

function isPlaceholderValue(value: string): boolean {
  return /your_|placeholder|example|replace_/i.test(value);
}

export function getConfiguredGeminiApiKey(): string | undefined {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.GOOGLE_API_KEY,
    process.env.GOOGLE_GENAI_API_KEY,
  ];
  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (trimmed && !isPlaceholderValue(trimmed)) {
      return trimmed;
    }
  }
  return undefined;
}

export function hasGeminiApiKey(): boolean {
  return Boolean(getConfiguredGeminiApiKey());
}

export function requireGeminiApiKey(): void {
  if (!hasGeminiApiKey()) {
    throw new AiConfigurationError(
      'AI service is not configured. Set GEMINI_API_KEY in your server environment (.env.local or deployment settings).'
    );
  }
}

export function redactSensitiveInfo(input: string): string {
  if (!input) return input;
  let output = input;
  const activeKey = getConfiguredGeminiApiKey();
  if (activeKey) {
    output = output.split(activeKey).join('[REDACTED]');
  }
  output = output.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_API_KEY]');
  output = output.replace(/([?&]key=)[^&\s"']+/gi, '$1[REDACTED]');
  return output;
}

export function prepareDocumentText(
  text: string,
  maxChars: number = MAX_DOCUMENT_CHARS
): { text: string; truncated: boolean; originalLength: number } {
  const normalized = text
    .replace(/\r\n/g, '\n')
    .replace(/\u0000/g, '')
    .trim();

  if (normalized.length <= maxChars) {
    return {
      text: normalized,
      truncated: false,
      originalLength: normalized.length,
    };
  }

  return {
    text: `${normalized.slice(0, maxChars)}\n\n[Document truncated at ${maxChars.toLocaleString()} characters for AI processing.]`,
    truncated: true,
    originalLength: normalized.length,
  };
}

export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number = DEFAULT_AI_TIMEOUT_MS,
  operationName = 'AI request'
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(
        new AiTimeoutError(
          `${operationName} timed out after ${Math.round(timeoutMs / 1000)} seconds. Please try with a shorter document or retry.`
        )
      );
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function getErrorStatusCode(error: unknown): number | undefined {
  const status = (error as { status?: unknown })?.status;
  return typeof status === 'number' ? status : undefined;
}

export function isModelUnavailableError(error: unknown): boolean {
  const statusCode = getErrorStatusCode(error);
  const lower = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    statusCode === 404 ||
    lower.includes('not_found') ||
    lower.includes('no longer available to new users') ||
    lower.includes('is not found for api version') ||
    lower.includes('not supported for generatecontent') ||
    (lower.includes('model') && lower.includes('deprecated'))
  );
}

export function isRetryableAiError(error: unknown): {
  retryable: boolean;
  skipSameModelRetries: boolean;
} {
  if (
    error instanceof AiConfigurationError ||
    error instanceof AiUnprocessableError
  ) {
    return { retryable: false, skipSameModelRetries: true };
  }

  if (error instanceof AiTimeoutError) {
    return { retryable: true, skipSameModelRetries: false };
  }

  const statusCode = getErrorStatusCode(error);
  const lower = (error instanceof Error ? error.message : String(error)).toLowerCase();

  // Never retry auth/permission/bad-request/safety errors
  if (
    statusCode === 401 ||
    statusCode === 403 ||
    statusCode === 400 ||
    lower.includes('permission_denied') ||
    lower.includes('access_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('invalid api key') ||
    lower.includes('safety') ||
    lower.includes('recitation')
  ) {
    return { retryable: false, skipSameModelRetries: true };
  }

  // If a specific model ID is unavailable (404), fall back directly without retrying the same model
  if (isModelUnavailableError(error)) {
    return { retryable: true, skipSameModelRetries: true };
  }

  if (
    statusCode === 503 ||
    statusCode === 429 ||
    lower.includes('503 service unavailable') ||
    lower.includes('experiencing high demand') ||
    lower.includes('resource_exhausted') ||
    lower.includes('rate limit') ||
    lower.includes('quota') ||
    lower.includes('fetch failed') ||
    lower.includes('econnreset') ||
    lower.includes('etimedout') ||
    lower.includes('enotfound') ||
    lower.includes('econnrefused')
  ) {
    return { retryable: true, skipSameModelRetries: false };
  }

  return { retryable: false, skipSameModelRetries: true };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface ExecuteAiOptions {
  perAttemptTimeoutMs?: number;
  totalDeadlineMs?: number;
  maxRetriesPerModel?: number;
  baseBackoffMs?: number;
}

export async function executeWithAiFallback<T>(
  operationName: string,
  runForModel: (model: string) => Promise<T>,
  options: ExecuteAiOptions = {}
): Promise<T> {
  requireGeminiApiKey();

  const models = getAiModelChain();
  const primaryModel = models[0];
  const perAttemptTimeoutMs =
    options.perAttemptTimeoutMs ?? DEFAULT_ATTEMPT_TIMEOUT_MS;
  const totalDeadlineMs = options.totalDeadlineMs ?? 52_000;
  const maxRetriesPerModel = options.maxRetriesPerModel ?? 1;
  const baseBackoffMs = options.baseBackoffMs ?? 450;

  const startedAt = Date.now();
  let lastError: unknown;

  console.info(`[AI] Starting "${operationName}" (primary=${primaryModel})`);

  for (let mIdx = 0; mIdx < models.length; mIdx++) {
    const model = models[mIdx];
    if (mIdx > 0) {
      console.warn(
        `[AI] Falling back for "${operationName}" -> model=${model} (primary=${primaryModel})`
      );
    }

    for (let attempt = 0; attempt <= maxRetriesPerModel; attempt++) {
      const elapsed = Date.now() - startedAt;
      const remainingMs = totalDeadlineMs - elapsed;
      if (remainingMs <= 1500) {
        throw (
          lastError ??
          new AiTimeoutError(
            `${operationName} exceeded the ${Math.round(totalDeadlineMs / 1000)}s request budget.`
          )
        );
      }

      const attemptTimeout = Math.min(perAttemptTimeoutMs, remainingMs);
      const attemptStart = Date.now();

      try {
        const result = await withTimeout(
          runForModel(model),
          attemptTimeout,
          `${operationName} (${model})`
        );

        const totalMs = Date.now() - startedAt;
        if (model === primaryModel) {
          console.info(
            `[AI] "${operationName}" succeeded with primary model=${model} (attempt=${attempt + 1}, ${totalMs}ms)`
          );
        } else {
          console.warn(
            `[AI] "${operationName}" succeeded using fallback model=${model} (primary=${primaryModel} unavailable, attempt=${attempt + 1}, ${totalMs}ms)`
          );
        }
        return result;
      } catch (err) {
        lastError = err;
        const { retryable, skipSameModelRetries } = isRetryableAiError(err);
        const safeMsg = redactSensitiveInfo(
          err instanceof Error ? err.message : String(err)
        ).slice(0, 180);

        console.warn(
          `[AI] "${operationName}" failed on model=${model} (attempt=${attempt + 1}, ${Date.now() - attemptStart}ms): ${safeMsg}`
        );

        if (!retryable) {
          throw err;
        }

        if (skipSameModelRetries || attempt >= maxRetriesPerModel) {
          break;
        }

        const backoff = Math.min(
          2500,
          baseBackoffMs * Math.pow(2, attempt) + Math.floor(Math.random() * 150)
        );
        if (Date.now() - startedAt + backoff >= totalDeadlineMs) {
          break;
        }
        await sleep(backoff);
      }
    }
  }

  throw lastError ?? new Error(`${operationName} failed across all configured models.`);
}

export function getAiErrorDetails(error: unknown): {
  status: number;
  message: string;
} {
  if (error instanceof AiConfigurationError) {
    return { status: 503, message: error.message };
  }
  if (error instanceof AiTimeoutError) {
    return { status: 504, message: error.message };
  }
  if (error instanceof AiUnprocessableError) {
    return { status: 422, message: error.message };
  }

  const rawMessage = error instanceof Error ? error.message : String(error);
  const safeMessage = redactSensitiveInfo(rawMessage);
  const lower = safeMessage.toLowerCase();
  const statusCode = getErrorStatusCode(error);

  // 1. Rate limits & quota exhaustion
  if (
    statusCode === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('429')
  ) {
    return {
      status: 429,
      message:
        'Gemini API rate limit or quota exceeded. Please wait a moment and try again, or check your Google AI Studio quota.',
    };
  }

  // 1b. Temporary Gemini service capacity / high demand (503)
  if (
    statusCode === 503 ||
    lower.includes('503 service unavailable') ||
    lower.includes('experiencing high demand') ||
    lower.includes('unavailable')
  ) {
    return {
      status: 503,
      message:
        'The Gemini models are currently experiencing high demand (503 Service Unavailable). Automatic retries and fallback models were attempted; please retry in a moment.',
    };
  }

  // 2. Service permission denied / API key restrictions / API not enabled
  if (
    lower.includes('permission_denied') ||
    lower.includes('access_denied') ||
    lower.includes('permission denied on the service') ||
    lower.includes('api_key_service_blocked') ||
    lower.includes('api_key_http_referrer_blocked') ||
    lower.includes('has not been used in project') ||
    lower.includes('it is disabled') ||
    statusCode === 403
  ) {
    return {
      status: 403,
      message:
        'Permission denied by Google Generative Language API (403). Your GEMINI_API_KEY does not have access to generativelanguage.googleapis.com (for example, it may be a Firebase-only key or restricted in Google Cloud). Use a Gemini API key from Google AI Studio or enable the Generative Language API for this key.',
    };
  }

  // 3. Invalid or malformed API key
  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key') ||
    lower.includes('pass in the api key') ||
    statusCode === 401 ||
    lower.includes('401 unauthorized')
  ) {
    return {
      status: 401,
      message:
        'Gemini API rejected the configured GEMINI_API_KEY as invalid or unauthorized. Please verify GEMINI_API_KEY in .env.local.',
    };
  }

  // 4. Model unavailable, deprecated, or invalid model ID
  if (isModelUnavailableError(error)) {
    const modelName =
      process.env.GEMINI_MODEL?.trim() || 'googleai/gemini-3.8-flash';
    return {
      status: 502,
      message: `Configured Gemini model ("${modelName}") is unavailable or unsupported for this API key. Set GEMINI_MODEL=googleai/gemini-3.8-flash in .env.local.`,
    };
  }

  // 5. Safety or empty-candidate blocks
  if (
    lower.includes('safety') ||
    lower.includes('recitation') ||
    lower.includes('no valid candidates')
  ) {
    return {
      status: 422,
      message:
        'The AI model could not return output for this document (blocked by content safety filters or empty candidates).',
    };
  }

  // 6. Request validation / bad argument
  if (
    statusCode === 400 ||
    lower.includes('invalid_argument') ||
    lower.includes('failed_precondition')
  ) {
    return {
      status: 400,
      message: safeMessage || 'Invalid request sent to Gemini API.',
    };
  }

  // 7. Network / DNS / connectivity errors
  if (
    lower.includes('fetch failed') ||
    lower.includes('enotfound') ||
    lower.includes('econnrefused') ||
    lower.includes('econnreset') ||
    lower.includes('etimedout') ||
    lower.includes('network')
  ) {
    return {
      status: 502,
      message:
        'Network error while connecting to Google Gemini API. Please check your internet connection and try again.',
    };
  }

  return {
    status: 500,
    message: safeMessage || 'An unexpected AI processing error occurred.',
  };
}
