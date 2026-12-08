import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '2mb' }));

// Load Firebase projectId for ID token verification
let firebaseProjectId = '';
try {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    firebaseProjectId = typeof raw.projectId === 'string' ? raw.projectId : '';
  }
} catch {
  firebaseProjectId = '';
}

// Cache Google public certs for Firebase Auth ID token verification
let cachedCerts: Record<string, string> = {};
let certsExpiresAt = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certsExpiresAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Failed to fetch Firebase auth certificates');
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  cachedCerts = (await resp.json()) as Record<string, string>;
  certsExpiresAt = now + maxAgeSec * 1000;
  return cachedCerts;
}

function base64UrlToBuffer(str: string): Buffer {
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  const b64 = (str + pad).replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(b64, 'base64');
}

async function verifyFirebaseToken(authHeader: string | undefined): Promise<{ uid: string; email?: string } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(base64UrlToBuffer(parts[0]).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(base64UrlToBuffer(parts[1]).toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
    };

    if (header.alg !== 'RS256' || !header.kid) return null;
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp <= nowSec) return null;
    if (!payload.sub) return null;
    if (firebaseProjectId) {
      if (payload.aud !== firebaseProjectId) return null;
      if (payload.iss !== `https://securetoken.google.com/${firebaseProjectId}`) return null;
    }

    const certs = await getFirebasePublicCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    const signature = base64UrlToBuffer(parts[2]);
    const isValid = verifier.verify(cert, signature);
    if (!isValid) return null;

    return { uid: payload.sub, email: payload.email };
  } catch {
    return null;
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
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

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'digital-manager-pro' });
});

app.post('/api/ai/assistant', async (req, res) => {
  try {
    const verifiedUser = await verifyFirebaseToken(req.headers.authorization);
    if (!verifiedUser) {
      return res.status(401).json({ error: 'Authentication required. Please sign in with Google.' });
    }

    const body = req.body as {
      message?: unknown;
      language?: unknown;
      history?: unknown;
      contextSnapshot?: unknown;
    };

    if (typeof body.message !== 'string' || body.message.trim().length === 0 || body.message.length > 4000) {
      return res.status(400).json({ error: 'Invalid message input.' });
    }

    const lang = body.language === 'hi' || body.language === 'gu' || body.language === 'en' ? body.language : 'en';
    const langName = lang === 'hi' ? 'Hindi (Devanagari or natural Hindi)' : lang === 'gu' ? 'Gujarati (Gujarati script or natural Gujarati)' : 'English';

    const historyItems = Array.isArray(body.history)
      ? body.history
          .slice(-10)
          .filter(
            (m): m is { role: string; text: string } =>
              Boolean(m && typeof m === 'object' && typeof (m as { text?: unknown }).text === 'string')
          )
      : [];

    const contextStr = JSON.stringify(body.contextSnapshot ?? {}).slice(0, 65000);

    const systemInstruction = `You are "MY AI DIGITAL MANAGER", the dedicated AI Digital Marketing Manager Assistant for an automobile (Mahindra) dealership using Digital Manager Pro.

LANGUAGE RULES:
- Preferred UI language: ${langName}.
- If the user writes in Gujarati (or Gujlish), respond warmly and clearly in Gujarati. If the user writes in Hindi (or Hinglish), respond clearly in Hindi. Otherwise respond in ${langName}.
- Use clear, executive business language appropriate for an automobile dealership marketing manager.

STRICT DATA INTEGRITY RULES:
- You are given the user's ACTUAL saved database snapshot in JSON.
- NEVER invent, fabricate, or hallucinate metrics, campaign spend, leads, or tasks that are not in the snapshot.
- If a date or module has 0 records, explicitly state that 0 records are saved and offer to help create them.
- Always calculate totals, CPL (amountSpent / leads), remaining budget (totalBudget - amountSpent), and overdue counts strictly from the provided snapshot.

ACTIONABLE ASSISTANCE:
- When the user asks to create an activity, content plan item, lead, or update/delete an existing record, or generate an EOD report or Excel export, populate "proposedActions" with exact structured action objects.
- For ANY update, delete, or bulk operation, ALWAYS set "requiresConfirmation": true and explain clearly what will change.
- For single create operations, also set "requiresConfirmation": true so the manager can review and save in 1 click.
- Available action types:
  * "create_activity": payload keys { activityDate, activityName, department, vehicleModel, category, description, assignedPerson, startTime, endTime, status, priority, remarks }
  * "update_activity": targetId required, payload keys { status, remarks, activityDate, priority }
  * "delete_activity": targetId required, payload {}
  * "create_content_item": payload keys { date, category, vehicleModel, topic, creativeType, caption, platform, status, publishingTime, remarks }
  * "create_lead": payload keys { enquiryDate, customerName, contactNumber, vehicleModel, leadSource, campaignName, location, executiveName, status, followUpDate, remarks }
  * "open_eod_report": payload keys { reportDate }
  * "export_excel": payload keys { module: "activities" | "social" | "ads" | "calendar" | "leads" | "eod" | "all", reportDate }
- Provide 3 short, helpful suggestedFollowUps in the response language.`;

    const ai = getGeminiClient();

    const conversationParts = historyItems.map((h) => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text}`).join('\n');
    const prompt = `CURRENT WORKSPACE DATA SNAPSHOT (JSON):\n${contextStr}\n\nRECENT CONVERSATION:\n${conversationParts}\n\nCURRENT USER REQUEST:\n${body.message.trim()}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: {
              type: Type.STRING,
              description: 'Detailed, accurate response in the user language based strictly on saved data.',
            },
            proposedActions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  actionType: {
                    type: Type.STRING,
                    description: 'One of create_activity, update_activity, delete_activity, create_content_item, create_lead, open_eod_report, export_excel',
                  },
                  requiresConfirmation: { type: Type.BOOLEAN },
                  confirmationLabel: { type: Type.STRING },
                  targetId: { type: Type.STRING },
                  payloadJson: {
                    type: Type.STRING,
                    description: 'Valid JSON string of fields for this action.',
                  },
                },
                required: ['actionType', 'requiresConfirmation', 'confirmationLabel', 'payloadJson'],
              },
            },
            suggestedFollowUps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['reply', 'proposedActions', 'suggestedFollowUps'],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = { reply: rawText, proposedActions: [], suggestedFollowUps: [] };
    }
    return res.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI request failed';
    console.error('AI Assistant error:', message);
    return res.status(500).json({ error: message });
  }
});

app.post('/api/ai/eod-summary', async (req, res) => {
  try {
    const verifiedUser = await verifyFirebaseToken(req.headers.authorization);
    if (!verifiedUser) {
      return res.status(401).json({ error: 'Authentication required. Please sign in with Google.' });
    }

    const body = req.body as {
      language?: unknown;
      reportDate?: unknown;
      dealershipName?: unknown;
      metrics?: unknown;
      records?: unknown;
    };

    const lang = body.language === 'hi' || body.language === 'gu' || body.language === 'en' ? body.language : 'en';
    const langLabel = lang === 'hi' ? 'Hindi' : lang === 'gu' ? 'Gujarati' : 'English';
    const reportDate = typeof body.reportDate === 'string' ? body.reportDate : '';
    const dealershipName = typeof body.dealershipName === 'string' ? body.dealershipName : 'Mahindra Dealership';

    const ai = getGeminiClient();
    const dataPayload = JSON.stringify({
      reportDate,
      dealershipName,
      metrics: body.metrics ?? {},
      records: body.records ?? {},
    }).slice(0, 50000);

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Generate an accurate, executive Daily End-of-Day (EOD) marketing summary and structured sections strictly from these real saved records:\n${dataPayload}`,
      config: {
        systemInstruction: `You are an automobile dealership Digital Marketing Operations analyst. Write strictly in ${langLabel}. Use ONLY the exact numbers, vehicle models, campaigns, and tasks present in the input JSON. Never fabricate or exaggerate missing items. If a section has 0 records, mention that clearly.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            achievements: { type: Type.STRING, description: 'Bullet points of key completed achievements today' },
            issuesChallenges: { type: Type.STRING, description: 'Overdue, on-hold, or bottleneck observations from saved records' },
            pendingTomorrow: { type: Type.STRING, description: 'Actionable pending work plan for tomorrow' },
            overallPerformance: { type: Type.STRING, description: 'Concise overall daily performance assessment' },
            aiSummary: { type: Type.STRING, description: 'Full executive EOD summary paragraph in target language' },
          },
          required: ['achievements', 'issuesChallenges', 'pendingTomorrow', 'overallPerformance', 'aiSummary'],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText);
    return res.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'EOD summary generation failed';
    console.error('AI EOD error:', message);
    return res.status(500).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Digital Manager Pro server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
