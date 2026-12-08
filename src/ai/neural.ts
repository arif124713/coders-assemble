/**
 * NEURAL companion client (Decodify: Coders Assemble).
 *
 * Calls ONLY our own same-origin endpoint (`POST /api/neural`), never a
 * provider directly from the browser. The endpoint holds the provider key
 * server-side (see `api/neural.ts` for Vercel and the Vite dev middleware in
 * `vite.config.ts`).
 *
 * Contract: any failure (no endpoint, slow, malformed, no key configured)
 * resolves to `null` — callers immediately fall back to authored dialogue.
 * Responses are treated as untrusted plain text: clamped to 35 words,
 * control characters stripped, never executed or used as game state.
 */

export type NeuralEvent = 'level_start' | 'key_collected' | 'terminal_locked';

export interface NeuralContext {
  section: string;
  keysCollected: string[];
  keysRequired: number;
}

const ENDPOINT = '/api/neural';
const TIMEOUT_MS = 4000;
const cache = new Map<string, string>();
/** Keys that already failed; never hammer the endpoint for the same event. */
const failed = new Set<string>();
/** Keys with a request currently in flight, so touching a wall of text once. */
const inFlight = new Map<string, Promise<string | null>>();

function sanitize(text: string): string | null {
  const cleaned = text
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 35)
    .join(' ');
  return cleaned.length > 0 ? cleaned.slice(0, 220) : null;
}

/** Fetch one context-aware NEURAL line, or null to use the authored fallback. */
export function getNeuralLine(
  event: NeuralEvent,
  context: NeuralContext,
): Promise<string | null> {
  const cacheKey = `${event}:${context.section}:${context.keysCollected.join(',')}:${context.keysRequired}`;
  const cached = cache.get(cacheKey);
  if (cached) return Promise.resolve(cached);
  // A failed call already fell back to authored dialogue; don't re-request the
  // same event (e.g. the locked terminal would otherwise poll every cooldown).
  if (failed.has(cacheKey)) return Promise.resolve(null);

  const pending = inFlight.get(cacheKey);
  if (pending) return pending;

  const request = fetchLine(event, context)
    .then((line) => {
      if (line) cache.set(cacheKey, line);
      else failed.add(cacheKey);
      return line;
    })
    .catch(() => {
      failed.add(cacheKey);
      return null;
    })
    .finally(() => inFlight.delete(cacheKey));

  inFlight.set(cacheKey, request);
  return request;
}

async function fetchLine(
  event: NeuralEvent,
  context: NeuralContext,
): Promise<string | null> {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event, context }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) return null;

  const data = (await response.json()) as { text?: unknown };
  if (typeof data.text !== 'string') return null;

  return sanitize(data.text);
}
