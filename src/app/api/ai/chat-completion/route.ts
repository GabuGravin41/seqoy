import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerSession } from '@/lib/auth/session';
import { redactPiiForExternalLlm } from '@/lib/security/privacy';

const chatMessageSchema = z.object({
  role: z.enum(['system', 'user', 'assistant']),
  content: z.string().min(1).max(4000),
});

const chatCompletionSchema = z.object({
  provider: z.string().max(40).default('ANTHROPIC'),
  model: z.string().max(100).default('claude-sonnet-4-6'),
  messages: z.array(chatMessageSchema).min(1).max(30),
  stream: z.boolean().default(false),
});

const API_KEYS: Record<string, string | undefined> = {
  OPEN_AI: process.env.OPENAI_API_KEY,
  OPENAI: process.env.OPENAI_API_KEY,
  ANTHROPIC: process.env.ANTHROPIC_API_KEY,
  GEMINI: process.env.GEMINI_API_KEY,
  PERPLEXITY: process.env.PERPLEXITY_API_KEY,
};

// Zero-cost clinical assistant fallback (no API key needed).
// Deterministic WHO danger-sign detector: only reports signs the mother ACTUALLY mentioned
// (English + Swahili), never invents symptoms and never defaults to "low risk" on a red flag.
interface DangerSign {
  label: string;
  weight: number; // 1-10
  pattern: RegExp;
}

const DANGER_SIGNS: DangerSign[] = [
  { label: 'Convulsions / seizures', weight: 10, pattern: /convuls|seizure|\bfits?\b|degedege|kifafa/ },
  { label: 'Loss of consciousness', weight: 9, pattern: /faint|unconscious|passed out|collaps|kuzimia|nimezimia|kupoteza fahamu/ },
  { label: 'Heavy vaginal bleeding', weight: 9, pattern: /bleed|blood from|kutokwa na damu|kutokwa damu|damu nyingi|napata damu|\bdamu\b/ },
  { label: 'Difficulty breathing', weight: 8, pattern: /(difficult|hard|short|trouble)\w*\s+(to\s+)?breath|breathless|kupumua|shida ya kupumua/ },
  { label: 'Reduced or absent fetal movement', weight: 8, pattern: /(baby|fetus)\s+(is\s+)?(not|isn'?t|hardly|barely)\s+(moving|kicking)|less movement|reduced movement|no movement|hachezi|hasogei|haichezi|harakati.*(kupungua|hakuna)/ },
  { label: 'Severe headache', weight: 7, pattern: /(severe|terrible|worst|strong|persistent|bad)\s+headache|headache.*(severe|terrible|won'?t go|not going)|maumivu makali ya kichwa|kichwa.*(kinauma sana|makali)/ },
  { label: 'Blurred vision / seeing spots', weight: 7, pattern: /blur|see(ing)?\s+(spots|stars|flash)|vision|kutoona vizuri|macho.*(yanafifia|giza|hayaoni)|naona\s+giza/ },
  { label: 'Severe upper abdominal pain', weight: 7, pattern: /(upper|epigastric|under (my )?ribs).*pain|pain.*(upper|under (my )?ribs)|severe\s+(abdominal|stomach)\s+pain|maumivu makali ya tumbo|chini ya mbavu/ },
  { label: 'Water breaking / fluid leakage', weight: 7, pattern: /water (has )?broke|waters? broke|leaking (fluid|water)|fluid leak|chupa.*(imepasuka|kupasuka)|maji.*(yanatoka|yamepasuka)/ },
  { label: 'Fever', weight: 5, pattern: /fever|high temperature|chills|homa|joto kali/ },
  { label: 'Swelling of face or hands', weight: 5, pattern: /swollen (face|hands?)|(face|hands?)\s+(is|are)?\s*swell|swelling.*(face|hands?)|uvimbe.*(uso|mikono)|uso.*(umevimba|uvimbe)/ },
  { label: 'Headache', weight: 4, pattern: /headache|kichwa.*(kuuma|kinauma|maumivu)|maumivu ya kichwa/ },
  { label: 'Swollen feet', weight: 3, pattern: /swollen feet|swelling.*feet|feet.*swell|miguu.*(imevimba|uvimbe)|uvimbe.*miguu/ },
];

const NEGATION = /\b(no|not|never|without|don'?t|dont|didn'?t|haven'?t|sina|sijapata|sijaona|hapana|hakuna|haina)\b[^.!?]{0,25}$/;

function detectDangerSigns(userText: string): DangerSign[] {
  const found: DangerSign[] = [];
  for (const sign of DANGER_SIGNS) {
    const re = new RegExp(sign.pattern.source, 'g');
    let m: RegExpExecArray | null;
    while ((m = re.exec(userText)) !== null) {
      const before = userText.slice(Math.max(0, m.index - 30), m.index);
      if (!NEGATION.test(before)) {
        found.push(sign);
        break;
      }
    }
  }
  // A more specific sign supersedes its generic form
  const labels = new Set(found.map((f) => f.label));
  return found.filter(
    (f) =>
      !(f.label === 'Headache' && labels.has('Severe headache')) &&
      !(f.label === 'Swollen feet' && labels.has('Swelling of face or hands'))
  );
}

const SCREENING_QUESTIONS = [
  'Have you had any headaches lately, and how strong are they? (Una maumivu ya kichwa?)',
  'Have you noticed blurred vision, seeing spots, or swelling of your face, hands or feet? (Macho kufifia au uvimbe?)',
  'Do you have any bleeding, leaking fluid, fever, or strong pain under your ribs or in your tummy?',
  'Is your baby moving and kicking as much as usual today? (Mtoto anacheza kama kawaida?)',
];

function buildClinicalReply(messages: { role: string; content: string }[]): string {
  const userMsgs = messages.filter((m) => m.role === 'user').map((m) => m.content.toLowerCase());
  const userText = userMsgs.join(' . ');
  const turns = userMsgs.length;
  const signs = detectDangerSigns(userText);

  const maxWeight = signs.reduce((mx, s) => Math.max(mx, s.weight), 0);
  const score = signs.length
    ? Math.min(10, Math.round((maxWeight + Math.min(2, (signs.length - 1) * 0.5)) * 10) / 10)
    : 1.5;
  const level = score >= 8 ? 'CRITICAL' : score >= 6 ? 'HIGH' : score >= 4 ? 'MODERATE' : 'LOW';
  const flags = signs.map((s) => s.label);

  const recommendation =
    level === 'CRITICAL'
      ? 'Emergency danger sign reported. Refer immediately to the nearest facility with theatre, blood bank and ICU/HDU; confirm live bed and blood readiness before dispatch. Do not delay for further assessment.'
      : level === 'HIGH'
        ? 'Serious danger sign reported. Same-day assessment at a facility that can check blood pressure and urine protein; escalate to referral if BP is raised.'
        : level === 'MODERATE'
          ? 'Warning sign reported. Arrange a clinic review within 24 hours and re-check in 48 hours.'
          : 'No danger signs reported so far. Continue routine ANC, iron/folate, hydration, and the 14-day check-in.';

  const json = `RISK_ASSESSMENT_JSON:${JSON.stringify({ score, level, flags, recommendation })}`;
  const disclaimer =
    '\n\n(Automated WHO danger-sign check - it only reflects what you told me and does not replace a clinician. If you feel unwell, go to the nearest facility.)';

  // Emergency: respond immediately, do not keep screening
  if (level === 'CRITICAL') {
    return (
      `Pole sana Mama. What you described (${flags.join(', ')}) is an emergency danger sign. ` +
      `Please go to the nearest hospital now or call for transport immediately - do not wait. ` +
      `We are alerting your clinic so the hospital can prepare for your arrival.` +
      disclaimer +
      `\n\n${json}`
    );
  }

  if (turns <= 1 && signs.length === 0) {
    return `Habari Mama! Jina langu ni Daktari AI kutoka SEQOY. I'm here to check how you and your baby are doing today. ${SCREENING_QUESTIONS[0]}`;
  }

  const done = turns >= SCREENING_QUESTIONS.length + 1;
  if (!done) {
    const ack = signs.length ? `Thank you for telling me about ${flags.join(', ').toLowerCase()}. ` : 'Asante Mama. ';
    return `${ack}${SCREENING_QUESTIONS[Math.min(turns, SCREENING_QUESTIONS.length - 1)]}${signs.length ? `\n\n${json}` : ''}`;
  }

  const summary = signs.length
    ? `Based on what you shared (${flags.join(', ')}), ${recommendation}`
    : `Thank you Mama - you did not report any danger signs today. ${recommendation}`;
  return `${summary}${disclaimer}\n\n${json}`;
}

async function* generateClinicalStream(messages: { role: string; content: string }[]): AsyncGenerator<string> {
  const reply = buildClinicalReply(messages);
  for (const word of reply.split(' ')) {
    yield `${word} `;
    await new Promise((r) => setTimeout(r, 25));
  }
}

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (!session?.userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const parsed = chatCompletionSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid chat completion payload', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { provider, model, messages, stream } = parsed.data;

    const apiKey = API_KEYS[provider.toUpperCase()] || API_KEYS.ANTHROPIC || API_KEYS.GEMINI || API_KEYS.OPENAI;

    // 1. If Anthropic API Key is available, call Anthropic API directly (with ODPC PII redaction)
    if (apiKey && apiKey.startsWith('sk-ant-') && (provider.toUpperCase() === 'ANTHROPIC' || model.includes('claude'))) {
      try {
        const systemMsg = redactPiiForExternalLlm(
          messages.find((m: any) => m.role === 'system')?.content || ''
        );
        const conversationMsgs = messages
          .filter((m: any) => m.role !== 'system')
          .map((m: any) => ({
            role: m.role,
            content: typeof m.content === 'string' ? redactPiiForExternalLlm(m.content) : m.content,
          }));

        if (conversationMsgs.length === 0) {
          conversationMsgs.push({ role: 'user', content: 'Hello' });
        }

        const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json',
          },
          body: JSON.stringify({
            model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6',
            max_tokens: 1024,
            system: systemMsg,
            messages: conversationMsgs,
            stream: Boolean(stream),
          }),
        });

        if (!anthropicRes.ok) {
          console.warn('Anthropic API responded with error, falling back to clinical engine', await anthropicRes.text());
        } else if (stream) {
          // Pass through streaming response
          const reader = anthropicRes.body?.getReader();
          const encoder = new TextEncoder();
          const decoder = new TextDecoder();

          const readable = new ReadableStream({
            async start(controller) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'start' })}\n\n`));
              try {
                let buffer = '';
                while (reader) {
                  const { done, value } = await reader.read();
                  if (done) break;
                  buffer += decoder.decode(value, { stream: true });
                  const lines = buffer.split('\n');
                  buffer = lines.pop() || '';

                  for (const line of lines) {
                    if (line.startsWith('data: ')) {
                      try {
                        const json = JSON.parse(line.slice(6));
                        if (json.type === 'content_block_delta' && json.delta?.text) {
                          controller.enqueue(
                            encoder.encode(
                              `data: ${JSON.stringify({ type: 'chunk', chunk: { choices: [{ delta: { content: json.delta.text } }] } })}\n\n`
                            )
                          );
                        }
                      } catch {}
                    }
                  }
                }
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`));
                controller.close();
              } catch (e) {
                controller.close();
              }
            },
          });

          return new NextResponse(readable, {
            headers: {
              'Content-Type': 'text/event-stream',
              'Cache-Control': 'no-cache',
              Connection: 'keep-alive',
            },
          });
        }
      } catch (anthropicErr) {
        console.warn('Anthropic call error, using local fallback', anthropicErr);
      }
    }

    // 2. Simulated zero-cost streaming clinical engine
    if (stream) {
      const encoder = new TextEncoder();
      const generator = generateClinicalStream(messages);

      const readable = new ReadableStream({
        async start(controller) {
          try {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'start' })}\n\n`));
            for await (const chunkText of generator) {
              controller.enqueue(
                encoder.encode(
                  `data: ${JSON.stringify({
                    type: 'chunk',
                    chunk: { choices: [{ delta: { content: chunkText } }] },
                  })}\n\n`
                )
              );
            }
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`));
            controller.close();
          } catch (err: any) {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({ type: 'error', error: err.message || 'Stream error' })}\n\n`
              )
            );
            controller.close();
          }
        },
      });

      return new NextResponse(readable, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        },
      });
    }

    return NextResponse.json({
      choices: [
        {
          message: {
            role: 'assistant',
            content:
              'Habari Mama! Huyu ni Daktari AI kutoka SEQOY Maternal Care. Je, unajisikiaje leo?',
          },
        },
      ],
    });
  } catch (error: any) {
    console.error('API Route Error:', error);
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}
