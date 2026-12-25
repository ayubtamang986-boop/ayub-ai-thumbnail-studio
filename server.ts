import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const STYLE_PROMPT_DIRECTIONS: Record<
  string,
  { label: string; aesthetic: string; variations: string[] }
> = {
  'dark-documentary': {
    label: 'Dark Documentary',
    aesthetic:
      'moody investigative documentary film still, dramatic overhead spotlight beams slicing through atmospheric haze, deep obsidian charcoal shadows, crisp cold-blue rim lighting, rich 35mm film grain, ultra-sharp realism',
    variations: [
      'Wide dramatic composition placing the focal subject on the right third with clean dark negative space on the left for bold headline text.',
      'Tight symmetrical investigative close-up with intense overhead key light, moody blue shadows, and subtle dark vignette edges.',
      'High-contrast split-lighting portrait framing on the left with a blurred dark archive environment stretching across the right.',
      'Cinematic desaturated duotone frame with electric blue silhouette rim light and glowing atmospheric dust particles.',
    ],
  },
  'horror-mystery': {
    label: 'Horror Mystery',
    aesthetic:
      'spine-chilling atmospheric horror mystery cinema still, dense eerie fog, deep pitch-black vignette, electric violet and cyan moonlit glow from an unseen doorway, suspenseful shadows, photorealistic tension without gore',
    variations: [
      'Eerie hallway perspective with focal subject emerging softly on the right side and deep shadowy space on the left.',
      'Dramatic low-angle close-up bathed in cold blue moonlight and subtle violet fog aura behind the subject.',
      'Silhouette-heavy suspense framing looking toward a glowing mysterious doorway with drifting mist.',
      'High-contrast chiaroscuro night composition with sharp rim highlights and unsettling dark negative space.',
    ],
  },
  gaming: {
    label: 'Gaming',
    aesthetic:
      'high-energy futuristic esports gaming YouTube thumbnail, dark glossy cyberpunk arena, volumetric neon purple and electric blue laser beams, floating embers, razor-sharp ultra-saturated contrast',
    variations: [
      'Explosive wide action frame with neon purple rim light on the right subject and dramatic dark left space for text.',
      'Centered heroic gaming framing backed by twin diagonal electric blue and violet energy beams.',
      'Dynamic Dutch-angle arena shot with intense particle sparks, reflective obsidian floor, and glowing contrast.',
      'Ultra-bold high-saturation duotone split lighting in neon blue and magenta-violet with crisp depth blur.',
    ],
  },
  cinematic: {
    label: 'Cinematic',
    aesthetic:
      'epic IMAX blockbuster movie-poster YouTube thumbnail, sweeping twilight mountain or skyline horizon, storm clouds lit by electric blue and deep violet edge glow, anamorphic depth of field, rich dynamic range',
    variations: [
      'Grand panoramic rule-of-thirds composition with hero subject framed right and sweeping dark storm clouds left.',
      'Monumental center silhouette towering above glowing clouds with twin twilight light shafts.',
      'Intimate close-up cinema portrait on the left with glowing bokeh horizon and subtle lens flare behind.',
      'High-drama low-angle frame looking upward with crisp blue-violet rim highlights and deep shadow contrast.',
    ],
  },
  'viral-mrbeast': {
    label: 'Viral MrBeast Style',
    aesthetic:
      'ultra-eye-catching viral YouTube challenge thumbnail, explosive radial electric blue and neon purple burst rays, crisp glossy studio stage lighting, vibrant rim glow, sharp high-contrast mobile-feed clarity, clean uncluttered subject focus',
    variations: [
      'Punchy right-side hero subject bursting forward with vibrant radial blue-purple energy lines and clean left negative space.',
      'High-impact centered subject framed by glowing starburst rays and crisp celebratory confetti depth.',
      'Energetic split contrast frame with dramatic neon cyan on one side and intense purple spotlight on the other.',
      'Ultra-sharp vibrant studio closeup with bright white-blue rim outline popping cleanly from a deep radial backdrop.',
    ],
  },
  'sad-emotional': {
    label: 'Sad Emotional',
    aesthetic:
      'deeply emotional melancholic YouTube documentary thumbnail, rain-streaked glass window, soft bokeh city night lights in deep indigo blue and muted violet, gentle quiet atmosphere, 35mm cinema grain, poignant solitude',
    variations: [
      'Contemplative side profile positioned on the right looking past glowing rainy bokeh lights, dark calm space on the left.',
      'Intimate moody close-up behind soft raindrop reflections bathed in deep indigo twilight.',
      'Minimalist lone silhouette beside a tall misty window with warm distant bokeh counterbalanced by cold blue shadows.',
      'Atmospheric shallow-depth portrait with soft muted violet edge light and quiet reflective darkness.',
    ],
  },
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function classifyGeminiError(error: unknown): {
  status: number;
  code: string;
  message: string;
} {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'Unknown AI service error';
  const upper = raw.toUpperCase();

  if (
    upper.includes('API_KEY_INVALID') ||
    upper.includes('API KEY NOT VALID') ||
    upper.includes('INVALID API KEY')
  ) {
    return {
      status: 400,
      code: 'API_KEY_INVALID',
      message:
        'Your GEMINI_API_KEY is invalid. Check your key in Settings > Secrets and try again.',
    };
  }
  if (
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('403') ||
    upper.includes('BILLING') ||
    upper.includes('PAID')
  ) {
    return {
      status: 403,
      code: 'PAID_KEY_REQUIRED',
      message:
        'AI image generation requires a billing-enabled GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (upper.includes('RESOURCE_EXHAUSTED') || upper.includes('429')) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      message:
        'AI image generation quota was reached on the current key. Upgrading to a billing-enabled key in Settings > Secrets increases quota.',
    };
  }
  if (upper.includes('NOT_FOUND') || upper.includes('404')) {
    return {
      status: 404,
      code: 'MODEL_UNAVAILABLE',
      message:
        'The requested AI image model is unavailable for this API key configuration.',
    };
  }
  return {
    status: 502,
    code: 'UPSTREAM_ERROR',
    message:
      'AI generation failed to complete. You can try again or use Compose 4 Local Style Variants right away.',
  };
}

function parseBase64DataUrl(
  input: unknown
): { mimeType: string; data: string } | null {
  if (typeof input !== 'string' || !input.trim()) return null;
  const match = input.match(/^data:([a-zA-Z0-9/+.-]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const mimeType = match[1].toLowerCase();
  const data = match[2];
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) return null;
  // Rough 6MB decoded cap (~8MB base64)
  if (data.length > 8_200_000) return null;
  return { mimeType, data };
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '10mb' }));

// Health check — exposes only configuration state, never secret values.
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    imageModel: 'gemini-3.1-flash-lite-image',
    textModel: 'gemini-helium',
  });
});

// Real AI Headline Hook & Copy Suggestions (works on Gemini text model)
app.post('/api/thumbnails/hooks', async (req: Request, res: Response) => {
  const title = sanitizeText(req.body?.title, 160);
  const styleId = sanitizeText(req.body?.styleId, 40);

  if (!title) {
    res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Please enter a YouTube video title or topic first.',
    });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      code: 'API_KEY_MISSING',
      message:
        'GEMINI_API_KEY is not configured on the server yet. Add it in Settings > Secrets to enable AI hook suggestions.',
    });
    return;
  }

  const style = STYLE_PROMPT_DIRECTIONS[styleId] ?? STYLE_PROMPT_DIRECTIONS.cinematic;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a veteran YouTube thumbnail creative director. Return concise, punchy, high-contrast thumbnail headline text hooks (2 to 4 words each, no emojis, no quotes) plus short subtitle kickers and 1-sentence visual framing notes.',
      input: `Video title/topic: "${title}"\nStyle: ${style.label}\nGenerate 4 distinct bold thumbnail text hooks optimized for mobile YouTube feeds.`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            hooks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  headline: {
                    type: 'string',
                    description: 'Bold 2-4 word thumbnail text hook',
                  },
                  subtext: {
                    type: 'string',
                    description: 'Short optional 2-4 word kicker line',
                  },
                  note: {
                    type: 'string',
                    description: 'Short 1-sentence framing tip',
                  },
                },
                required: ['headline', 'subtext', 'note'],
              },
            },
          },
          required: ['hooks'],
        },
      },
    });

    const rawJson = interaction.output_text?.trim() || '{"hooks":[]}';
    const parsed = JSON.parse(rawJson) as {
      hooks?: Array<{ headline: string; subtext: string; note: string }>;
    };
    const hooks = Array.isArray(parsed.hooks) ? parsed.hooks.slice(0, 4) : [];
    res.json({ hooks });
  } catch (error) {
    const classified = classifyGeminiError(error);
    res.status(classified.status).json({
      code: classified.code,
      message: classified.message,
    });
  }
});

// Real AI 16:9 Thumbnail Generation (4 Variations via gemini-3.1-flash-lite-image)
app.post('/api/thumbnails/generate', async (req: Request, res: Response) => {
  const title = sanitizeText(req.body?.title, 180);
  const headline = sanitizeText(req.body?.headline, 60);
  const styleId = sanitizeText(req.body?.styleId, 40);
  const includePhotoRaw = req.body?.photoDataUrl;
  const parsedPhoto = includePhotoRaw ? parseBase64DataUrl(includePhotoRaw) : null;

  if (!title) {
    res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Please enter a YouTube video title or topic before generating.',
    });
    return;
  }

  if (includePhotoRaw && !parsedPhoto) {
    res.status(400).json({
      code: 'INVALID_IMAGE',
      message:
        'Uploaded photo must be a valid PNG, JPEG, or WebP image under 6 MB.',
    });
    return;
  }

  const style = STYLE_PROMPT_DIRECTIONS[styleId];
  if (!style) {
    res.status(400).json({
      code: 'INVALID_STYLE',
      message: 'Selected thumbnail style is not recognized.',
    });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      code: 'API_KEY_MISSING',
      message:
        'AI image generation requires a billing-enabled GEMINI_API_KEY configured in Settings > Secrets. No secret keys are stored in the browser.',
      canUseLocalComposer: true,
    });
    return;
  }

  try {
    const variationLabels = [
      'Hero Right Composition',
      'Centered Power Frame',
      'Dramatic Close-Up',
      'Neon Split Frame',
    ];

    const tasks = style.variations.map(async (direction, idx) => {
      const promptText = [
        `Create a visually stunning 16:9 YouTube thumbnail background artwork for a video about: "${title}".`,
        `Style preset: ${style.label}. Aesthetic details: ${style.aesthetic}.`,
        `Composition variation ${idx + 1} (${variationLabels[idx]}): ${direction}`,
        parsedPhoto
          ? 'Integrate the person from the attached reference photo naturally as the main expressive focal subject with dramatic matching rim lighting (neon purple and electric blue accents where fitting) and studio depth.'
          : 'Focus on strong atmospheric storytelling depth, high contrast, and eye-catching subject drama suitable for YouTube mobile feeds.',
        headline
          ? `Leave clean, high-contrast negative space so bold headline text "${headline}" can sit clearly over the frame. Do NOT render any text, letters, logos, or watermarks inside the generated image.`
          : 'Do NOT render any text, letters, logos, or watermarks inside the generated image.',
      ].join(' ');

      const inputContent = parsedPhoto
        ? [
            {
              type: 'image' as const,
              data: parsedPhoto.data,
              mime_type: parsedPhoto.mimeType,
            },
            {
              type: 'text' as const,
              text: promptText,
            },
          ]
        : promptText;

      const interaction = await ai.interactions.create({
        model: 'gemini-3.1-flash-lite-image',
        input: inputContent,
        response_format: {
          type: 'image',
          aspect_ratio: '16:9',
        },
        store: false,
      });

      const img = interaction.output_image;
      if (!img?.data) {
        throw new Error('Model returned no image payload.');
      }

      const mimeType = img.mime_type || 'image/png';
      return {
        id: `ai-${Date.now()}-${idx + 1}`,
        variationIndex: idx,
        label: variationLabels[idx],
        imageDataUrl: `data:${mimeType};base64,${img.data}`,
        source: 'ai' as const,
      };
    });

    const settled = await Promise.allSettled(tasks);
    const images: Array<{
      id: string;
      variationIndex: number;
      label: string;
      imageDataUrl: string;
      source: 'ai';
    }> = [];
    let firstError: unknown = null;

    for (const result of settled) {
      if (result.status === 'fulfilled') {
        images.push(result.value);
      } else if (!firstError) {
        firstError = result.reason;
      }
    }

    if (images.length === 0) {
      const classified = classifyGeminiError(firstError);
      res.status(classified.status).json({
        code: classified.code,
        message: classified.message,
        canUseLocalComposer: true,
      });
      return;
    }

    res.json({
      images,
      partial: images.length < 4,
      message:
        images.length < 4
          ? `Generated ${images.length} of 4 AI variations. You can customize and download them as 1280×720 PNGs.`
          : 'Generated 4 unique AI 16:9 thumbnail variations.',
    });
  } catch (error) {
    const classified = classifyGeminiError(error);
    res.status(classified.status).json({
      code: classified.code,
      message: classified.message,
      canUseLocalComposer: true,
    });
  }
});

async function startServer() {
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AYUB AI THUMBNAIL STUDIO server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
