import type { LessonPlan } from "./types";

/**
 * Keyless Real-Time Lesson & Story Image Generator
 * Primary: Black Forest Labs FLUX.1-schnell (Hugging Face Gradio Space — zero API key, ~4.5s, 1024x768)
 * Automatic Backup: AI Horde Community Cluster (anonymous key "0000000000" — zero API key)
 * Automatically converts WebP outputs to standard JPEG data URIs for 100% Word (.docx) & PowerPoint (.pptx) compatibility.
 */

export const BLINKSHOT_PRIMARY_MODEL =
  "black-forest-labs/FLUX.1-schnell" as const;

export const HF_FLUX_SPACE_URLS = [
  "https://black-forest-labs-flux-1-schnell.hf.space",
] as const;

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

  // Node.js / non-DOM fallback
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

async function generateViaHuggingFaceFluxSpace(
  effectivePrompt: string,
  width: number,
  height: number,
  steps: number,
  seed: number
): Promise<string | null> {
  const safeSeed = Math.max(0, Math.min(2147483647, Math.floor(Math.abs(seed))));

  for (const spaceUrl of HF_FLUX_SPACE_URLS) {
    try {
      const callRes = await fetch(`${spaceUrl}/gradio_api/call/infer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          data: [effectivePrompt, safeSeed, false, width, height, steps],
        }),
      });
      if (!callRes.ok) continue;

      const callJson = (await callRes.json()) as { event_id?: string };
      if (!callJson?.event_id) continue;

      const sseRes = await fetch(
        `${spaceUrl}/gradio_api/call/infer/${callJson.event_id}`,
        {
          signal: AbortSignal.timeout(35000),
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
                imageUrl = `${spaceUrl}/gradio_api/file=${first.path}`;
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
      // Try backup engine
    }
  }

  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateViaAiHorde(
  effectivePrompt: string
): Promise<string | null> {
  try {
    const startRes = await fetch("https://aihorde.net/api/v2/generate/async", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: "0000000000",
        "Client-Agent": "KathrynnLessonPlanMaker:1.0:web",
      },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        prompt: effectivePrompt,
        params: {
          width: 640,
          height: 512,
          steps: 20,
          n: 1,
        },
        r2: true,
      }),
    });
    if (!startRes.ok) return null;

    const startData = (await startRes.json()) as { id?: string };
    if (!startData?.id) return null;

    for (let attempt = 0; attempt < 14; attempt++) {
      await sleep(2500);
      const statusRes = await fetch(
        `https://aihorde.net/api/v2/generate/status/${startData.id}`,
        {
          headers: {
            "Client-Agent": "KathrynnLessonPlanMaker:1.0:web",
          },
          signal: AbortSignal.timeout(10000),
        }
      );
      if (!statusRes.ok) continue;

      const statusData = (await statusRes.json()) as {
        done?: boolean;
        faulted?: boolean;
        generations?: Array<{ img?: string }>;
      };

      if (statusData.faulted) return null;
      if (statusData.done && statusData.generations?.[0]?.img) {
        const imgField = statusData.generations[0].img;
        if (imgField.startsWith("http")) {
          const r = await fetch(imgField, {
            signal: AbortSignal.timeout(15000),
          });
          if (!r.ok) return null;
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
    // AI Horde unavailable
  }

  return null;
}

export async function generateBlinkshotImage(
  input: BlinkshotGenerationRequest
): Promise<string | null> {
  const payload = buildBlinkshotPayload(input);

  // 1. Primary: Free Keyless FLUX.1-schnell via Hugging Face Space (~4.5s)
  const hfResult = await generateViaHuggingFaceFluxSpace(
    payload.effectivePrompt,
    payload.width,
    payload.height,
    payload.steps,
    payload.seed
  );
  if (hfResult) return hfResult;

  // 2. Automatic Backup: Free Keyless AI Horde Community Cluster
  const hordeResult = await generateViaAiHorde(payload.effectivePrompt);
  if (hordeResult) return hordeResult;

  return null;
}
