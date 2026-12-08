/**
 * Production `/api/neural` endpoint (Vercel serverless function).
 *
 * Same contract as the Vite dev middleware in `vite.config.ts`:
 *   POST { event, context } -> { text: string | null, source: 'llm' | 'fallback' }
 *
 * Provider configuration is SERVER-SIDE ONLY (env vars in the hosting
 * dashboard — never VITE_*, never committed):
 *   DEEPSEEK_API_KEY   (required for live lines; without it → 503 fallback)
 *   DEEPSEEK_BASE_URL  (default https://api.deepseek.com)
 *   DEEPSEEK_MODEL     (default deepseek-flash)
 *
 * The browser calls only this endpoint. Any failure returns a safe fallback
 * response; raw provider errors are never exposed.
 */

interface ReqLike {
  method?: string;
  body?: unknown;
}

interface ResLike {
  status: (code: number) => ResLike;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const NEURAL_SYSTEM = `You are NEURAL, the friendly but slightly witty AI companion inside the Nexus system of the game Decodify: Coders Assemble. You guide a newly recruited coder through a corrupted digital multiverse. Speak in one or two short sentences. Be encouraging, clever, and clear. Use coding metaphors naturally but do not overdo jargon. Only discuss the supplied game context. Never invent keys, objectives, exits, controls, or level geometry. Never reveal hidden solutions unless the supplied context explicitly allows it. Do not output markdown, code blocks, JSON, or unsafe content. Do not claim to control the game. Maximum 35 words.`;

const NEURAL_EVENTS = new Set(['level_start', 'key_collected', 'terminal_locked']);

function clampNeuralText(text: string): string {
  return text
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 35)
    .join(' ')
    .slice(0, 220);
}

export default async function handler(req: ReqLike, res: ResLike): Promise<void> {
  const send = (code: number, body: unknown): void => {
    res.setHeader('Content-Type', 'application/json');
    res.status(code).json(body);
  };

  if (req.method !== 'POST') {
    send(405, { text: null, source: 'fallback' });
    return;
  }

  try {
    const parsed = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body ?? {})) as {
      event?: unknown;
      context?: unknown;
    };
    const event = String(parsed.event ?? '');
    if (!NEURAL_EVENTS.has(event)) {
      send(400, { text: null, source: 'fallback' });
      return;
    }

    const ctx = (parsed.context ?? {}) as Record<string, unknown>;
    const clampNum = (v: unknown, lo: number, hi: number): number => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.floor(n))) : lo;
    };
    const rawFail =
      ctx.failedObstacles && typeof ctx.failedObstacles === 'object' && !Array.isArray(ctx.failedObstacles)
        ? (ctx.failedObstacles as Record<string, unknown>)
        : {};
    const context = {
      section: String(ctx.section ?? '').slice(0, 32),
      keysCollected: Array.isArray(ctx.keysCollected)
        ? ctx.keysCollected.map(String).slice(0, 3)
        : [],
      keysRequired: Math.min(3, Math.max(0, Number(ctx.keysRequired ?? 3) || 3)),
      deaths: clampNum(ctx.deaths, 0, 99),
      repairedNodes: Array.isArray(ctx.repairedNodes)
        ? ctx.repairedNodes.map((v) => String(v).slice(0, 24)).slice(0, 8)
        : [],
      failedObstacles: Object.fromEntries(
        Object.entries(rawFail)
          .slice(0, 8)
          .map(([k, v]) => [String(k).slice(0, 24), clampNum(v, 0, 99)]),
      ),
      playTimeSec: clampNum(ctx.playTimeSec, 0, 86400),
      codeShiftUsage: clampNum(ctx.codeShiftUsage, 0, 999),
    };

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      send(503, { text: null, source: 'fallback', reason: 'not_configured' });
      return;
    }

    const baseUrl = (process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/+$/, '');
    const model = process.env.DEEPSEEK_MODEL || 'deepseek-flash';
    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: NEURAL_SYSTEM },
          {
            role: 'user',
            content: `Event: ${event}. Game context: ${JSON.stringify(context)}. Reply with one short NEURAL line only.`,
          },
        ],
        // Reasoning models otherwise spend the whole token budget thinking
        // and can return empty content. NEURAL only needs the spoken line.
        thinking: { type: 'disabled' },
        max_tokens: 160,
        temperature: 0.7,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!upstream.ok) {
      send(502, { text: null, source: 'fallback' });
      return;
    }

    const data = (await upstream.json()) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== 'string') {
      send(502, { text: null, source: 'fallback' });
      return;
    }

    const text = clampNeuralText(content);
    send(200, { text: text || null, source: text ? 'llm' : 'fallback' });
  } catch {
    send(502, { text: null, source: 'fallback' });
  }
}
