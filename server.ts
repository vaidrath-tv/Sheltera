import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add a valid Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 503, message: raw };
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Gemini API key was rejected. Please verify your API key in Settings > Secrets.',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Gemini API quota reached. Please retry shortly or configure a billing-enabled key in Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: `AnimalCare AI request failed: ${raw}`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'pawtrack-animalcare' });
  });

  // 1. Conversational Shelter Operations Assistant
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { messages, shelterContext, userRole } = req.body as {
        messages: Array<{ role: 'user' | 'assistant'; content: string }>;
        shelterContext: Record<string, unknown>;
        userRole?: string;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Messages array is required.' });
        return;
      }

      const ai = getGeminiClient();
      const todayIso = new Date().toISOString().slice(0, 10);
      const systemInstruction = `You are AnimalCare AI, the intelligent operations assistant inside PawTrack (AnimalCare Smart Animal Shelter Management System).
Current user role: ${userRole || 'Shelter Administrator'}.
Reference date: ${todayIso}.

You have direct access to the live shelter database JSON provided below. Always ground your answers strictly in this real data when answering questions about animals, vaccinations, inventory, adoptions, rescues, volunteers, tasks, or donations.
- Cite specific Animal IDs (e.g., PT-001), names, kennel numbers, dates, and stock counts when relevant.
- Format responses cleanly with concise headings or bullet points (plain readable markdown).
- For general veterinary or animal care guidance, give practical, responsible shelter best practices and remind staff to confirm clinical diagnoses with the attending veterinarian.
- Keep answers clear, warm, accurate, and actionable (under 350 words unless asked for a full report).

LIVE SHELTER DATA:
${JSON.stringify(shelterContext)}`;

      const conversationText = messages
        .slice(-10)
        .map((m) => `${m.role === 'user' ? 'User' : 'AnimalCare AI'}: ${m.content}`)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: conversationText,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ reply: response.text || 'I could not generate a response for that query.' });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 2. Auto-generate Adoption Bio
  app.post('/api/ai/generate-bio', async (req, res) => {
    try {
      const { animal } = req.body as { animal: Record<string, unknown> };
      if (!animal) {
        res.status(400).json({ error: 'Animal profile is required.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = `Write a warm, engaging, honest 2-paragraph adoption profile bio (around 90-120 words total) for this shelter animal to help them find a loving forever home. Include personality highlights, ideal home environment, and care notes if any. Do not use cliches or excessive exclamation marks.

Animal details:
${JSON.stringify(animal, null, 2)}`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are an experienced animal sanctuary adoption coordinator who writes heartfelt, clear, honest adoption biographies.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ bio: (response.text || '').trim() });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. Veterinary Medical Summary & Symptom Health-Risk Note
  app.post('/api/ai/medical-risk', async (req, res) => {
    try {
      const { mode, animal, records, symptoms } = req.body as {
        mode: 'risk-note' | 'summarize-history';
        animal: Record<string, unknown>;
        records?: unknown[];
        symptoms?: string;
      };

      const ai = getGeminiClient();
      const prompt =
        mode === 'summarize-history'
          ? `Summarize the complete medical history of ${animal?.name} (${animal?.id}, ${animal?.species}, ${animal?.breed}, ${animal?.age}). Highlight vaccination compliance, sterilization status, recurring conditions, active treatments, and recommended next veterinary follow-ups.\n\nAnimal:\n${JSON.stringify(animal)}\n\nMedical Records:\n${JSON.stringify(records || [])}`
          : `A shelter veterinarian entered the following intake/clinical symptoms for ${animal?.name} (${animal?.species}, ${animal?.breed}, age: ${animal?.age}):\n"${symptoms}"\n\nExisting medical records:\n${JSON.stringify(records || [])}\n\nProvide a concise clinical triage & health-risk note covering:\n1. Triage Priority (Low / Moderate / High / Urgent)\n2. Potential Differential Considerations\n3. Immediate Isolation or Stabilization Precautions\n4. Recommended Diagnostic Checks\nAdd a brief note that this supports, and does not replace, licensed veterinary diagnosis.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a veterinary clinical documentation assistant for an animal shelter. Be structured, concise, and medically careful.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ analysis: (response.text || '').trim() });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 4. Rescue Report Categorization & Triage
  app.post('/api/ai/rescue-triage', async (req, res) => {
    try {
      const { rescue } = req.body as { rescue: Record<string, unknown> };
      const ai = getGeminiClient();
      const prompt = `Categorize this animal rescue report and provide a concise field dispatch brief:
- Urgency Category (Emergency / High / Standard)
- Recommended Rescue Equipment & Team Composition
- Immediate On-Site Handling Precautions
- Shelter Intake Preparation (quarantine vs general kennel)

Rescue Report:
${JSON.stringify(rescue, null, 2)}`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are an animal rescue dispatch coordinator. Give concise, practical, safety-first field triage guidance.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ triage: (response.text || '').trim() });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 5. Adoption Recommendation Matcher
  app.post('/api/ai/adoption-match', async (req, res) => {
    try {
      const { preferences, adoptableAnimals } = req.body as {
        preferences: string;
        adoptableAnimals: unknown[];
      };
      const ai = getGeminiClient();
      const prompt = `An adopter shared their household profile and preferences:
"${preferences}"

From the following currently adoptable animals at our shelter, recommend the top 2-3 best matches. For each match, cite their Name and Animal ID, explain why they fit this household well, and note any helpful care considerations.

Adoptable Animals:
${JSON.stringify(adoptableAnimals, null, 2)}`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a thoughtful shelter adoption matchmaker. Match animals honestly based on energy level, housing, temperament, and care needs.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ recommendations: (response.text || '').trim() });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd || !fs.existsSync(distPath)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PawTrack AnimalCare server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
