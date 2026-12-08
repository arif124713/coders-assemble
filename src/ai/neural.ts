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

import { bus } from '@/core/EventBus';

export type NeuralEvent = 'level_start' | 'key_collected' | 'terminal_locked';

export interface NeuralContext {
  section: string;
  keysCollected: string[];
  keysRequired: number;
  /** Debug Protocol progress signals (all optional, clamped server-side). */
  deaths?: number;
  repairedNodes?: string[];
  failedObstacles?: Record<string, number>;
  playTimeSec?: number;
  codeShiftUsage?: number;
}

const ENDPOINT = '/api/neural';
const TIMEOUT_MS = 4000;
const cache = new Map<string, string>();
/** Keys that already failed; never hammer the endpoint for the same event. */
const failed = new Set<string>();
/** Keys with a request currently in flight, so touching a wall of text once. */
const inFlight = new Map<string, Promise<string | null>>();

/** Sanitize model output to plain text: strip controls, cap 35 words/220 chars. */
export function sanitizeNeuralText(text: string): string | null {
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
      // LIVE/OFFLINE status reflects the real outcome of this first attempt
      // for the event (later calls are cached/failure-cached as before).
      if (line) {
        cache.set(cacheKey, line);
        bus.emit('neural:status', { online: true });
      } else {
        failed.add(cacheKey);
        bus.emit('neural:status', { online: false });
      }
      return line;
    })
    .catch(() => {
      failed.add(cacheKey);
      bus.emit('neural:status', { online: false });
      return null;
    })
    .finally(() => inFlight.delete(cacheKey));

  inFlight.set(cacheKey, request);
  return request;
}

export interface AdaptiveContext {
  deaths: number;
  failedObstacles: Record<string, number>;
  codeShiftUsage: number;
  currentLevel: string;
}

/**
 * Authored adaptive hints from failure tracking (pure, threshold-based).
 * Returns a hint only after repeated failure — never on first mistakes.
 */
export function adaptiveHintFor(ctx: AdaptiveContext): string | null {
  const sectionFailures = Object.entries(ctx.failedObstacles ?? {})
    .filter(([key]) => key.startsWith('section:'))
    .sort((a, b) => b[1] - a[1]);
  if (sectionFailures[0] && sectionFailures[0][1] >= 3) {
    return 'That stretch keeps catching you — slow down, read the signs, then commit to one clean line.';
  }
  if ((ctx.failedObstacles?.terminal ?? 0) >= 2) {
    return 'The terminal only wants the keys. Check the HUD counter and backtrack the ledges once.';
  }
  if (ctx.deaths >= 5) {
    return 'Resetting is part of debugging. One careful attempt beats five rushed ones.';
  }
  if (
    ctx.codeShiftUsage === 0 &&
    (ctx.currentLevel === 'nexus-02' || ctx.currentLevel === 'nexus-03')
  ) {
    return 'Hint: press Q to CODE SHIFT — hidden platforms appear and corrupted hazards go offline.';
  }
  return null;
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

  return sanitizeNeuralText(data.text);
}
