import { fileURLToPath, URL } from 'node:url';
import { defineConfig, loadEnv, type Plugin } from 'vite';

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

/**
 * Dev-only `/api/neural` endpoint with the SAME contract as `api/neural.ts`
 * (Vercel). The provider key lives only in server-side env (`DEEPSEEK_API_KEY`
 * in `.env.local` locally, dashboard env in production) — never VITE_*,
 * never in the browser bundle. No key configured → 503 fallback response and
 * the game simply uses its authored NEURAL lines.
 */
function neuralDevApi(env: Record<string, string>): Plugin {
  return {
    name: 'decodify-neural-api',
    configureServer(server) {
      server.middlewares.use('/api/neural', async (req, res) => {
        const send = (code: number, body: unknown): void => {
          res.statusCode = code;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(body));
        };
        if (req.method !== 'POST') return send(405, { text: null, source: 'fallback' });

        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const raw = Buffer.concat(chunks).toString('utf8');
          const parsed = JSON.parse(raw || '{}') as { event?: unknown; context?: unknown };
          const event = String(parsed.event ?? '');
          if (!NEURAL_EVENTS.has(event)) return send(400, { text: null, source: 'fallback' });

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

          const apiKey = env.DEEPSEEK_API_KEY;
          if (!apiKey) return send(503, { text: null, source: 'fallback', reason: 'not_configured' });

          const baseUrl = (env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/+$/, '');
          const model = env.DEEPSEEK_MODEL || 'deepseek-flash';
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
          if (!upstream.ok) return send(502, { text: null, source: 'fallback' });

          const data = (await upstream.json()) as {
            choices?: Array<{ message?: { content?: unknown } }>;
          };
          const content = data.choices?.[0]?.message?.content;
          if (typeof content !== 'string') return send(502, { text: null, source: 'fallback' });

          const text = clampNeuralText(content);
          return send(200, { text: text || null, source: text ? 'llm' : 'fallback' });
        } catch {
          // Never leak provider errors to the browser.
          return send(502, { text: null, source: 'fallback' });
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    // Relative base keeps the build portable: Vercel, Netlify, GitHub Pages,
    // or even opening `dist/index.html` from disk all work.
    base: './',
    plugins: [neuralDevApi(env)],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      open: false,
      proxy: {
        // Starter's optional FreeLLMAPI seam (unused by Coders Assemble;
        // NEURAL uses the same-origin /api/neural endpoint above instead).
        '/llm': {
          target: env.FREELLMAPI_URL || 'http://localhost:3001',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/llm/, ''),
        },
      },
    },
    build: {
      target: 'es2022',
      assetsInlineLimit: 0,
    },
  };
});
