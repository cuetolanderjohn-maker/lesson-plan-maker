import type { LessonPlan } from "./types";
import { getInternalGeminiKey } from "./sampleData";

/**
 * 100% Wordless Real-Time Lesson & Story Image Generator (All 5 Subjects)
 * Step 1: Translates any Filipino, Language, Science, Math, or RVE lesson into a pure English
 *         visual-only scene description via Gemini Text AI (or deterministic visual sanitizer offline)
 *         — stripping all titles, quotes, numbers, signs, boards, and teacher instructions.
 * Step 2: Generates high-resolution wordless artwork across a 4-tier free keyless failover pool:
 *         1) Black Forest Labs FLUX.1-schnell (HF Space)
 *         2) MultimodalArt FLUX.1-merged (HF Space)
 *         3) Stability AI SD 3.5 Large Turbo (HF Space, with explicit anti-text negative prompt)
 *         4) AI Horde Free Fast Queue (512x512, with explicit anti-text negative prompt)
 * Step 3: Converts WebP outputs to standard JPEG data URIs for Web, PDF, Word (.docx), and PPTX.
 */

export const BLINKSHOT_PRIMARY_MODEL =
  "black-forest-labs/FLUX.1-schnell" as const;

export const HF_FLUX_SPACE_URLS = [
  "https://black-forest-labs-flux-1-schnell.hf.space",
  "https://multimodalart-flux-1-merged.hf.space",
  "https://stabilityai-stable-diffusion-3-5-large-turbo.hf.space",
] as const;

const GEMINI_SCENE_MODELS = [
  "gemini-flash-lite-latest",
  "gemini-flash-latest",
  "gemini-3-flash-preview",
] as const;

const STRICT_NEGATIVE_TEXT_PROMPT =
  "photorealistic, photograph, realistic photo, adult, grownup, man, woman, teenager, deformed anatomy, extra limbs, extra fingers, mutated hands, distorted face, creepy face, ugly, blurry, oil smear, melted, disfigured, crowd, surreal, abstract, text, words, letters, alphabet, numbers, digits, typography, title, heading, caption, subtitle, banner, ribbon, label, sign, signboard, poster, chart, blackboard, chalkboard, whiteboard, speech bubble, thought bubble, watermark, logo, signature, UI, frame, border, book cover text";

const BLINKSHOT_CACHE_STORAGE_KEY = "kat_lesson_image_cache_v1";
const BLINKSHOT_CACHE_MAX_ENTRIES = 8;
const inflightGenerationMap = new Map<string, Promise<string | null>>();

export const BLINKSHOT_WIDTH = 1024;
export const BLINKSHOT_HEIGHT = 768;
export const BLINKSHOT_STEPS = 4;
export const BLINKSHOT_ITERATIVE_SEED = 123;

export const BLINKSHOT_STYLE_SLUGS = [
  "storybook",
  "watercolor",
  "vibrant",
  "cinematic",
  "minimal",
  "pop-art",
  "retro",
  "fantasy",
] as const;

export type BlinkshotStyleSlug = (typeof BLINKSHOT_STYLE_SLUGS)[number];

export const BLINKSHOT_STYLE_LABELS: Record<BlinkshotStyleSlug, string> = {
  storybook: "Children's Storybook",
  watercolor: "Soft Watercolor",
  vibrant: "Vibrant Classroom",
  cinematic: "Cinematic Realism",
  minimal: "Clean Minimal",
  "pop-art": "Playful Pop-Art",
  retro: "Vintage Poster",
  fantasy: "Whimsical Wonder",
};

export const BLINKSHOT_STYLE_PROMPTS: Record<BlinkshotStyleSlug, string> = {
  storybook:
    "Crisp 2D children's storybook illustration, 1 to 3 cheerful Filipino children max with clear natural faces and hands, warm morning sunlight, clean uncluttered scenery, full-bleed wordless artwork with zero text or symbols.",
  watercolor:
    "Crisp 2D watercolor children's storybook illustration, 1 to 3 cheerful Filipino children with clear natural faces and hands, gentle brushstrokes, soft pastel scenery, full-bleed wordless artwork with zero text or symbols.",
  vibrant:
    "Crisp 2D cheerful children's storybook artwork, 1 to 3 smiling Filipino children with clear faces and hands, bright harmonious colors, clean uncluttered scenery, full-bleed wordless artwork with zero text or symbols.",
  cinematic:
    "Warm sunlit children's illustration, 1 to 3 expressive Filipino children with clear faces and hands, natural depth and clean scenery, full-bleed wordless artwork with zero text or symbols.",
  minimal:
    "Clean flat 2D children's storybook illustration, 1 to 3 cheerful Filipino children with clear simple shapes, soft pastel backdrop, full-bleed wordless artwork with zero text or symbols.",
  "pop-art":
    "Playful clean-line cartoon children's storybook illustration, 1 to 3 smiling Filipino children with clear faces and hands, bright primary colors, plain clean backdrop, zero text or symbols.",
  retro:
    "Charming mid-century 2D children's picture-book illustration, 1 to 3 cheerful Filipino children with clear faces and hands, warm nostalgic palette, full-bleed wordless artwork with zero text or symbols.",
  fantasy:
    "Whimsical crisp 2D children's storybook illustration, 1 to 3 happy Filipino children with clear faces and hands, magical warm golden light, clean scenery, zero text or symbols.",
};

export interface BlinkshotLessonContext {
  title: string;
  subject: string;
  gradeLabel: string;
  hasStory: boolean;
  storyTitle: string;
  storyExcerpt: string;
  contextSummary: string;
  caption: string;
}

/**
 * Deterministically strips all quotes, lesson/page numbers, teacher meta-instructions,
 * and text-bearing classroom props so diffusion models NEVER render banners, signs, or gibberish text.
 */
export function sanitizeToWordlessVisualPrompt(raw: string): string {
  let cleaned = (raw || "")
    // Remove all straight and curly quotes so FLUX never interprets quoted text as a title/caption
    .replace(/["'“”‘’«»`]/g, " ")
    // Remove parenthetical remarks which often contain instructions or answers
    .replace(/\([^)]*\)/g, " ")
    // Remove lesson, unit, week, and page prefixes without touching normal words starting with 'p'
    .replace(/\bpp?\.\s*\d+(?:\s*[-–]\s*\d+)?/gi, " ")
    .replace(
      /\b(?:lessons?|aralin|units?|yunit|weeks?|linggo|pages?|pahina|items?|steps?|gawain|parts?|bahagi)\b\s*(?:#\s*)?(?:\d+\b|[ivx]+\b)?\s*[:.\-–—]?/gi,
      " "
    )
    // Remove common pedagogical / instructional prefixes
    .replace(
      /\b(?:show and tell|demonstration|practice and drill|play\s*based?|art of questioning|panimula|kuwento|kwento|pagganyak|motivation|lectio|oratio|guide questions?|takdang[- ]aralin)\s*[:.\-–—]?/gi,
      " "
    )
    .replace(
      /\b(?:the teachers?\s+will\s+(?:show|present|read|ask|guide|model|demonstrate|explain|introduce|discuss)|present\s+real|ipapakita\s+ng\s+guro|ipapakilala\s+ng\s+guro|babasahin\s+ng\s+guro|magpapakita\s+ang\s+guro|tatanungin\s+ng\s+guro|hihingi\s+ang\s+guro)\b/gi,
      " "
    )
    // Replace text-bearing classroom objects with wordless visual objects
    .replace(
      /\b(?:flashcards?|worksheets?|worktexts?|notebooks?|textbooks?|storybooks?|books?|signs?|signboards?|banners?|posters?|charts?|labels?|captions?|subtitles?|blackboards?|chalkboards?|whiteboards?|boards?|letters?|alphabets?|words?|sentences?|pangungusap|salita|titik|pantig|patlang)\b/gi,
      "colorful classroom objects"
    )
    // Remove standalone digits/numbers that cause models to paint giant numbers
    .replace(/\b\d+\b/g, " ")
    // Remove colons/semicolons/slashes that look like title/subtitle separators
    .replace(/[:;/\\|]+/g, ", ")
    .replace(/\s*,\s*,+/g, ", ")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length < 12) {
    cleaned =
      "Happy young Filipino elementary children exploring nature and learning together in a bright sunlit garden";
  }

  return cleaned.slice(0, 260).replace(/[,.\s]+$/, "");
}

function buildOfflineSubjectVisualFallback(
  subject: string,
  title: string,
  hasStory: boolean,
  rawContext: string
): string {
  const subj = subject.toLowerCase();
  const combined = `${title} ${rawContext}`.toLowerCase();

  if (subj.includes("math")) {
    return "Cheerful young Filipino kindergarten children sitting together at a warm wooden table grouping colorful wooden blocks, bright red apples, and toy shapes in a sunlit room";
  }
  if (subj.includes("science")) {
    if (/sense|eye|ear|nose|tongue|skin/.test(combined)) {
      return "Happy young Filipino children outdoors in a sunlit garden smelling colorful flowers, listening to singing birds, and looking at a bright butterfly";
    }
    if (/animal|pet|living/.test(combined)) {
      return "Smiling young Filipino children gently observing friendly farm animals, a puppy, a kitten, and colorful birds in a green sunlit meadow";
    }
    if (/plant|tree|leaf|flower/.test(combined)) {
      return "Joyful young Filipino children watering green plants and blooming yellow flowers in a sunny school garden";
    }
    return "Curious young Filipino children exploring nature, green leaves, flowers, and butterflies outdoors in warm morning sunlight";
  }
  if (subj.includes("rve")) {
    if (/jesus|baby|mary|joseph|christmas/.test(combined)) {
      return "Gentle warm storybook scene of Jesus smiling kindly with happy little children gathered around in a peaceful sunlit meadow with flowers";
    }
    return "Kind young Filipino children helping one another, sharing toys with warm smiles in a peaceful sunlit garden";
  }
  if (subj.includes("filipino")) {
    if (/lider|leader/.test(combined)) {
      return "Helpful young Filipino child leader smiling and guiding happy classmates as they tidy toys and plant flowers together in a sunny courtyard";
    }
    if (/sapatos|sinturon|siso/.test(combined)) {
      return "Smiling young Filipino boy neatly polishing his clean shoes beside his loving mother in a cozy sunlit Filipino home";
    }
    if (hasStory) {
      return "Expressive young Filipino children and friendly animal characters in a vibrant Philippine village garden scene under warm morning sunlight";
    }
    return "Happy young Filipino Grade One children smiling and interacting warmly in a cozy sunlit Philippine neighborhood scene";
  }
  // Language / default
  if (/house|home|room|family/.test(combined)) {
    return "Warm cozy Filipino family living room with happy children tidying cushions and toys beside a sunny window";
  }
  const sanitizedTopic = sanitizeToWordlessVisualPrompt(`${title}, ${rawContext}`);
  return `Cheerful young Filipino children in a warm sunlit scene showing ${sanitizedTopic}`;
}

export function extractBlinkshotLessonContext(
  plan: LessonPlan
): BlinkshotLessonContext {
  if (plan.templateType === "matatag") {
    const title = (plan.subjectMatter.paksa || "Aralin sa Filipino").trim();
    const steps = plan.procedures?.discussion?.steps || [];
    const motivation = plan.procedures?.motivation || "";
    const questions = plan.procedures?.discussion?.guideQuestions || [];
    const combined = [title, motivation, ...steps, ...questions].join(" ");

    const hasStory =
      /\b(kuwento|kwento|story|fable|pabula|parabula|alamat|tauhan|lider|gamu-gamo|siso|leon|daga|pagong|matsing)\b/i.test(
        combined
      );

    const storyStep =
      steps.find((s) =>
        /\b(kuwento|kwento|tauhan|pabula|alamat|binasa|pakikinig)\b/i.test(s)
      ) ||
      steps[0] ||
      motivation;

    const cleanSnippet = (storyStep || title)
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 180);

    return {
      title,
      subject: "Filipino",
      gradeLabel: plan.gradeSection || "Grade 1",
      hasStory,
      storyTitle: title,
      storyExcerpt: cleanSnippet,
      contextSummary: [
        cleanSnippet,
        ...(plan.illustrationPanels || []).slice(0, 2),
      ]
        .filter(Boolean)
        .join("; ")
        .slice(0, 220),
      caption: hasStory
        ? `Tagpo mula sa Kuwento: ${title}`
        : `Larawan para sa Aralin: ${title}`,
    };
  }

  const title = (
    plan.subjectMatter?.lesson ||
    plan.adidse?.lessonTitle ||
    `${plan.subject} Lesson`
  ).trim();
  const strategies = plan.procedures?.learningStrategies || [];
  const stratText = strategies
    .map((s) => `${s.title || ""} ${s.instructions || ""}`.trim())
    .filter(Boolean);
  const motivation = plan.procedures?.motivation || "";
  const lectio = plan.adidse?.lectio || "";
  const combined = [title, motivation, lectio, ...stratText].join(" ");

  const hasStory =
    /\b(story|stories|fable|tale|parable|character|characters|plot|myth|legend)\b/i.test(
      combined
    );

  const primaryContext =
    (hasStory && lectio ? lectio : "") ||
    stratText[0] ||
    motivation.split("\n")[0] ||
    title;
  const cleanSnippet = primaryContext
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);

  return {
    title,
    subject: plan.subject || "Lesson",
    gradeLabel: plan.gradeLevel || "Kinder 2",
    hasStory,
    storyTitle: title,
    storyExcerpt: cleanSnippet,
    contextSummary: [
      cleanSnippet,
      ...(plan.illustrationPanels || []).slice(0, 2),
    ]
      .filter(Boolean)
      .join("; ")
      .slice(0, 220),
    caption: hasStory
      ? `Story Illustration: ${title}`
      : `Lesson Illustration: ${title}`,
  };
}

export function buildBlinkshotPromptFromPlan(plan: LessonPlan): string {
  if (plan.blinkshotPrompt && plan.blinkshotPrompt.trim().length > 10) {
    return sanitizeToWordlessVisualPrompt(plan.blinkshotPrompt);
  }
  const ctx = extractBlinkshotLessonContext(plan);
  return buildOfflineSubjectVisualFallback(
    ctx.subject,
    ctx.title,
    ctx.hasStory,
    ctx.contextSummary
  );
}

/**
 * Uses the built-in Gemini Text AI to translate ANY lesson plan (Filipino, Language, Science, Math, or RVE)
 * into a pure 1-sentence English visual scene with ZERO titles, quotes, digits, signs, or text-bearing props.
 */
export async function synthesizeVisualOnlyPromptWithGemini(
  plan: LessonPlan,
  customGeminiKey?: string
): Promise<string> {
  const fallback = buildBlinkshotPromptFromPlan(plan);
  const envKey =
    typeof process !== "undefined"
      ? process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.GEMINI_API_KEY
      : undefined;
  const apiKey = (customGeminiKey || envKey || getInternalGeminiKey() || "").trim();
  if (!apiKey) return fallback;

  const ctx = extractBlinkshotLessonContext(plan);
  const prompt = `You write pure WORDLESS children's storybook scene descriptions for an AI image generator.
Convert this ${ctx.gradeLabel} ${ctx.subject} lesson into ONE single clear English visual sentence (20 to 32 words) describing ONLY 1 to 3 cheerful Filipino children, concrete physical objects, a simple real-world action, and a bright setting.

Lesson Subject: ${ctx.subject}
Lesson Topic: ${ctx.title}
Lesson Context: ${ctx.contextSummary}

STRICT RULES:
- Output ONLY one simple, grounded English visual sentence.
- Depict 1 to 3 cheerful Filipino children max (NEVER a crowd) with clear joyful faces doing the real-life activity directly (e.g., tidying a sunny bedroom or desk, holding colorful crayons and pencils, counting wooden blocks, smelling garden flowers, helping a friend).
- Translate any Filipino/Tagalog words into clear English visual actions and objects.
- Keep the scene simple, grounded, and easy to draw — NEVER abstract or surreal scenes, NEVER show a teacher holding up pictures, cards, worksheets, or charts.
- NEVER include quotation marks, titles, lesson numbers, digits, words, letters, signs, posters, banners, labels, boards, chalkboards, or open books with writing.`;

  for (const model of GEMINI_SCENE_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.35,
              maxOutputTokens: 90,
            },
          }),
        }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const rawText = (data?.candidates?.[0]?.content?.parts || [])
        .map((p: { text?: string }) => p.text || "")
        .join(" ")
        .trim();
      if (rawText.length > 20) {
        return sanitizeToWordlessVisualPrompt(rawText);
      }
    } catch {
      // try next fast text model
    }
  }

  return fallback;
}

export interface BlinkshotGenerationRequest {
  prompt: string;
  style?: BlinkshotStyleSlug;
  iterativeMode?: boolean;
  apiKey?: string;
  seed?: number;
}

export function buildBlinkshotPayload(input: BlinkshotGenerationRequest) {
  const styleSlug: BlinkshotStyleSlug =
    input.style && BLINKSHOT_STYLE_PROMPTS[input.style]
      ? input.style
      : "storybook";
  const cleanScene = sanitizeToWordlessVisualPrompt(input.prompt);
  const styleLead =
    styleSlug === "cinematic"
      ? "Warm sunlit 2D storybook artwork of"
      : styleSlug === "watercolor"
      ? "Soft watercolor 2D children's book illustration of"
      : styleSlug === "pop-art"
      ? "Playful clean-line 2D cartoon children's book illustration of"
      : "2D children's storybook cartoon illustration of";
  const effectivePrompt = `${styleLead} ${cleanScene}. ${BLINKSHOT_STYLE_PROMPTS[styleSlug]}`;
  const seed =
    typeof input.seed === "number"
      ? input.seed
      : input.iterativeMode
      ? BLINKSHOT_ITERATIVE_SEED
      : Math.floor(Math.random() * 1_000_000);

  return {
    effectivePrompt,
    model: BLINKSHOT_PRIMARY_MODEL,
    width: BLINKSHOT_WIDTH,
    height: BLINKSHOT_HEIGHT,
    steps: BLINKSHOT_STEPS,
    seed,
  };
}

/**
 * Converts any fetched image Blob (including WebP from FLUX.1-schnell or AI Horde)
 * into a standard `data:image/jpeg;base64,...` URI so Web Preview, Print PDF,
 * Word (.docx), and SlideBot PowerPoint (.pptx) all embed it seamlessly.
 */
async function blobToJpegDataUri(blob: Blob): Promise<string | null> {
  if (!blob || blob.size < 100) return null;

  if (typeof document !== "undefined" && typeof URL !== "undefined") {
    const objectUrl = URL.createObjectURL(blob);
    try {
      const dataUri = await new Promise<string | null>((resolve) => {
        const img = new Image();
        const timer = setTimeout(() => resolve(null), 8000);
        img.onload = () => {
          clearTimeout(timer);
          try {
            const w = img.naturalWidth || BLINKSHOT_WIDTH;
            const h = img.naturalHeight || BLINKSHOT_HEIGHT;
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              resolve(null);
              return;
            }
            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL("image/jpeg", 0.92));
          } catch {
            resolve(null);
          }
        };
        img.onerror = () => {
          clearTimeout(timer);
          resolve(null);
        };
        img.src = objectUrl;
      });
      if (dataUri && dataUri.length > 200) return dataUri;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  const buf = await blob.arrayBuffer();
  const mime =
    blob.type && blob.type.startsWith("image/") ? blob.type : "image/jpeg";
  if (typeof Buffer !== "undefined") {
    return `data:${mime};base64,${Buffer.from(buf).toString("base64")}`;
  }
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

async function generateViaHuggingFaceSpacePool(
  effectivePrompt: string,
  width: number,
  height: number,
  steps: number,
  seed: number
): Promise<string | null> {
  const safeSeed = Math.max(0, Math.min(2147483647, Math.floor(Math.abs(seed))));

  const spaceConfigs: Array<{ url: string; data: unknown[] }> = [
    {
      url: "https://black-forest-labs-flux-1-schnell.hf.space",
      data: [effectivePrompt, safeSeed, false, width, height, steps],
    },
    {
      url: "https://multimodalart-flux-1-merged.hf.space",
      data: [effectivePrompt, safeSeed, false, width, height, 3.5, 6],
    },
    {
      url: "https://stabilityai-stable-diffusion-3-5-large-turbo.hf.space",
      data: [
        effectivePrompt,
        STRICT_NEGATIVE_TEXT_PROMPT,
        safeSeed,
        false,
        width,
        height,
        0,
        4,
      ],
    },
  ];

  for (const space of spaceConfigs) {
    try {
      const callRes = await fetch(`${space.url}/gradio_api/call/infer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(18000),
        body: JSON.stringify({ data: space.data }),
      });
      if (!callRes.ok) continue;

      const callJson = (await callRes.json()) as { event_id?: string };
      if (!callJson?.event_id) continue;

      const sseRes = await fetch(
        `${space.url}/gradio_api/call/infer/${callJson.event_id}`,
        {
          signal: AbortSignal.timeout(32000),
        }
      );
      if (!sseRes.ok) continue;

      const sseText = await sseRes.text();
      if (/event:\s*error/i.test(sseText)) continue;

      let imageUrl = "";
      const lines = sseText.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        if (/^event:\s*complete/i.test(lines[i])) {
          const dataLine = lines
            .slice(i + 1)
            .find((l) => l.startsWith("data:"));
          if (dataLine) {
            try {
              const parsed = JSON.parse(dataLine.replace(/^data:\s*/, ""));
              const first = Array.isArray(parsed) ? parsed[0] : null;
              if (first?.url && typeof first.url === "string") {
                imageUrl = first.url;
              } else if (first?.path && typeof first.path === "string") {
                imageUrl = `${space.url}/gradio_api/file=${first.path}`;
              }
            } catch {
              // fallback to regex below
            }
          }
        }
      }

      if (!imageUrl) {
        const match = sseText.match(/"url"\s*:\s*"(https:\/\/[^"]+)"/);
        if (match?.[1]) imageUrl = match[1];
      }

      if (!imageUrl) continue;

      const imgRes = await fetch(imageUrl, {
        signal: AbortSignal.timeout(15000),
      });
      if (!imgRes.ok) continue;

      const blob = await imgRes.blob();
      const jpegUri = await blobToJpegDataUri(blob);
      if (jpegUri) return jpegUri;
    } catch {
      // Fail over seamlessly to next independent HF Space
    }
  }

  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function buildLessonImageCacheKey(
  subject: string,
  titleOrPrompt: string,
  style: BlinkshotStyleSlug = "storybook"
): string {
  const norm = `${subject}|${titleOrPrompt}|${style}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .slice(0, 96);
  return norm;
}

export function getCachedLessonIllustration(cacheKey: string): string | null {
  if (!cacheKey || typeof window === "undefined" || !window.localStorage) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(BLINKSHOT_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Array<{ key: string; dataUri: string }>;
    if (!Array.isArray(parsed)) return null;
    const hit = parsed.find((entry) => entry.key === cacheKey);
    return hit?.dataUri && hit.dataUri.startsWith("data:image/") ? hit.dataUri : null;
  } catch {
    return null;
  }
}

export function setCachedLessonIllustration(cacheKey: string, dataUri: string): void {
  if (!cacheKey || !dataUri || typeof window === "undefined" || !window.localStorage) {
    return;
  }
  try {
    const raw = window.localStorage.getItem(BLINKSHOT_CACHE_STORAGE_KEY);
    const existing: Array<{ key: string; dataUri: string }> = raw
      ? JSON.parse(raw)
      : [];
    const next = [
      { key: cacheKey, dataUri },
      ...(Array.isArray(existing) ? existing.filter((e) => e.key !== cacheKey) : []),
    ];
    for (let limit = BLINKSHOT_CACHE_MAX_ENTRIES; limit >= 1; limit--) {
      try {
        window.localStorage.setItem(
          BLINKSHOT_CACHE_STORAGE_KEY,
          JSON.stringify(next.slice(0, limit))
        );
        return;
      } catch {
        // Evict oldest cached images if localStorage quota is tight
      }
    }
  } catch {
    // Ignore storage unavailability
  }
}

async function generateViaAiHorde(
  effectivePrompt: string,
  seed: number
): Promise<string | null> {
  // Never use unpinned random SD 1.5 workers (which cause blurry hallucinations).
  // Use Dreamshaper / 526Mix-Animated (5 kudos, clean 2D storybook cartoon when led by 2D style + adult negative guard).
  const candidateConfigs: Array<{
    models: string[];
    width: number;
    height: number;
    steps: number;
    cfg_scale: number;
    maxPolls: number;
  }> = [
    {
      models: ["Dreamshaper", "526Mix-Animated", "AnyLoRA", "Deliberate"],
      width: 512,
      height: 384,
      steps: 18,
      cfg_scale: 7,
      maxPolls: 5,
    },
  ];

  const hordePrompt = `${effectivePrompt} ### ${STRICT_NEGATIVE_TEXT_PROMPT}`;

  for (const cfg of candidateConfigs) {
    try {
      const startRes = await fetch("https://aihorde.net/api/v2/generate/async", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: "0000000000",
          "Client-Agent": "KathrynnLessonPlanMaker:1.0:web",
        },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          prompt: hordePrompt,
          models: cfg.models,
          params: {
            seed: String(Math.abs(Math.floor(seed))),
            width: cfg.width,
            height: cfg.height,
            steps: cfg.steps,
            cfg_scale: cfg.cfg_scale,
            n: 1,
          },
          r2: true,
        }),
      });
      if (!startRes.ok) continue;

      const startData = (await startRes.json()) as { id?: string };
      if (!startData?.id) continue;

      for (let attempt = 0; attempt < cfg.maxPolls; attempt++) {
        await sleep(3400);
        const statusRes = await fetch(
          `https://aihorde.net/api/v2/generate/status/${startData.id}`,
          {
            headers: {
              "Client-Agent": "KathrynnLessonPlanMaker:1.0:web",
            },
            signal: AbortSignal.timeout(8000),
          }
        );
        if (!statusRes.ok) continue;

        const statusData = (await statusRes.json()) as {
          done?: boolean;
          faulted?: boolean;
          wait_time?: number;
          queue_position?: number;
          generations?: Array<{ img?: string }>;
        };

        if (statusData.faulted) break;
        if (
          typeof statusData.wait_time === "number" &&
          statusData.wait_time > 90 &&
          typeof statusData.queue_position === "number" &&
          statusData.queue_position > 80
        ) {
          // Public queue is heavily backed up (~5+ min); hand off immediately instead of stalling the user
          break;
        }
        if (statusData.done && statusData.generations?.[0]?.img) {
          const imgField = statusData.generations[0].img;
          if (imgField.startsWith("http")) {
            const r = await fetch(imgField, {
              signal: AbortSignal.timeout(15000),
            });
            if (!r.ok) break;
            return await blobToJpegDataUri(await r.blob());
          } else {
            const binary =
              typeof atob !== "undefined"
                ? atob(imgField)
                : Buffer.from(imgField, "base64").toString("binary");
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) {
              bytes[i] = binary.charCodeAt(i);
            }
            const blob = new Blob([bytes], { type: "image/webp" });
            return await blobToJpegDataUri(blob);
          }
        }
      }
    } catch {
      // Try next curated Horde config
    }
  }

  return null;
}

async function generateViaSubnpFlux(
  effectivePrompt: string
): Promise<string | null> {
  for (const model of ["flux", "turbo"] as const) {
    try {
      const res = await fetch("https://subnp.com/api/free/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(14000),
        body: JSON.stringify({
          model,
          prompt: effectivePrompt,
        }),
      });
      if (!res.ok) continue;
      const sseText = await res.text();
      const urlMatch = sseText.match(/https?:\/\/[^"\s\\]+/);
      if (!urlMatch?.[0]) continue;
      const imgRes = await fetch(urlMatch[0], {
        signal: AbortSignal.timeout(12000),
      });
      if (!imgRes.ok) continue;
      const uri = await blobToJpegDataUri(await imgRes.blob());
      if (uri) return uri;
    } catch {
      // try next zero-GPU mirror model
    }
  }
  return null;
}

function sanitizeWordlessSvg(raw: string): string | null {
  if (!raw) return null;
  const fenced = raw.match(/```(?:svg|xml|html)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1] || raw;
  const match = candidate.match(/<svg[\s\S]*<\/svg>/i);
  if (!match) return null;
  let svg = match[0]
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/<text[\s\S]*?<\/text>/gi, "")
    .replace(/<tspan[\s\S]*?<\/tspan>/gi, "")
    .replace(/<text[^>]*\/>/gi, "");

  if (!/viewBox\s*=/i.test(svg)) {
    svg = svg.replace(/<svg/i, '<svg viewBox="0 0 1024 768"');
  }
  if (!/xmlns\s*=/i.test(svg)) {
    svg = svg.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return svg;
}

async function generateGeminiStorybookVectorFallback(
  effectivePrompt: string,
  customGeminiKey?: string,
  seed = 1
): Promise<string | null> {
  const envKey =
    typeof process !== "undefined"
      ? process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.GEMINI_API_KEY
      : undefined;
  const apiKey = (customGeminiKey || envKey || getInternalGeminiKey() || "").trim();
  if (!apiKey) return null;

  const palettes = [
    "warm morning sunlight gold (#FEF3C7), soft sky blue (#BAE6FD), sage green (#86EFAC), coral (#FB7185)",
    "soft pastel peach (#FFEDD5), meadow mint (#D1FAE5), sky blue (#E0F2FE), sunny amber (#FBBF24)",
    "warm lavender sky (#EDE9FE), cream glow (#FFFBEB), leaf green (#4ADE80), warm terracotta (#F97316)",
  ];
  const paletteChoice = palettes[Math.abs(seed) % palettes.length];

  const prompt = `Create a warm, expressive, layered 2D children's storybook SVG illustration (viewBox="0 0 1024 768") depicting this exact scene:
${effectivePrompt}

Design requirements:
- Palette accents: ${paletteChoice}
- Use rich linearGradient/radialGradient backgrounds, soft layered scenery (sunbeams, rounded clouds/trees or sunlit classroom/home furniture), and 2 to 3 expressive Filipino children with round smiling faces, joyful eyes, natural proportional arms/hands, and lesson-specific props.
- STRICTLY NO <text>, NO <tspan>, NO letters, NO numbers, NO signs, NO captions anywhere inside the SVG.
- Variation seed #${seed}: compose an appealing storybook framing.
- Output ONLY valid <svg viewBox="0 0 1024 768" xmlns="http://www.w3.org/2000/svg">...</svg> code.`;

  for (const model of GEMINI_SCENE_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(16000),
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.55,
              maxOutputTokens: 3200,
            },
          }),
        }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const rawText = (data?.candidates?.[0]?.content?.parts || [])
        .map((p: { text?: string }) => p.text || "")
        .join("");
      const cleanSvg = sanitizeWordlessSvg(rawText);
      if (!cleanSvg || cleanSvg.length < 300) continue;

      if (typeof document !== "undefined" && typeof Blob !== "undefined") {
        const svgBlob = new Blob([cleanSvg], { type: "image/svg+xml;charset=utf-8" });
        const jpegUri = await blobToJpegDataUri(svgBlob);
        if (jpegUri && jpegUri.startsWith("data:image/jpeg")) {
          return jpegUri;
        }
      }

      if (typeof Buffer !== "undefined") {
        return `data:image/svg+xml;base64,${Buffer.from(cleanSvg, "utf8").toString("base64")}`;
      }
      return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(cleanSvg)))}`;
    } catch {
      // try next Gemini model
    }
  }

  return null;
}

export async function generateBlinkshotImage(
  input: BlinkshotGenerationRequest
): Promise<string | null> {
  const payload = buildBlinkshotPayload(input);
  const styleSlug: BlinkshotStyleSlug =
    input.style && BLINKSHOT_STYLE_PROMPTS[input.style]
      ? input.style
      : "storybook";
  const cacheKey = buildLessonImageCacheKey("global", payload.effectivePrompt, styleSlug);
  const inflightKey =
    typeof input.seed === "number" ? `${cacheKey}_s${input.seed}` : cacheKey;

  if (typeof input.seed !== "number") {
    const cached = getCachedLessonIllustration(cacheKey);
    if (cached) return cached;
  }

  const existingInflight = inflightGenerationMap.get(inflightKey);
  if (existingInflight) {
    return existingInflight;
  }

  const workPromise = (async () => {
    // 1. Primary 3-Space Keyless Hugging Face Pool (FLUX.1-schnell -> FLUX.1-merged -> SD 3.5 Turbo)
    const hfResult = await generateViaHuggingFaceSpacePool(
      payload.effectivePrompt,
      payload.width,
      payload.height,
      payload.steps,
      payload.seed
    );
    if (hfResult) {
      setCachedLessonIllustration(cacheKey, hfResult);
      return hfResult;
    }

    // 2. Independent ZeroGPU-Free FLUX Mirror
    const subnpResult = await generateViaSubnpFlux(payload.effectivePrompt);
    if (subnpResult) {
      setCachedLessonIllustration(cacheKey, subnpResult);
      return subnpResult;
    }

    // 3. Curated Clean Backup: Fast Dreamshaper / 526Mix-Animated on AI Horde
    const hordeResult = await generateViaAiHorde(
      payload.effectivePrompt,
      payload.seed
    );
    if (hordeResult) {
      setCachedLessonIllustration(cacheKey, hordeResult);
      return hordeResult;
    }

    // 4. Guaranteed Built-In Fallback: Gemini Wordless Storybook Illustrator (never leaves RVE blank)
    const vectorResult = await generateGeminiStorybookVectorFallback(
      payload.effectivePrompt,
      input.apiKey,
      payload.seed
    );
    if (vectorResult) {
      return vectorResult;
    }

    return null;
  })();

  inflightGenerationMap.set(inflightKey, workPromise);
  try {
    return await workPromise;
  } finally {
    inflightGenerationMap.delete(inflightKey);
  }
}
