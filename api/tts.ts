interface VercelRequestLike {
  method?: string;
  body?: unknown;
}

interface VercelResponseLike {
  status: (code: number) => VercelResponseLike;
  setHeader: (name: string, value: string) => void;
  json: (data: unknown) => void;
  send: (body: Buffer | string) => void;
}

const ALLOWED_TTS_LANGS = new Set(['en-IN', 'en-GB', 'en-US', 'en-AU', 'en-IE', 'en-ZA', 'te']);

function splitTextForTts(raw: string, maxLen = 175): string[] {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxLen) return [cleaned];

  const chunks: string[] = [];
  const sentences = cleaned.split(/(?<=[.!?])\s+/);

  for (const sentence of sentences) {
    if (sentence.length <= maxLen) {
      if (chunks.length > 0 && chunks[chunks.length - 1].length + 1 + sentence.length <= maxLen) {
        chunks[chunks.length - 1] += ' ' + sentence;
      } else {
        chunks.push(sentence);
      }
      continue;
    }

    const clauses = sentence.split(/(?<=[,;:])\s+/);
    for (const clause of clauses) {
      if (clause.length <= maxLen) {
        if (chunks.length > 0 && chunks[chunks.length - 1].length + 1 + clause.length <= maxLen) {
          chunks[chunks.length - 1] += ' ' + clause;
        } else {
          chunks.push(clause);
        }
      } else {
        const words = clause.split(' ');
        let current = '';
        for (const word of words) {
          if ((current + ' ' + word).trim().length <= maxLen) {
            current = (current + ' ' + word).trim();
          } else {
            if (current) chunks.push(current);
            current = word.slice(0, maxLen);
          }
        }
        if (current) chunks.push(current);
      }
    }
  }

  return chunks;
}

function parseBody(body: unknown): { text?: unknown; lang?: unknown } {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as { text?: unknown; lang?: unknown };
    } catch {
      return {};
    }
  }
  if (typeof body === 'object') {
    return body as { text?: unknown; lang?: unknown };
  }
  return {};
}

export default async function handler(
  req: VercelRequestLike,
  res: VercelResponseLike
): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const parsed = parseBody(req.body);
    const rawText = typeof parsed.text === 'string' ? parsed.text.trim() : '';
    const lang =
      typeof parsed.lang === 'string' && ALLOWED_TTS_LANGS.has(parsed.lang)
        ? parsed.lang
        : 'en-IN';

    if (!rawText) {
      res.status(400).json({ error: 'Text is required' });
      return;
    }

    const text = rawText.slice(0, 1400);
    const chunks = splitTextForTts(text, 175);
    const buffers: Buffer[] = [];

    for (const chunk of chunks) {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(lang)}&client=tw-ob&q=${encodeURIComponent(chunk)}`;
      const upstream = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          Referer: 'https://translate.google.com/',
        },
      });
      if (!upstream.ok) {
        throw new Error(`TTS upstream error ${upstream.status}`);
      }
      const arr = await upstream.arrayBuffer();
      buffers.push(Buffer.from(arr));
    }

    const merged = Buffer.concat(buffers);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.status(200).send(merged);
  } catch (err) {
    console.error('Vercel TTS error:', err);
    res.status(502).json({ error: 'Studio voice unavailable' });
  }
}
