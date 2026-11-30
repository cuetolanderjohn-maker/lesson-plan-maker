import type { LessonPlan } from "./types";
import { getInternalGeminiKey } from "./sampleData";

/**
 * Real-time Lesson & Story Image Generator powered by Google Gemini Image Generation
 * (reusing the app's single built-in/configured Gemini API key — no second key needed).
 */

export const BLINKSHOT_PRIMARY_MODEL = "gemini-2.5-flash-image" as const;
export const BLINKSHOT_FALLBACK_MODELS = [
  "gemini-2.5-flash-image",
  "gemini-2.0-flash-exp-image-generation",
] as const;
export const GEMINI_IMAGEN_FALLBACK_MODEL = "imagen-3.0-generate-002" as const;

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
    "Create a warm, expressive children's picture-book illustration for Grade 1 learners with rich painted textures, natural lighting, joyful expressions, and zero text or watermarks.",
  watercolor:
    "Produce a delicate, painterly image emulating fluid watercolor strokes and soft gradients. Blend gentle hues and handcrafted brushwork with zero text.",
  vibrant:
    "Generate an energetic, eye-popping educational illustration with bold, cheerful hues, clear focal subjects, and vivid contrasts with zero text.",
  cinematic:
    "Compose a visually stunning realistic frame with warm natural lighting, rich environmental detail, and clear storytelling focus with zero text.",
  minimal:
    "Generate a simple, clean educational composition with clear shapes, uncluttered background, and subtle color accents with zero text.",
  "pop-art":
    "Create an image in a bold, playful comic-book flair using bright primary colors and clean outlines suitable for young learners, with zero text.",
  retro:
    "Design a charming mid-century children's book scene with warm nostalgic color palettes and tactile paper textures, with zero text.",
  fantasy:
    "Illustrate a whimsical, imaginative scene filled with wonder, vibrant colors, and rich storytelling detail for young children, with zero text.",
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

  const hasStory = /\b(story|stories|fable|tale|parable|character|characters|plot|myth|legend)\b/i.test(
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
    return plan.blinkshotPrompt.trim();
  }
  const ctx = extractBlinkshotLessonContext(plan);
  if (ctx.hasStory) {
    return `Grade 1 children's story scene for "${ctx.storyTitle}": ${ctx.storyExcerpt}. Expressive characters, authentic Philippine setting, clear visual storytelling, no text, no letters`;
  }
  return `Grade 1 educational scene for ${ctx.subject} lesson "${ctx.title}": ${ctx.contextSummary}. Clear focal subject, warm natural lighting, authentic details, no text, no letters`;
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
  const effectivePrompt = `${input.prompt.trim()}. ${BLINKSHOT_STYLE_PROMPTS[styleSlug]}`;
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

export async function generateBlinkshotImage(
  input: BlinkshotGenerationRequest
): Promise<string | null> {
  const envKey =
    typeof process !== "undefined"
      ? process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.GEMINI_API_KEY
      : undefined;
  const apiKey = (input.apiKey || envKey || getInternalGeminiKey() || "").trim();
  if (!apiKey) {
    return null;
  }

  const payload = buildBlinkshotPayload(input);

  // 1. Try Gemini native multimodal image generation models
  for (const model of BLINKSHOT_FALLBACK_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(25000),
          body: JSON.stringify({
            contents: [{ parts: [{ text: payload.effectivePrompt }] }],
            generationConfig: {
              responseModalities: ["TEXT", "IMAGE"],
            },
          }),
        }
      );

      if (!res.ok) continue;
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find(
        (p: {
          inlineData?: { data?: string; mimeType?: string };
          inline_data?: { data?: string; mime_type?: string };
        }) => p.inlineData?.data || p.inline_data?.data
      );
      const b64 = imgPart?.inlineData?.data || imgPart?.inline_data?.data;
      if (b64 && typeof b64 === "string" && b64.length > 100) {
        const mime =
          imgPart?.inlineData?.mimeType ||
          imgPart?.inline_data?.mime_type ||
          "image/png";
        return `data:${mime};base64,${b64}`;
      }
    } catch {
      // try next Gemini image model
    }
  }

  // 2. Fallback to Imagen 3 predict endpoint on the same Gemini API key
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_IMAGEN_FALLBACK_MODEL}:predict?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(25000),
        body: JSON.stringify({
          instances: [{ prompt: payload.effectivePrompt }],
          parameters: {
            sampleCount: 1,
            aspectRatio: "4:3",
          },
        }),
      }
    );
    if (res.ok) {
      const data = await res.json();
      const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
      if (b64 && typeof b64 === "string" && b64.length > 100) {
        const mime = data?.predictions?.[0]?.mimeType || "image/png";
        return `data:${mime};base64,${b64}`;
      }
    }
  } catch {
    // rate-limited or unavailable
  }

  return null;
}
