import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { FORMAT_PRESETS } from './src/data/presets.ts';
import type {
  ExtractedJobDetails,
  LetterContent,
  LetterLayout,
} from './src/types/coverLetter.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = 'gemini-4-hydrogen';

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.'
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

function isPrivateOrBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    lower === 'localhost' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }

  // Block IPv4 private, loopback, link-local, and metadata ranges
  const ipv4Match = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, a, b] = ipv4Match.map(Number);
    if (
      a === 127 ||
      a === 10 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }

  // Block private IPv6 prefixes
  if (
    lower.startsWith('fc') ||
    lower.startsWith('fd') ||
    lower.startsWith('fe80:')
  ) {
    return true;
  }

  return false;
}

function validatePublicHttpUrl(rawUrl: string): URL {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Please enter a valid job posting URL (including https://).');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are supported.');
  }
  if (!parsed.hostname || isPrivateOrBlockedHostname(parsed.hostname)) {
    throw new Error('Please provide a public external job page URL.');
  }
  return parsed;
}

function parseJsonFromModelText<T>(rawText: string | undefined): T {
  if (!rawText) {
    throw new Error('Empty response received from model.');
  }
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new Error('Could not parse structured response from AI.');
  }
}

async function extractJobFromUrl(
  ai: GoogleGenAI,
  rawUrl: string
): Promise<ExtractedJobDetails> {
  const validUrl = validatePublicHttpUrl(rawUrl);

  const prompt = `Visit and read the job posting at this URL: ${validUrl.toString()}

Extract the job details into strictly valid JSON matching this shape (no markdown code blocks, just raw JSON):
{
  "accessible": true or false,
  "reason": "short explanation if not accessible",
  "roleTitle": "exact job title",
  "companyName": "company name",
  "location": "location or remote status",
  "summary": "comprehensive plain-text summary of the role, responsibilities, team, and company context (200-500 words if available)",
  "keyRequirements": ["requirement 1", "requirement 2", ...]
}

If the page is behind a login wall, captcha, 404, or does not contain a job posting, set "accessible": false and explain briefly in "reason".`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      tools: [{ urlContext: {} }],
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const parsed = parseJsonFromModelText<{
    accessible: boolean;
    reason?: string;
    roleTitle?: string;
    companyName?: string;
    location?: string;
    summary?: string;
    keyRequirements?: string[];
  }>(response.text);

  if (!parsed.accessible || !parsed.summary) {
    throw new Error(
      parsed.reason ||
        'This job page could not be read automatically (it may require sign-in or block bots). Please paste the job description text directly.'
    );
  }

  return {
    roleTitle: parsed.roleTitle || 'Target Role',
    companyName: parsed.companyName || 'Target Company',
    location: parsed.location || '',
    summary: parsed.summary,
    keyRequirements: Array.isArray(parsed.keyRequirements)
      ? parsed.keyRequirements.slice(0, 12)
      : [],
    sourceUrl: validUrl.toString(),
  };
}

const letterContentSchema = {
  type: Type.OBJECT,
  properties: {
    senderName: { type: Type.STRING },
    senderTitle: { type: Type.STRING },
    senderEmail: { type: Type.STRING },
    senderPhone: { type: Type.STRING },
    senderLocation: { type: Type.STRING },
    senderLinks: { type: Type.STRING },
    date: { type: Type.STRING },
    recipientName: { type: Type.STRING },
    recipientTitle: { type: Type.STRING },
    companyName: { type: Type.STRING },
    companyAddress: { type: Type.STRING },
    subjectLine: { type: Type.STRING },
    salutation: { type: Type.STRING },
    openingParagraph: { type: Type.STRING },
    bodyBlocks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          type: { type: Type.STRING, enum: ['paragraph', 'bullets'] },
          text: { type: Type.STRING },
          items: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['id', 'type'],
      },
    },
    closingParagraph: { type: Type.STRING },
    signOff: { type: Type.STRING },
    signatureName: { type: Type.STRING },
  },
  required: [
    'senderName',
    'senderTitle',
    'senderEmail',
    'senderPhone',
    'senderLocation',
    'senderLinks',
    'date',
    'recipientName',
    'recipientTitle',
    'companyName',
    'companyAddress',
    'subjectLine',
    'salutation',
    'openingParagraph',
    'bodyBlocks',
    'closingParagraph',
    'signOff',
    'signatureName',
  ],
};

const letterLayoutSchema = {
  type: Type.OBJECT,
  properties: {
    presetId: {
      type: Type.STRING,
      enum: [
        'classic-executive',
        'modern-minimal',
        'editorial-narrative',
        'custom-pdf',
      ],
    },
    formatName: { type: Type.STRING },
    fontStyle: { type: Type.STRING, enum: ['serif', 'sans', 'editorial'] },
    headerAlignment: { type: Type.STRING, enum: ['left', 'center', 'split'] },
    headerDivider: {
      type: Type.STRING,
      enum: ['none', 'thin', 'double', 'accent'],
    },
    accentColor: { type: Type.STRING },
    dateAlignment: { type: Type.STRING, enum: ['left', 'right'] },
    recipientStyle: {
      type: Type.STRING,
      enum: ['standard', 'compact', 'inline'],
    },
    paragraphSpacing: {
      type: Type.STRING,
      enum: ['compact', 'comfortable', 'airy'],
    },
    margins: { type: Type.STRING, enum: ['narrow', 'standard', 'wide'] },
    showSubjectLine: { type: Type.BOOLEAN },
    bulletStyle: { type: Type.STRING, enum: ['none', 'disc', 'dash'] },
    signatureStyle: { type: Type.STRING, enum: ['formal', 'minimal', 'split'] },
    formatNotes: { type: Type.STRING },
  },
  required: [
    'presetId',
    'formatName',
    'fontStyle',
    'headerAlignment',
    'headerDivider',
    'accentColor',
    'dateAlignment',
    'recipientStyle',
    'paragraphSpacing',
    'margins',
    'showSubjectLine',
    'bulletStyle',
    'signatureStyle',
    'formatNotes',
  ],
};

interface UploadedFilePayload {
  name: string;
  mimeType: string;
  base64Data?: string;
  extractedText?: string;
}

function validateFilePayload(
  file: UploadedFilePayload | undefined,
  label: string
): void {
  if (!file) return;
  if (file.base64Data) {
    if (file.mimeType !== 'application/pdf') {
      throw new Error(`${label} binary upload must be a PDF.`);
    }
    if (file.base64Data.length > 15_000_000) {
      throw new Error(`${label} PDF exceeds the 10MB size limit.`);
    }
  }
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const message =
    err instanceof Error ? err.message : 'An unexpected error occurred.';
  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message:
        'Gemini API key is missing or invalid. Please check Settings > Secrets.',
    };
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return {
      status: 429,
      message: 'API rate limit reached. Please wait a moment and try again.',
    };
  }
  return { status: 400, message };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.post('/api/extract-job', async (req: Request, res: Response) => {
    try {
      const { url } = req.body as { url?: string };
      if (!url || typeof url !== 'string') {
        res.status(400).json({ error: 'Please provide a job posting URL.' });
        return;
      }

      const ai = getGenAIClient();
      const job = await extractJobFromUrl(ai, url);
      res.json({ job });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/generate', async (req: Request, res: Response) => {
    try {
      const {
        resumeText = '',
        resumeFile,
        extraInfo = '',
        jobText = '',
        jobUrl = '',
        formatMode = 'preset',
        presetId = 'modern-minimal',
        formatFile,
        formatInstructions = '',
      } = req.body as {
        resumeText?: string;
        resumeFile?: UploadedFilePayload;
        extraInfo?: string;
        jobText?: string;
        jobUrl?: string;
        formatMode?: 'preset' | 'pdf';
        presetId?: 'classic-executive' | 'modern-minimal' | 'editorial-narrative';
        formatFile?: UploadedFilePayload;
        formatInstructions?: string;
      };

      validateFilePayload(resumeFile, 'Resume/CV');
      validateFilePayload(formatFile, 'Format Template');

      if (!resumeText.trim() && !resumeFile?.base64Data && !resumeFile?.extractedText) {
        res.status(400).json({
          error: 'Please upload your Resume/CV or paste your background text.',
        });
        return;
      }

      const ai = getGenAIClient();

      let resolvedJobText = jobText.trim();
      let extractedJob: ExtractedJobDetails | undefined;

      if (!resolvedJobText && jobUrl.trim()) {
        extractedJob = await extractJobFromUrl(ai, jobUrl.trim());
        resolvedJobText = [
          `Role: ${extractedJob.roleTitle}`,
          `Company: ${extractedJob.companyName}`,
          extractedJob.location ? `Location: ${extractedJob.location}` : '',
          `Summary:\n${extractedJob.summary}`,
          extractedJob.keyRequirements.length
            ? `Key Requirements:\n- ${extractedJob.keyRequirements.join('\n- ')}`
            : '',
        ]
          .filter(Boolean)
          .join('\n\n');
      }

      if (!resolvedJobText) {
        res.status(400).json({
          error: 'Please provide a job description or a valid job page URL.',
        });
        return;
      }

      const chosenPreset =
        FORMAT_PRESETS.find((p) => p.id === presetId) ?? FORMAT_PRESETS[1];

      const todayFormatted = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      let promptText = `You are an expert executive career writer and typographic document designer.
Your task is to write a deeply customized, authentic, high-conviction cover letter tailored to the candidate's real resume/CV, extra context, and target job description.

RULES FOR WRITING QUALITY:
1. Ground every single claim, metric, project, and skill strictly in the provided Resume/CV and Extra Info. NEVER fabricate employers, degrees, metrics, or experiences.
2. Mirror the exact contact details from the resume/CV (name, email, phone, location, LinkedIn/portfolio links). If a field is missing from the resume, leave it as an empty string "" rather than inventing fake placeholders (except recipientName can default to "Hiring Team" if unknown, and date should be "${todayFormatted}").
3. Avoid generic AI cover-letter clichés ("I am thrilled to apply", "fast-paced environment", "hit the ground running", "passionate team player"). Write with concrete specificity, natural human cadence, and clear alignment between the candidate's past outcomes and the target role's challenges.
4. Keep the letter concise and punchy (typically 260–380 words unless the uploaded format template dictates otherwise).

TARGET DATE: ${todayFormatted}

--- TARGET JOB DESCRIPTION ---
${resolvedJobText}
`;

      if (extraInfo.trim()) {
        promptText += `\n--- EXTRA CANDIDATE CONTEXT & PREFERENCES ---\n${extraInfo.trim()}\n`;
      }

      if (resumeText.trim()) {
        promptText += `\n--- CANDIDATE RESUME / CV TEXT ---\n${resumeText.trim()}\n`;
      }

      if (resumeFile?.extractedText) {
        promptText += `\n--- UPLOADED RESUME / CV (${resumeFile.name}) ---\n${resumeFile.extractedText}\n`;
      }

      if (formatMode === 'pdf' && (formatFile?.base64Data || formatFile?.extractedText)) {
        promptText += `\n--- COVER LETTER FORMAT REQUIREMENT (MATCH UPLOADED TEMPLATE) ---
The user uploaded a reference cover letter format (${formatFile.name}).
Analyze the uploaded template carefully:
1. Inspect its visual layout: font style (serif, sans, or editorial), header alignment (left, center, or split two-column), divider rule (none, thin, double, or accent), date alignment (left or right), recipient block style (standard, compact, or inline), paragraph spacing, margins, whether it includes a Subject/Re line, whether it uses bullet points (and bullet style: disc/dash/none), and signature style.
2. Encode those visual properties faithfully in the "layout" JSON object with presetId = "custom-pdf" and a descriptive formatName (e.g., "Matched PDF · ${formatFile.name.replace(/\.[^.]+$/, '')}").
3. Match the exact structural cadence of the template in "content": same opening/closing conventions, same paragraph count, same use (or absence) of bulleted highlights, and similar overall length.
4. Never copy the sample template's placeholder person/company text—replace all content with the candidate's real details and the target job!`;
        if (formatFile.extractedText) {
          promptText += `\n\nReference Template Text:\n${formatFile.extractedText}`;
        }
      } else {
        promptText += `\n--- COVER LETTER FORMAT REQUIREMENT (PRESET: ${chosenPreset.name}) ---
Follow this exact layout specification for "layout":
${JSON.stringify(chosenPreset.layout, null, 2)}

Structure "content" to fit this preset naturally:
- If bulletStyle is "none", make all bodyBlocks type "paragraph" (2–3 crisp paragraphs).
- If bulletStyle is "disc" or "dash", include 1 narrative paragraph followed by 1 "bullets" block (3 concise, metric-backed bullet items matching job requirements), optionally followed by a brief bridge paragraph.
- Keep showSubjectLine matching the preset (${chosenPreset.layout.showSubjectLine}).`;
      }

      if (formatInstructions.trim()) {
        promptText += `\n\nADDITIONAL USER FORMAT PREFERENCES:\n${formatInstructions.trim()}`;
      }

      parts.push({ text: promptText });

      if (resumeFile?.base64Data) {
        parts.push({
          text: `Attached PDF 1 — Candidate Resume/CV (${resumeFile.name}):`,
        });
        parts.push({
          inlineData: {
            mimeType: 'application/pdf',
            data: resumeFile.base64Data,
          },
        });
      }

      if (formatMode === 'pdf' && formatFile?.base64Data) {
        parts.push({
          text: `Attached PDF 2 — Reference Cover Letter Format Template (${formatFile.name}):`,
        });
        parts.push({
          inlineData: {
            mimeType: 'application/pdf',
            data: formatFile.base64Data,
          },
        });
      }

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              content: letterContentSchema,
              layout: letterLayoutSchema,
              tailoringHighlights: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  '3-4 concise bullet points explaining how specific resume experiences were matched to the job requirements.',
              },
            },
            required: ['content', 'layout', 'tailoringHighlights'],
          },
        },
      });

      const result = parseJsonFromModelText<{
        content: LetterContent;
        layout: LetterLayout;
        tailoringHighlights: string[];
      }>(response.text);

      res.json({
        content: result.content,
        layout: result.layout,
        tailoringHighlights: result.tailoringHighlights || [],
        extractedJob,
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/refine', async (req: Request, res: Response) => {
    try {
      const {
        currentContent,
        currentLayout,
        instruction,
        jobContext = '',
        extraContext = '',
      } = req.body as {
        currentContent?: LetterContent;
        currentLayout?: LetterLayout;
        instruction?: string;
        jobContext?: string;
        extraContext?: string;
      };

      if (!currentContent || !currentLayout) {
        res.status(400).json({ error: 'Missing current letter data.' });
        return;
      }
      if (!instruction || !instruction.trim()) {
        res
          .status(400)
          .json({ error: 'Please describe how you want to change the letter or format.' });
        return;
      }

      const ai = getGenAIClient();

      const prompt = `You are updating an existing cover letter and/or its visual formatting layout according to the user's request.

USER REQUEST:
"${instruction.trim()}"

CURRENT LETTER CONTENT (JSON):
${JSON.stringify(currentContent, null, 2)}

CURRENT LAYOUT BLUEPRINT (JSON):
${JSON.stringify(currentLayout, null, 2)}

${jobContext ? `TARGET JOB CONTEXT:\n${jobContext}\n` : ''}
${extraContext ? `EXTRA CANDIDATE NOTES:\n${extraContext}\n` : ''}

INSTRUCTIONS:
1. If the user asks to change formatting, layout, typography, spacing, header alignment, bullet structure, subject line, date alignment, or margins, update BOTH "layout" properties AND restructure "content.bodyBlocks" if needed (e.g., converting paragraphs to bullets or vice versa).
2. If the user asks to change tone, length, emphasis, or specific wording, update "content" carefully while keeping all factual details grounded and accurate.
3. Preserve sender contact details and factual accuracy unless the user explicitly asks to change them.
4. Provide a concise 1-sentence "changeSummary" describing what was updated.`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              content: letterContentSchema,
              layout: letterLayoutSchema,
              changeSummary: { type: Type.STRING },
            },
            required: ['content', 'layout', 'changeSummary'],
          },
        },
      });

      const result = parseJsonFromModelText<{
        content: LetterContent;
        layout: LetterLayout;
        changeSummary: string;
      }>(response.text);

      res.json(result);
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Vellum server running at http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
