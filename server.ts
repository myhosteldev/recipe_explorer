import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '512kb' }));

const PORT = Number(process.env.PORT) || 3000;

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// ==================== Natural Voice TTS Route (Zero Tokens) ====================
const ALLOWED_TTS_LANGS = new Set(['en-IN', 'en-GB', 'en-US', 'en-AU', 'en-IE', 'en-ZA', 'te']);
const ttsCache = new Map<string, Buffer>();
const MAX_TTS_CACHE = 120;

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

app.post('/api/tts', async (req, res) => {
  try {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const lang =
      typeof req.body?.lang === 'string' && ALLOWED_TTS_LANGS.has(req.body.lang)
        ? req.body.lang
        : 'en-IN';

    if (!rawText) {
      res.status(400).json({ error: 'Text is required' });
      return;
    }

    const text = rawText.slice(0, 1400);
    const cacheKey = `${lang}::${text}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(cached);
      return;
    }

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
    if (ttsCache.size >= MAX_TTS_CACHE) {
      const firstKey = ttsCache.keys().next().value;
      if (firstKey) ttsCache.delete(firstKey);
    }
    ttsCache.set(cacheKey, merged);

    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(merged);
  } catch (err) {
    console.error('TTS error:', err);
    res.status(502).json({ error: 'Studio voice unavailable' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Recipe Explorer server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
