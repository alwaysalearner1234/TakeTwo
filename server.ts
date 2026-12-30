import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL = 'gemini-helium';

function hasGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

function getGeminiClient(): GoogleGenAI | null {
  if (!hasGeminiKey()) return null;
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function sendGeminiError(res: Response, err: unknown) {
  const message =
    err instanceof Error ? err.message : 'Unexpected server error calling Gemini.';
  const lower = message.toLowerCase();
  if (lower.includes('api_key') || lower.includes('permission_denied') || lower.includes('403')) {
    res.status(403).json({
      error:
        'The Gemini API key could not authenticate. Check your key in Settings > Secrets, or switch to offline demo mode to keep practicing.',
      code: 'AUTH_ERROR',
    });
    return;
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    res.status(429).json({
      error:
        'Gemini API quota reached. Try again shortly, check your billing-enabled key in Settings > Secrets, or switch to offline demo mode.',
      code: 'QUOTA_ERROR',
    });
    return;
  }
  res.status(502).json({
    error: `Gemini rehearsal service error: ${message}`,
    code: 'UPSTREAM_ERROR',
  });
}

function requireKey(res: Response): GoogleGenAI | null {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured on this server.',
      code: 'MISSING_API_KEY',
    });
    return null;
  }
  return ai;
}

function safeParseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw.trim()) as T;
  } catch {
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(raw.slice(start, end + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, geminiConfigured: hasGeminiKey() });
  });

  // 1. Generate counterpart's next line with strict fact-locking
  app.post('/api/rehearse/reply', async (req: Request, res: Response) => {
    const ai = requireKey(res);
    if (!ai) return;

    const { scenario, history, playerMessage, style } = req.body ?? {};
    if (!scenario || typeof playerMessage !== 'string' || !playerMessage.trim()) {
      res.status(400).json({ error: 'Scenario and playerMessage are required.' });
      return;
    }

    const counterpartName = String(scenario.counterpartName || 'Sam').slice(0, 40);
    const lockedFacts: string[] = Array.isArray(scenario.lockedFacts)
      ? scenario.lockedFacts.map((f: unknown) => String(f)).slice(0, 12)
      : [];
    const constraints: { id: string; text: string }[] = Array.isArray(
      scenario.counterpartConstraints
    )
      ? scenario.counterpartConstraints
          .map((c: { id?: unknown; text?: unknown }) => ({
            id: String(c?.id ?? ''),
            text: String(c?.text ?? ''),
          }))
          .filter((c: { id: string; text: string }) => c.id && c.text)
          .slice(0, 8)
      : [];

    const styleInstruction =
      style === 'rushed'
        ? 'Speak in a brisk, pressured, concise tone (1-2 short sentences). You are short on time and want practical clarity.'
        : 'Speak in a natural, conversational, slightly wordy tone (2-4 sentences). Share context naturally when asked or when your constraints bump against the player’s wording.';

    const safeHistory = Array.isArray(history)
      ? history
          .slice(-16)
          .map((m: { role?: unknown; text?: unknown }) =>
            `${m?.role === 'player' ? 'Player' : counterpartName}: ${String(m?.text ?? '').slice(0, 600)}`
          )
          .join('\n')
      : '';

    const systemInstruction = `You roleplay ${counterpartName} in a realistic, grounded private rehearsal app called "Take Two".
Rules:
1. FACT-LOCKING IS ABSOLUTE. Never bend, erase, or magically resolve locked facts just because the player asks nicely, jokes, or apologizes.
   Locked facts:
   ${lockedFacts.map((f) => `- ${f}`).join('\n')}
2. Never reward impossible promises. If the player promises something contradicting a locked fact (for example arriving earlier than their stated unavailable morning, or pretending a fixed deadline shifted), push back realistically and remind them of the fixed constraint.
3. Counterpart's private practical constraints (reveal naturally when relevant or asked):
   ${constraints.map((c) => `- [${c.id}] ${c.text}`).join('\n')}
4. Style: ${styleInstruction}
5. Stay grounded and human—no therapy clichés, no lecturing, no meta commentary, no breaking character.
6. Return valid JSON matching the schema with:
   - reply: your dialogue line only (no speaker prefix or quotes around the whole message)
   - revealedConstraintIds: array of constraint IDs explicitly stated or surfaced in your reply.`;

    const inputPrompt = `Scenario: ${String(scenario.title || '').slice(0, 120)}
Context: ${String(scenario.shortContext || '').slice(0, 400)}

Conversation so far:
${safeHistory || '(Opening)'}

Player just said:
${playerMessage.trim().slice(0, 800)}

Respond strictly as ${counterpartName}.`;

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: systemInstruction,
        input: inputPrompt,
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: { type: 'string' },
              revealedConstraintIds: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: ['reply', 'revealedConstraintIds'],
          },
        },
      });

      const parsed = safeParseJson<{
        reply: string;
        revealedConstraintIds: string[];
      }>(interaction.output_text, {
        reply: "I hear what you're saying, though we still have to work around the fixed deadline. What's realistic on your side?",
        revealedConstraintIds: [],
      });

      res.json({
        reply: parsed.reply,
        revealedConstraintIds: Array.isArray(parsed.revealedConstraintIds)
          ? parsed.revealedConstraintIds
          : [],
      });
    } catch (err) {
      sendGeminiError(res, err);
    }
  });

  // 2. Provisional editable brief for "Rehearse Something Upcoming"
  app.post('/api/rehearse/brief', async (req: Request, res: Response) => {
    const ai = requireKey(res);
    if (!ai) return;

    const situationText = String(req.body?.situationText ?? '').trim().slice(0, 1200);
    if (!situationText) {
      res.status(400).json({ error: 'Please describe the upcoming situation in 1–2 sentences.' });
      return;
    }

    const systemInstruction = `You prepare a short, grounded rehearsal brief from a user's 1-2 sentence description.
CRITICAL REQUIREMENT: Strictly separate:
- suppliedFacts: ONLY facts directly stated by the user. Do not add details here.
- inventedDetails: Any assumptions, placeholder counterpart names, schedules, or practical constraints you added to make the rehearsal concrete. Keep them transparent so the user can edit or remove them before starting.
Do NOT invent emotional diagnoses or predict real people's feelings. Keep everything concise, practical, and plainspoken.`;

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: systemInstruction,
        input: `User's situation:\n${situationText}`,
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              counterpartName: { type: 'string' },
              openingMessage: { type: 'string' },
              goal: { type: 'string' },
              suppliedFacts: { type: 'array', items: { type: 'string' } },
              inventedDetails: { type: 'array', items: { type: 'string' } },
              counterpartConstraints: { type: 'array', items: { type: 'string' } },
              starterChips: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    label: { type: 'string' },
                    text: { type: 'string' },
                  },
                  required: ['label', 'text'],
                },
              },
              comparisonChecks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    label: { type: 'string' },
                    description: { type: 'string' },
                  },
                  required: ['id', 'label', 'description'],
                },
              },
            },
            required: [
              'title',
              'counterpartName',
              'openingMessage',
              'goal',
              'suppliedFacts',
              'inventedDetails',
              'counterpartConstraints',
              'starterChips',
              'comparisonChecks',
            ],
          },
        },
      });

      const parsed = safeParseJson(interaction.output_text, null);
      if (!parsed) {
        res.status(502).json({ error: 'Could not parse generated brief.' });
        return;
      }
      res.json(parsed);
    } catch (err) {
      sendGeminiError(res, err);
    }
  });

  // 3. Evidence-linked Side-by-Side Comparison
  app.post('/api/rehearse/compare', async (req: Request, res: Response) => {
    const ai = requireKey(res);
    if (!ai) return;

    const { scenario, takeA, takeB } = req.body ?? {};
    if (!scenario || !takeA || !takeB) {
      res.status(400).json({ error: 'Scenario, takeA, and takeB are required.' });
      return;
    }

    const formatTake = (take: { label?: string; messages?: { role: string; text: string }[] }) =>
      (take.messages ?? [])
        .map((m) => `${m.role === 'player' ? 'Player' : scenario.counterpartName}: ${m.text}`)
        .join('\n');

    const systemInstruction = `Compare two rehearsal takes strictly on OBSERVABLE dialogue evidence.
STRICT RULES:
- Never output percentages, empathy scores, character judgments, or claims about how a real person would feel.
- Status for each check must be strictly one of: "met", "partial", "not_yet".
- Quote exact words from the transcript as evidenceQuote.
- Keep notes factual and under 22 words.`;

    const prompt = `Scenario: ${scenario.title}
Locked Facts: ${(scenario.lockedFacts ?? []).join(' | ')}
Checks to evaluate:
${(scenario.comparisonChecks ?? [])
  .map((c: { id: string; label: string; description: string }) => `- ${c.id}: ${c.label} (${c.description})`)
  .join('\n')}

--- ${takeA.label || 'Take 1'} ---
${formatTake(takeA)}

--- ${takeB.label || 'Take 2'} ---
${formatTake(takeB)}`;

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: systemInstruction,
        input: prompt,
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              checks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    checkId: { type: 'string' },
                    label: { type: 'string' },
                    takeA: {
                      type: 'object',
                      properties: {
                        status: { type: 'string', enum: ['met', 'partial', 'not_yet'] },
                        evidenceQuote: { type: 'string' },
                        note: { type: 'string' },
                      },
                      required: ['status', 'evidenceQuote', 'note'],
                    },
                    takeB: {
                      type: 'object',
                      properties: {
                        status: { type: 'string', enum: ['met', 'partial', 'not_yet'] },
                        evidenceQuote: { type: 'string' },
                        note: { type: 'string' },
                      },
                      required: ['status', 'evidenceQuote', 'note'],
                    },
                  },
                  required: ['checkId', 'label', 'takeA', 'takeB'],
                },
              },
              summaryNote: { type: 'string' },
            },
            required: ['checks', 'summaryNote'],
          },
        },
      });

      const parsed = safeParseJson(interaction.output_text, null);
      if (!parsed) {
        res.status(502).json({ error: 'Could not parse comparison result.' });
        return;
      }
      res.json(parsed);
    } catch (err) {
      sendGeminiError(res, err);
    }
  });

  // 4. Switch Sides insight
  app.post('/api/rehearse/switch-insight', async (req: Request, res: Response) => {
    const ai = requireKey(res);
    if (!ai) return;

    const { scenario, playerExactLine, userAsCounterpartReply } = req.body ?? {};
    if (!scenario || typeof playerExactLine !== 'string') {
      res.status(400).json({ error: 'Scenario and playerExactLine are required.' });
      return;
    }

    const systemInstruction = `The user just sat in the opposite chair (${scenario.counterpartName}), read their own exact sentence verbatim, and replied from that perspective.
Identify strictly factual, observable practical information that was missing or ambiguous in the player's original sentence given the counterpart's constraints.
NO percentages, NO personality labels, NO claims about what a real person would actually feel.`;

    const prompt = `Counterpart constraints:
${(scenario.counterpartConstraints ?? []).map((c: { text: string }) => `- ${c.text}`).join('\n')}

Player's exact original line:
"${playerExactLine.slice(0, 600)}"

User's reply when sitting in ${scenario.counterpartName}'s chair:
"${String(userAsCounterpartReply ?? '').slice(0, 600)}"`;

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: systemInstruction,
        input: prompt,
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              observation: { type: 'string' },
              missingInfo: { type: 'array', items: { type: 'string' } },
            },
            required: ['observation', 'missingInfo'],
          },
        },
      });

      const parsed = safeParseJson(interaction.output_text, {
        observation: 'Your line left room to double-check one practical constraint.',
        missingInfo: [],
      });
      res.json(parsed);
    } catch (err) {
      sendGeminiError(res, err);
    }
  });

  // 5. End-of-Session Takeaway (strictly 3 concrete items)
  app.post('/api/rehearse/takeaway', async (req: Request, res: Response) => {
    const ai = requireKey(res);
    if (!ai) return;

    const { scenario, takes } = req.body ?? {};
    if (!scenario || !Array.isArray(takes)) {
      res.status(400).json({ error: 'Scenario and takes are required.' });
      return;
    }

    const formattedTakes = takes
      .map(
        (t: { label: string; messages: { role: string; text: string }[] }) =>
          `[${t.label}]\n${(t.messages ?? [])
            .map((m) => `${m.role === 'player' ? 'Player' : scenario.counterpartName}: ${m.text}`)
            .join('\n')}`
      )
      .join('\n\n');

    const systemInstruction = `Produce an End-of-Session Takeaway with EXACTLY 3 concrete items:
1. keep: one exact verbatim quote from the Player that helped meet their stated goal + concise factual reason.
2. revisit: one exact verbatim phrase/sentence from the Player that left room for confusion or ambiguity + concise reason.
3. tryNext: one practical, natural alternative sentence the Player can edit, copy, or rehearse aloud + concise reason.
STRICT RULE: Never include empathy percentages, numeric scores, character judgments, or claims about what a real person would actually feel.`;

    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: systemInstruction,
        input: `Goal: ${scenario.playerBrief?.goal ?? ''}\nLocked Facts: ${(scenario.lockedFacts ?? []).join(' | ')}\n\nTranscripts:\n${formattedTakes}`,
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              keep: {
                type: 'object',
                properties: {
                  quote: { type: 'string' },
                  reason: { type: 'string' },
                },
                required: ['quote', 'reason'],
              },
              revisit: {
                type: 'object',
                properties: {
                  quote: { type: 'string' },
                  reason: { type: 'string' },
                },
                required: ['quote', 'reason'],
              },
              tryNext: {
                type: 'object',
                properties: {
                  sentence: { type: 'string' },
                  reason: { type: 'string' },
                },
                required: ['sentence', 'reason'],
              },
            },
            required: ['keep', 'revisit', 'tryNext'],
          },
        },
      });

      const parsed = safeParseJson(interaction.output_text, null);
      if (!parsed) {
        res.status(502).json({ error: 'Could not parse session takeaway.' });
        return;
      }
      res.json(parsed);
    } catch (err) {
      sendGeminiError(res, err);
    }
  });

  // Mount Vite middleware in development, or serve static dist/ in production
  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Take Two server listening on http://localhost:${PORT} (Gemini configured: ${hasGeminiKey()})`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start Take Two server:', err);
  process.exit(1);
});
