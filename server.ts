import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Shared server-side Gemini client
const getAiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

// API: Analyze Furniture / Room Photo using gemini-4-argon (with fallback to gemini-3.8-flash)
app.post('/api/gemini/analyze-furniture', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg' } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: 'Missing imageBase64 in request body' });
    }

    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in the environment. Please attach an API key in Settings > Secrets.',
      });
    }

    const systemInstruction = `You are a master modular furniture designer and cabinet engineer.
Analyze the user's uploaded room/furniture image.
Determine:
1. Identified furniture type (must be one of: "wardrobe", "kitchen", "tv_unit", "cabinet", "bed", "bookshelf", "table").
2. Suggested name for the project.
3. Realistic estimated overall dimensions in inches: widthInches (e.g. 72), heightInches (e.g. 84), depthInches (e.g. 24).
4. Recommended 18mm or 12mm carcass board thickness and 12mm/6mm backing board allocation notes.
5. Carpentry design notes & hardware recommendations (e.g. soft-close hinges, tandem boxes, hydraulic bed lift kit, edge-banding).
6. Note: Never treat estimated dimensions as exact measurements - always flag that physical tape measurements are required on site before cutting.

Return ONLY valid JSON matching this schema:
{
  "furnitureType": "wardrobe" | "kitchen" | "tv_unit" | "cabinet" | "bed" | "bookshelf" | "table",
  "suggestedName": string,
  "estimatedDimensions": {
    "widthInches": number,
    "heightInches": number,
    "depthInches": number
  },
  "carcassBoardThickness": 18 | 12,
  "backBoardThickness": 12,
  "carpentryNotes": string
}`;

    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-4-argon',
        contents: {
          parts: [
            {
              inlineData: {
                data: imageBase64,
                mimeType,
              },
            },
            {
              text: 'Analyze this furniture piece or room photo. Identify if it is a wardrobe, modular kitchen, tv unit, cabinet, bed, table, or bookshelf. Suggest approximate dimensions in inches.',
            },
          ],
        },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
        },
      });
    } catch (argonErr: any) {
      console.warn('gemini-4-argon call failed, falling back to gemini-3.8-flash:', argonErr?.message);
      response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: {
          parts: [
            {
              inlineData: {
                data: imageBase64,
                mimeType,
              },
            },
            {
              text: 'Analyze this furniture piece or room photo. Identify if it is a wardrobe, modular kitchen, tv unit, cabinet, bed, table, or bookshelf. Suggest approximate dimensions in inches.',
            },
          ],
        },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
        },
      });
    }

    const text = response.text || '{}';
    const parsed = JSON.parse(text);
    return res.json(parsed);
  } catch (error: any) {
    console.error('Error in analyze-furniture:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to analyze furniture image with Gemini',
    });
  }
});

// API: Generate 3D Concept Render using gemini-nano-banana-2.1 (with fallback to gemini-3.1-flash-lite-image)
app.post('/api/gemini/generate-design-image', async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: 'Missing prompt in request body' });
    }

    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in the environment. Please attach an API key in Settings > Secrets.',
      });
    }

    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-nano-banana-2.1',
        contents: {
          parts: [
            {
              text: `High-end architectural interior photography of custom modular furniture: ${prompt}. Photorealistic 8K render, studio lighting, showing accurate joinery and fine laminate texture.`,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: '4:3',
            imageSize: '1K',
          },
        },
      });
    } catch (bananaErr: any) {
      console.warn('gemini-nano-banana-2.1 call failed, falling back to gemini-3.1-flash-lite-image:', bananaErr?.message);
      response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: {
          parts: [
            {
              text: `High-end architectural interior photography of custom modular furniture: ${prompt}. Photorealistic render, studio lighting.`,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: '4:3',
          },
        },
      });
    }

    let imageUrl: string | null = null;
    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.inlineData?.data) {
        const mime = part.inlineData.mimeType ?? 'image/png';
        imageUrl = `data:${mime};base64,${part.inlineData.data}`;
        break;
      }
    }

    if (!imageUrl) {
      return res.status(500).json({ error: 'Model did not return image data' });
    }

    return res.json({ imageUrl });
  } catch (error: any) {
    console.error('Error in generate-design-image:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to generate furniture concept render with Gemini',
    });
  }
});

// Health probe for accurate Online/Offline UI detection
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

// Optional Cloud Synchronization (Additive & Non-Destructive — NEVER deletes local or remote records)
const SYNC_DATA_DIR = path.resolve('.data');
const SYNC_STORE_PATH = path.join(SYNC_DATA_DIR, 'cloud_sync_store.json');

interface CloudBucket {
  projects: any[];
  customers: any[];
  estimates: any[];
  updatedAt: string;
}

function readSyncStore(): Record<string, CloudBucket> {
  try {
    if (!fs.existsSync(SYNC_STORE_PATH)) return {};
    const raw = fs.readFileSync(SYNC_STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeSyncStore(store: Record<string, CloudBucket>): void {
  try {
    if (!fs.existsSync(SYNC_DATA_DIR)) {
      fs.mkdirSync(SYNC_DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(SYNC_STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist cloud sync bucket:', err);
  }
}

function parseTs(v?: string): number {
  if (!v) return 0;
  const ms = Date.parse(v);
  return Number.isFinite(ms) ? ms : 0;
}

function mergeArrayNonDestructive(existingList: any[], incomingList: any[]): any[] {
  const byId = new Map<string, any>();
  for (const item of existingList) {
    if (item && typeof item.id === 'string') byId.set(item.id, item);
  }
  for (const inc of incomingList) {
    if (!inc || typeof inc.id !== 'string') continue;
    const prev = byId.get(inc.id);
    if (!prev) {
      byId.set(inc.id, inc);
    } else {
      const prevTs = parseTs(prev.updatedAt || prev.createdAt || prev.date);
      const incTs = parseTs(inc.updatedAt || inc.createdAt || inc.date);
      if (Array.isArray(prev.designs) || Array.isArray(inc.designs)) {
        const mergedDesigns = mergeArrayNonDestructive(
          Array.isArray(prev.designs) ? prev.designs : [],
          Array.isArray(inc.designs) ? inc.designs : []
        );
        const base = incTs > prevTs ? inc : prev;
        byId.set(inc.id, { ...base, designs: mergedDesigns });
      } else if (incTs > prevTs) {
        byId.set(inc.id, inc);
      }
    }
  }
  return Array.from(byId.values());
}

app.post('/api/sync/exchange', (req, res) => {
  try {
    const rawKey = typeof req.body?.syncKey === 'string' ? req.body.syncKey.trim() : 'my-studio-workspace';
    const syncKey = rawKey.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'my-studio-workspace';

    const incomingProjects = Array.isArray(req.body?.projects) ? req.body.projects : [];
    const incomingCustomers = Array.isArray(req.body?.customers) ? req.body.customers : [];
    const incomingEstimates = Array.isArray(req.body?.estimates) ? req.body.estimates : [];

    const store = readSyncStore();
    const bucket: CloudBucket = store[syncKey] || {
      projects: [],
      customers: [],
      estimates: [],
      updatedAt: new Date().toISOString(),
    };

    const mergedBucket: CloudBucket = {
      projects: mergeArrayNonDestructive(bucket.projects, incomingProjects),
      customers: mergeArrayNonDestructive(bucket.customers, incomingCustomers),
      estimates: mergeArrayNonDestructive(bucket.estimates, incomingEstimates),
      updatedAt: new Date().toISOString(),
    };

    store[syncKey] = mergedBucket;
    writeSyncStore(store);

    return res.json({
      ok: true,
      syncKey,
      syncedAt: mergedBucket.updatedAt,
      projects: mergedBucket.projects,
      customers: mergedBucket.customers,
      estimates: mergedBucket.estimates,
    });
  } catch (err: any) {
    console.error('Error in /api/sync/exchange:', err);
    return res.status(500).json({ error: err?.message || 'Cloud sync failed' });
  }
});

// Vite Middleware for dev / static for prod
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.resolve('dist')));
  app.get('*', (_req, res) => {
    res.sendFile(path.resolve('dist/index.html'));
  });
} else {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Modern Furniture Designer server listening on http://0.0.0.0:${PORT}`);
});
