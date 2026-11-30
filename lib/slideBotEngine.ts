import PptxGenJS from "pptxgenjs";
import JSZip from "jszip";
import { jsPDF } from "jspdf";
import { saveAs } from "file-saver";
import type { LessonPlan, TeacherProfile } from "./types";
import { LCCP_CREST_BASE64 } from "./schoolLogos";
import { getInternalGeminiKey } from "./sampleData";
import { extractBlinkshotLessonContext } from "./blinkshotGenerator";

export type SlideBotStage =
  | "input"
  | "outline"
  | "style"
  | "generate"
  | "complete";

export type LogoPosition =
  | "top-right"
  | "top-left"
  | "bottom-right"
  | "bottom-left"
  | "none";

export type PageNumberPosition =
  | "bottom-center"
  | "bottom-right"
  | "bottom-left"
  | "none";

export interface SlideBotColorScheme {
  id: string;
  name: string;
  colors: string[];
  background: string;
  primary: string;
  secondary: string;
  accent: string;
  textPrimary: string;
  textSecondary: string;
  cardBg: string;
}

export interface SlideBotFontScheme {
  id: string;
  name: string;
  titleFont: string;
  bodyFont: string;
  sizes: {
    mainTitle: number;
    pageTitle: number;
    body: number;
    caption: number;
  };
}

export interface SlideBotStylePreset {
  id: string;
  name: string;
  colorScheme: string;
  fontScheme: string;
  description: string;
  tags: string[];
  principles: string;
}

export interface TemplateAnalysis {
  colors: {
    background: string;
    primary: string;
    secondary: string;
    accent: string;
    text_primary: string;
    text_secondary: string;
  };
  fonts: {
    title_style: string;
    title_size: string;
    body_style: string;
    body_size: string;
  };
  layout: {
    title_position: string;
    content_area: string;
    has_header: boolean;
    has_footer: boolean;
    has_sidebar: boolean;
  };
  background: {
    type: string;
    description: string;
    has_decorations: boolean;
    decoration_description: string;
  };
  style_summary: string;
}

export interface PageMaterial {
  id: string;
  type: "image" | "table";
  filename: string;
  description: string;
  dataUri?: string;
  tableText?: string;
}

export interface SlideBotOutlinePage {
  page: number;
  theme: string;
  title: string;
  content: string;
  integrations?: Array<{ label: string; text: string; bgColor: string }>;
}

export type SlideLayoutKind =
  | "cover"
  | "split-visual"
  | "grid-cards"
  | "steps-flow"
  | "integration-matrix"
  | "quiz-cards"
  | "summary-card";

export interface SlideBotDesignPage {
  page: number;
  theme: string;
  title: string;
  bullets: string[];
  layoutKind: SlideLayoutKind;
  designConcept: string;
  prompt: string;
  integrations?: Array<{ label: string; text: string; bgColor: string }>;
}

export interface SlideBotGeneratedSlide {
  page: number;
  theme: string;
  title: string;
  imageDataUri: string;
  source: "gemini-image" | "slidebot-canvas";
  timestamp: number;
}

export interface SlideBotSettings {
  stylePreset: string;
  designPrinciples: string;
  contentRichness: "rich" | "simple" | "default";
  quality: "fast" | "high";
  colorSchemeId: string;
  useCustomColors: boolean;
  customColors: {
    background: string;
    primary: string;
    secondary: string;
    accent: string;
    textPrimary: string;
  };
  fontSchemeId: string;
  logoDataUri: string | null;
  logoPosition: LogoPosition;
  pageNumberPosition: PageNumberPosition;
  templateDataUri: string | null;
  templateAnalysis: TemplateAnalysis | null;
}

export const SLIDEBOT_COLOR_SCHEMES: Record<string, SlideBotColorScheme> = {
  storybook: {
    id: "storybook",
    name: "Storybook Warmth",
    colors: ["#D97706", "#2E7D32", "#0284C7", "#FFFDF7"],
    background: "#FFFDF7",
    primary: "#D97706",
    secondary: "#2E7D32",
    accent: "#0284C7",
    textPrimary: "#1E293B",
    textSecondary: "#475569",
    cardBg: "#FFFFFF",
  },
  science: {
    id: "science",
    name: "Science Explorer",
    colors: ["#059669", "#0284C7", "#F59E0B", "#F0FDF4"],
    background: "#F0FDF4",
    primary: "#059669",
    secondary: "#0284C7",
    accent: "#F59E0B",
    textPrimary: "#0F172A",
    textSecondary: "#334155",
    cardBg: "#FFFFFF",
  },
  ceibs: {
    id: "ceibs",
    name: "Royal Navy & Gold",
    colors: ["#1C2662", "#DAA050", "#BC2424", "#F8FAFC"],
    background: "#F8FAFC",
    primary: "#1C2662",
    secondary: "#DAA050",
    accent: "#BC2424",
    textPrimary: "#0F172A",
    textSecondary: "#475569",
    cardBg: "#FFFFFF",
  },
  lccp: {
    id: "lccp",
    name: "LCCP Institutional",
    colors: ["#7F1D1D", "#B45309", "#15803D", "#FAF9F6"],
    background: "#FAF9F6",
    primary: "#7F1D1D",
    secondary: "#B45309",
    accent: "#15803D",
    textPrimary: "#1C1917",
    textSecondary: "#57534E",
    cardBg: "#FFFFFF",
  },
  tech: {
    id: "tech",
    name: "Modern Ocean Blue",
    colors: ["#0066CC", "#003366", "#06B6D4", "#F8FAFC"],
    background: "#F8FAFC",
    primary: "#0066CC",
    secondary: "#003366",
    accent: "#06B6D4",
    textPrimary: "#0F172A",
    textSecondary: "#475569",
    cardBg: "#FFFFFF",
  },
  purple: {
    id: "purple",
    name: "Creative Lavender",
    colors: ["#5B21B6", "#7C3AED", "#EC4899", "#FAF5FF"],
    background: "#FAF5FF",
    primary: "#5B21B6",
    secondary: "#7C3AED",
    accent: "#EC4899",
    textPrimary: "#1E1B4B",
    textSecondary: "#4C1D95",
    cardBg: "#FFFFFF",
  },
};

export const SLIDEBOT_FONT_SCHEMES: Record<string, SlideBotFontScheme> = {
  classroom: {
    id: "classroom",
    name: "Classroom Clear (Arial)",
    titleFont: "Arial",
    bodyFont: "Arial",
    sizes: { mainTitle: 44, pageTitle: 30, body: 22, caption: 16 },
  },
  modern: {
    id: "modern",
    name: "Modern Clean (Calibri)",
    titleFont: "Calibri",
    bodyFont: "Calibri",
    sizes: { mainTitle: 44, pageTitle: 30, body: 22, caption: 16 },
  },
  classic: {
    id: "classic",
    name: "Editorial Classic (Georgia + Arial)",
    titleFont: "Georgia",
    bodyFont: "Arial",
    sizes: { mainTitle: 42, pageTitle: 28, body: 22, caption: 16 },
  },
};

export const SLIDEBOT_STYLE_PRESETS: Record<string, SlideBotStylePreset> = {
  storybook: {
    id: "storybook",
    name: "Storybook Classroom",
    colorScheme: "storybook",
    fontScheme: "classroom",
    description: "Warm cream background, rounded visual cards, large Kinder 2 & Grade 1 typography",
    tags: ["Warm Cream", "Kid-Friendly", "22pt+ Readability"],
    principles: `- Overall style: Warm elementary storybook presentation with soft cream canvas
- Clear visual hierarchy with rounded cards, numbered badges, and generous whitespace
- Large readable sans-serif text (minimum 22pt body, 30-44pt titles)
- Strictly hide quiz/activity answers on student slides
- Zero clutter or filler labels`,
  },
  science: {
    id: "science",
    name: "Science Discovery",
    colorScheme: "science",
    fontScheme: "classroom",
    description: "Fresh emerald & sky blue discovery layout with structured observation cards",
    tags: ["Discovery", "Visual Diagrams", "Color-Coded Values"],
    principles: `- Overall style: Bright elementary Science discovery deck on soft mint-white canvas
- Structured observation steps, inquiry questions, and clear visual diagrams
- Preserve color-coded integration cards (Laudato Si, Justice & Peace, GAD, LCCP-Care)
- Strictly hide quiz/activity answers on student slides`,
  },
  business: {
    id: "business",
    name: "Academic Minimal",
    colorScheme: "ceibs",
    fontScheme: "modern",
    description: "SlideBot's signature clean white canvas with structured SmartArt-style card frames",
    tags: ["Clean White", "Structured Cards", "High Contrast"],
    principles: `- Overall style: Clean academic minimal style on crisp white background
- Content-first hierarchy using structured SmartArt-style boxes and numbered lists
- Balanced navy and warm gold accents without heavy color blocks
- Strictly hide quiz/activity answers on student slides`,
  },
  custom: {
    id: "custom",
    name: "Custom / Master Template",
    colorScheme: "lccp",
    fontScheme: "classroom",
    description: "Customize design rules or upload your own slide template image for AI style cloning",
    tags: ["Custom Rules", "Template Cloning"],
    principles: `- Follow the selected color palette, LCCP institutional identity, or uploaded Master Template image strictly
- Keep slide text concise (max 5 short points per slide) with 22pt+ classroom readability
- Strictly hide quiz/activity answers on student slides`,
  },
};

const GEMINI_TEXT_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.1-flash-lite",
  "gemini-3-flash-preview",
  "gemini-flash-latest",
];

const GEMINI_IMAGE_MODELS = [
  "gemini-3-pro-image-preview",
  "gemini-2.5-flash-image",
  "gemini-3.1-flash-image-preview",
];

function resolveApiKey(customKey?: string): string {
  const envKey =
    typeof process !== "undefined"
      ? process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.GEMINI_API_KEY
      : undefined;
  return (customKey || envKey || getInternalGeminiKey()).trim();
}

export function stripAnswerHints(text: string): string {
  return text
    .replace(/\(\s*(?:answer|ans|sagot|tamang sagot)\s*[:\-][^)]*\)/gi, "")
    .replace(/\s*[-–—]\s*(?:answer|ans|sagot|tamang sagot)\s*[:\-].*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanLine(text: string, maxLen = 150): string {
  const cleaned = text
    .replace(/^[\-\*•\d]+[\.\)]\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  return cleaned.slice(0, maxLen - 1).trim() + "…";
}

function parseJsonBlock<T>(raw: string): T | null {
  if (!raw) return null;
  try {
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced && fenced[1]) {
      return JSON.parse(fenced[1].trim()) as T;
    }
    const firstBrace = raw.indexOf("{");
    const lastBrace = raw.lastIndexOf("}");
    const firstBracket = raw.indexOf("[");
    const lastBracket = raw.lastIndexOf("]");
    if (
      firstBrace !== -1 &&
      lastBrace > firstBrace &&
      (firstBracket === -1 || firstBrace < firstBracket)
    ) {
      return JSON.parse(raw.slice(firstBrace, lastBrace + 1)) as T;
    }
    if (firstBracket !== -1 && lastBracket > firstBracket) {
      return JSON.parse(raw.slice(firstBracket, lastBracket + 1)) as T;
    }
  } catch {
    return null;
  }
  return null;
}

async function callGeminiText(
  prompt: string,
  apiKey: string,
  inlineImage?: { mimeType: string; base64: string }
): Promise<string | null> {
  if (!apiKey) return null;
  const parts: Array<Record<string, unknown>> = [{ text: prompt }];
  if (inlineImage) {
    parts.push({
      inline_data: {
        mime_type: inlineImage.mimeType,
        data: inlineImage.base64,
      },
    });
  }

  for (const model of GEMINI_TEXT_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(15000),
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.4,
            },
          }),
        }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const textParts = (data?.candidates?.[0]?.content?.parts || [])
        .map((p: { text?: string }) => p.text || "")
        .join("");
      if (textParts.trim()) return textParts.trim();
    } catch {
      // try next model
    }
  }
  return null;
}

export function getDefaultPresetForPlan(plan: LessonPlan): string {
  if (plan.templateType === "matatag") return "storybook";
  const subj = (plan.subject || "").toLowerCase();
  if (subj.includes("science")) return "science";
  if (subj.includes("math") || subj.includes("rve")) return "business";
  return "storybook";
}

export function getEffectiveColorScheme(
  settings: SlideBotSettings
): SlideBotColorScheme {
  if (settings.templateAnalysis?.colors) {
    const c = settings.templateAnalysis.colors;
    return {
      id: "template-analyzed",
      name: "Master Template Palette",
      colors: [c.primary, c.secondary, c.accent, c.background],
      background: c.background || "#FFFFFF",
      primary: c.primary || "#1E3A8A",
      secondary: c.secondary || "#D97706",
      accent: c.accent || "#059669",
      textPrimary: c.text_primary || "#0F172A",
      textSecondary: c.text_secondary || "#475569",
      cardBg: "#FFFFFF",
    };
  }
  if (settings.useCustomColors) {
    const c = settings.customColors;
    return {
      id: "custom",
      name: "Custom Palette",
      colors: [c.primary, c.secondary, c.accent, c.background],
      background: c.background,
      primary: c.primary,
      secondary: c.secondary,
      accent: c.accent,
      textPrimary: c.textPrimary,
      textSecondary: "#475569",
      cardBg: "#FFFFFF",
    };
  }
  return (
    SLIDEBOT_COLOR_SCHEMES[settings.colorSchemeId] ||
    SLIDEBOT_COLOR_SCHEMES.storybook
  );
}

/**
 * Port of SlideBot-AI's `analyze_template_design`:
 * Extracts exact hex palette, typography, layout, and background rules from an uploaded template slide image.
 */
export async function analyzeTemplateDesign(
  imageDataUri: string,
  customApiKey?: string
): Promise<TemplateAnalysis | null> {
  const match = imageDataUri.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) return null;
  const [, mimeType, base64] = match;
  const apiKey = resolveApiKey(customApiKey);

  const prompt = `You are an expert presentation template analyst.
Analyze the attached slide template image and return ONLY valid JSON with this exact schema:
{
  "colors": {
    "background": "#FFFFFF",
    "primary": "#1E3A8A",
    "secondary": "#D97706",
    "accent": "#059669",
    "text_primary": "#0F172A",
    "text_secondary": "#475569"
  },
  "fonts": {
    "title_style": "Bold rounded sans-serif",
    "title_size": "42pt",
    "body_style": "Clean regular sans-serif",
    "body_size": "22pt"
  },
  "layout": {
    "title_position": "Top-left with accent pill",
    "content_area": "Centered rounded cards",
    "has_header": true,
    "has_footer": false,
    "has_sidebar": false
  },
  "background": {
    "type": "illustrated/pastel/solid",
    "description": "Concise description of background",
    "has_decorations": true,
    "decoration_description": "Corner illustrations or borders"
  },
  "style_summary": "One-sentence summary of the overall slide template style"
}`;

  const raw = await callGeminiText(prompt, apiKey, { mimeType, base64 });
  if (!raw) return null;
  return parseJsonBlock<TemplateAnalysis>(raw);
}

/**
 * Instant Lesson Plan -> SlideBot 10-Slide Classroom Standard Outline Mapper
 * Focused strictly on lesson context, story (when present), guide questions, and classroom activities.
 */
export function buildInitialLessonOutline(
  plan: LessonPlan,
  _profile?: TeacherProfile,
  targetPageCount?: number
): SlideBotOutlinePage[] {
  const isFilipino = plan.templateType === "matatag";
  const ctx = extractBlinkshotLessonContext(plan);
  let pages: SlideBotOutlinePage[] = [];

  if (isFilipino) {
    const title = plan.subjectMatter.paksa || "Aralin sa Filipino";
    const wika = plan.subjectMatter.wika?.trim() || "";
    const grade = plan.gradeSection || "Grade 1";
    const allSteps = (plan.procedures?.discussion?.steps || [])
      .map((s) => cleanLine(s, 135))
      .filter(Boolean);
    const guideQs = (plan.procedures?.discussion?.guideQuestions || [])
      .map((q) => cleanLine(q, 130))
      .filter(Boolean);
    const deepeningQs = (plan.procedures?.discussion?.deepening || [])
      .map((q) => cleanLine(q, 130))
      .filter(Boolean);
    const summaryLines = (plan.procedures?.summary || "")
      .split("\n")
      .map((l) => cleanLine(l, 135))
      .filter(Boolean);
    const formativeLines = (plan.assessment?.formative || "")
      .split("\n")
      .map((l) => cleanLine(stripAnswerHints(l), 130))
      .filter(Boolean);
    const summativeLines = (plan.assessment?.summativeItems || [])
      .map((item) => cleanLine(stripAnswerHints(item), 130))
      .filter(Boolean);
    const motivationLines = (plan.procedures?.motivation || "")
      .split("\n")
      .map((l) => cleanLine(l, 125))
      .filter(Boolean)
      .slice(0, 4);

    const coverContent = [
      `Asignatura: Filipino • ${grade}`,
      wika ? `Kasanayang Pangwika: ${cleanLine(wika, 110)}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const objectivesContent =
      (plan.objectives || [])
        .filter(Boolean)
        .slice(0, 4)
        .map((o) => cleanLine(o, 130))
        .join("\n") || `Mauunawaan ang aralin tungkol sa ${title}.`;

    const warmUpContent =
      motivationLines.join("\n") || `Pagmasdan ang larawan tungkol sa ${title}.`;

    const activity1Content =
      formativeLines.slice(0, 4).join("\n") ||
      allSteps.slice(-2).join("\n") ||
      `Gawain sa klase tungkol sa ${wika || title}.`;

    const summativeTitleLine = plan.assessment?.summativeInstruction
      ? cleanLine(plan.assessment.summativeInstruction.split("\n")[0], 85)
      : "Ikalawang Gawain: Subukan Natin!";

    const activity2Content =
      summativeLines.slice(0, 5).join("\n") ||
      `Sagutan ang pagsasanay tungkol sa ${wika || title}.`;

    const wrapUpContent =
      [
        ...summaryLines.slice(0, 3),
        plan.assignment ? `Takdang-Aralin: ${cleanLine(plan.assignment, 125)}` : "",
      ]
        .filter(Boolean)
        .join("\n") || `Balik-aralan ang ${title} sa bahay.`;

    if (ctx.hasStory) {
      const storySteps = allSteps.filter((s) =>
        /\b(kuwento|kwento|tauhan|pahina|babasahin|binasa|lider|siso)\b/i.test(s)
      );
      const conceptSteps = allSteps.filter(
        (s) => !storySteps.includes(s)
      );

      const storyPart1Lines = [
        ...(storySteps.length > 0 ? storySteps.slice(0, 2) : allSteps.slice(0, 2)),
        ...(plan.illustrationPanels || [])
          .slice(0, 2)
          .map((p) => cleanLine(p, 125)),
      ]
        .filter(Boolean)
        .slice(0, 4);

      const storyPart2Lines = [
        ...storySteps.slice(2, 4),
        ...(guideQs.slice(0, 2)),
        plan.learningCompetencies
          ? cleanLine(plan.learningCompetencies, 135)
          : "",
      ]
        .filter(Boolean)
        .slice(0, 4);

      const contextLines = [
        ...(conceptSteps.length > 0 ? conceptSteps : allSteps.slice(1)),
        ...summaryLines.slice(0, 2),
      ]
        .filter(Boolean)
        .slice(0, 4);

      pages = [
        {
          page: 1,
          theme: "Pabalat ng Aralin",
          title,
          content: coverContent,
        },
        {
          page: 2,
          theme: "Mga Layunin",
          title: "Mga Layunin sa Pagkatuto",
          content: objectivesContent,
        },
        {
          page: 3,
          theme: "Pagganyak",
          title: "Simulan at Pag-isipan Natin!",
          content: warmUpContent,
        },
        {
          page: 4,
          theme: "Unang Bahagi ng Kuwento",
          title: `Kuwento: ${title}`,
          content:
            storyPart1Lines.join("\n") ||
            `Basahin at unawain ang simula at mga tauhan sa kuwentong "${title}".`,
        },
        {
          page: 5,
          theme: "Ikalawang Bahagi ng Kuwento",
          title: "Mahahalagang Pangyayari sa Kuwento",
          content:
            storyPart2Lines.join("\n") ||
            `Talakayin ang mahahalagang pangyayari at aral mula sa kuwentong "${title}".`,
        },
        {
          page: 6,
          theme: "Pagtalakay ng Aralin",
          title: wika ? cleanLine(wika, 85) : "Mahahalagang Konsepto ng Aralin",
          content:
            contextLines.join("\n") ||
            `Pag-aralan ang wastong paggamit ng mga konsepto sa ${title}.`,
        },
        {
          page: 7,
          theme: "Gabay na Tanong",
          title: "Pag-usapan at Sagutin Natin!",
          content:
            [...guideQs, ...deepeningQs].slice(0, 5).join("\n") ||
            `Ano ang mahalagang natutuhan natin mula sa "${title}"?`,
        },
        {
          page: 8,
          theme: "Gawain 1: Pinatnubayang Pagsasanay",
          title: "Unang Gawain sa Klase",
          content: activity1Content,
        },
        {
          page: 9,
          theme: "Gawain 2: Pagsasanay",
          title: summativeTitleLine,
          content: activity2Content,
        },
        {
          page: 10,
          theme: "Paglalahat at Takdang-Aralin",
          title: "Tandaan at Gawin sa Bahay",
          content: wrapUpContent,
        },
      ];
    } else {
      const half = Math.max(1, Math.ceil(allSteps.length / 2));
      const concept1 = allSteps.slice(0, half);
      const concept2 = [
        ...allSteps.slice(half),
        ...summaryLines.slice(0, 2),
      ].slice(0, 4);
      const deepeningContent = [
        ...deepeningQs,
        ...summaryLines.slice(0, 3),
      ]
        .filter(Boolean)
        .slice(0, 4);

      pages = [
        {
          page: 1,
          theme: "Pabalat ng Aralin",
          title,
          content: coverContent,
        },
        {
          page: 2,
          theme: "Mga Layunin",
          title: "Mga Layunin sa Pagkatuto",
          content: objectivesContent,
        },
        {
          page: 3,
          theme: "Pagganyak",
          title: "Simulan at Pag-isipan Natin!",
          content: warmUpContent,
        },
        {
          page: 4,
          theme: "Konsepto ng Aralin 1",
          title: `Pagkilala sa Paksa: ${title}`,
          content:
            concept1.join("\n") ||
            `Talakayin ang unang bahagi ng aralin tungkol sa ${title}.`,
        },
        {
          page: 5,
          theme: "Konsepto ng Aralin 2",
          title: wika ? cleanLine(wika, 85) : "Paliwanag at Mga Halimbawa",
          content:
            concept2.join("\n") ||
            `Pag-aralan ang mga halimbawa para sa ${title}.`,
        },
        {
          page: 6,
          theme: "Pagpapalalim at Halimbawa",
          title: "Paggamit sa Pang-araw-araw na Buhay",
          content:
            deepeningContent.join("\n") ||
            `Magbigay ng sariling pangungusap o halimbawa tungkol sa ${title}.`,
        },
        {
          page: 7,
          theme: "Gabay na Tanong",
          title: "Pag-usapan at Sagutin Natin!",
          content:
            guideQs.slice(0, 5).join("\n") ||
            `Paano natin magagamit nang wasto ang natutuhan sa ${title}?`,
        },
        {
          page: 8,
          theme: "Gawain 1: Pinatnubayang Pagsasanay",
          title: "Unang Gawain sa Klase",
          content: activity1Content,
        },
        {
          page: 9,
          theme: "Gawain 2: Pagsasanay",
          title: summativeTitleLine,
          content: activity2Content,
        },
        {
          page: 10,
          theme: "Paglalahat at Takdang-Aralin",
          title: "Tandaan at Gawin sa Bahay",
          content: wrapUpContent,
        },
      ];
    }
  } else {
    const title =
      plan.subjectMatter?.lesson ||
      plan.adidse?.lessonTitle ||
      `${plan.subject} Lesson`;
    const grade = plan.gradeLevel || "Kinder 2";
    const strategies = plan.procedures?.learningStrategies || [];

    const rawMotivationLines = (plan.procedures?.motivation || "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const warmUpLines: string[] = [];
    const motivationQuestions: string[] = [];
    let inGuideSection = false;
    for (const line of rawMotivationLines) {
      if (/^guide questions?\s*:?/i.test(line)) {
        inGuideSection = true;
        continue;
      }
      if (inGuideSection || /\?$/.test(line)) {
        motivationQuestions.push(cleanLine(line, 130));
      } else {
        warmUpLines.push(cleanLine(line, 125));
      }
    }

    const questionLines: string[] = [];
    for (const s of strategies) {
      for (const q of s.questions || []) {
        if (q.trim()) questionLines.push(cleanLine(q, 130));
      }
    }
    for (const mq of motivationQuestions) {
      if (!questionLines.includes(mq)) questionLines.push(mq);
    }
    for (const med of plan.adidse?.meditatio || []) {
      const cm = cleanLine(med, 130);
      if (cm && !questionLines.includes(cm)) questionLines.push(cm);
    }

    const strategyBlocks = strategies.map((s) => ({
      title: s.title ? cleanLine(s.title, 75) : "",
      line:
        s.title && s.instructions
          ? cleanLine(`${s.title}: ${s.instructions}`, 135)
          : cleanLine(s.instructions || s.title || "", 135),
      instructions: cleanLine(s.instructions || "", 135),
    }));

    const assessmentItems = (
      plan.assessment?.length ? plan.assessment : plan.adidse?.evaluation || []
    )
      .map((item) => cleanLine(stripAnswerHints(item), 130))
      .filter(Boolean);

    const coverContent = `Subject: ${plan.subject} • ${grade}`;

    const objectivesContent =
      (plan.objectives || [])
        .filter(Boolean)
        .slice(0, 4)
        .map((o) => cleanLine(o, 130))
        .join("\n") || `Explore and understand ${title}.`;

    const warmUpContent =
      (warmUpLines.length > 0 ? warmUpLines : rawMotivationLines.map((l) => cleanLine(l, 125)))
        .slice(0, 4)
        .join("\n") || `Observe and explore ${title}.`;

    const guidedActivityLines = [
      ...strategyBlocks
        .map((b) => stripAnswerHints(b.instructions || b.line))
        .filter(Boolean)
        .slice(0, 2),
      ...(assessmentItems.length > 2 ? [assessmentItems[0]] : []),
    ]
      .filter(Boolean)
      .slice(0, 4);

    const wrapUpContent =
      [
        plan.closure ? cleanLine(plan.closure, 135) : "",
        ...(plan.adidse?.synthesis || []).slice(0, 2).map((s) => cleanLine(s, 130)),
        plan.assignment ? `Take-Home Task: ${cleanLine(plan.assignment, 125)}` : "",
      ]
        .filter(Boolean)
        .slice(0, 4)
        .join("\n") || `Review ${title} at home with your family.`;

    if (ctx.hasStory) {
      const storyPart1 = [
        plan.adidse?.lectio ? cleanLine(plan.adidse.lectio, 135) : "",
        strategyBlocks[0]?.instructions || "",
        ...(plan.illustrationPanels || [])
          .slice(0, 2)
          .map((p) => cleanLine(p, 125)),
      ]
        .filter(Boolean)
        .slice(0, 4);

      const storyPart2 = [
        plan.adidse?.oratio ? cleanLine(plan.adidse.oratio, 135) : "",
        strategyBlocks[1]?.instructions || "",
        plan.adidse?.inputDeepening
          ? cleanLine(plan.adidse.inputDeepening, 135)
          : "",
      ]
        .filter(Boolean)
        .slice(0, 4);

      const lessonContextLines = [
        plan.adidse?.furtherDiscussion
          ? cleanLine(plan.adidse.furtherDiscussion, 135)
          : "",
        plan.learningCompetencies
          ? cleanLine(plan.learningCompetencies, 135)
          : "",
        ...strategyBlocks.map((b) => b.line),
      ]
        .filter(Boolean)
        .slice(0, 4);

      pages = [
        {
          page: 1,
          theme: "Lesson Cover",
          title,
          content: coverContent,
        },
        {
          page: 2,
          theme: "Learning Objectives",
          title: "What We Will Learn Today",
          content: objectivesContent,
        },
        {
          page: 3,
          theme: "Warm-Up",
          title: "Look and Wonder!",
          content: warmUpContent,
        },
        {
          page: 4,
          theme: "Story Part 1",
          title: `Story Time: ${title}`,
          content:
            storyPart1.join("\n") ||
            `Introduce the characters and beginning of the story in ${title}.`,
        },
        {
          page: 5,
          theme: "Story Part 2",
          title: "Key Events & Meaning of the Story",
          content:
            storyPart2.join("\n") ||
            `Discuss what happened in the story and the lesson we learn from ${title}.`,
        },
        {
          page: 6,
          theme: "Lesson Context",
          title: "Understanding the Lesson",
          content:
            lessonContextLines.join("\n") ||
            `Connect the story to our key classroom concepts in ${title}.`,
        },
        {
          page: 7,
          theme: "Guide Questions",
          title: "Let's Talk Together!",
          content:
            questionLines.slice(0, 5).join("\n") ||
            `Who are the characters in ${title}, and how can we apply what we learned?`,
        },
        {
          page: 8,
          theme: "Classroom Activity 1",
          title: "Guided Class Activity",
          content:
            guidedActivityLines.join("\n") ||
            `Participate in our guided group activity about ${title}.`,
        },
        {
          page: 9,
          theme: "Classroom Activity 2",
          title: "Practice & Seatwork",
          content:
            assessmentItems.slice(0, 5).join("\n") ||
            `Complete the practice activity on ${title}.`,
        },
        {
          page: 10,
          theme: "Wrap-Up & Assignment",
          title: "Remember & Practice at Home",
          content: wrapUpContent,
        },
      ];
    } else {
      const concept1Lines = [
        strategyBlocks[0]?.instructions || strategyBlocks[0]?.line || "",
        plan.learningCompetencies
          ? cleanLine(plan.learningCompetencies, 135)
          : "",
      ]
        .filter(Boolean)
        .slice(0, 4);

      const concept2Lines = [
        strategyBlocks[1]?.instructions || strategyBlocks[1]?.line || "",
        ...(plan.objectives || []).slice(0, 2).map((o) => cleanLine(o, 130)),
      ]
        .filter(Boolean)
        .slice(0, 4);

      const deepeningLines = [
        strategyBlocks[2]?.instructions || strategyBlocks[2]?.line || "",
        plan.closure ? cleanLine(plan.closure, 135) : "",
      ]
        .filter(Boolean)
        .slice(0, 4);

      pages = [
        {
          page: 1,
          theme: "Lesson Cover",
          title,
          content: coverContent,
        },
        {
          page: 2,
          theme: "Learning Objectives",
          title: "What We Will Learn Today",
          content: objectivesContent,
        },
        {
          page: 3,
          theme: "Warm-Up",
          title: "Look and Wonder!",
          content: warmUpContent,
        },
        {
          page: 4,
          theme: "Lesson Context: Concept 1",
          title: strategyBlocks[0]?.title || `Exploring ${title}`,
          content:
            concept1Lines.join("\n") ||
            `Explore the main concept and examples of ${title}.`,
        },
        {
          page: 5,
          theme: "Lesson Context: Concept 2",
          title: strategyBlocks[1]?.title || "Demonstration & Key Ideas",
          content:
            concept2Lines.join("\n") ||
            `Practice identifying and demonstrating key ideas in ${title}.`,
        },
        {
          page: 6,
          theme: "Deepening & Examples",
          title: strategyBlocks[2]?.title || "Real-Life Application",
          content:
            deepeningLines.join("\n") ||
            `Apply what we learned about ${title} to everyday classroom situations.`,
        },
        {
          page: 7,
          theme: "Guide Questions",
          title: "Let's Think & Share!",
          content:
            questionLines.slice(0, 5).join("\n") ||
            `What did we observe about ${title}?\nHow do we practice this every day?`,
        },
        {
          page: 8,
          theme: "Classroom Activity 1",
          title: "Guided Class Activity",
          content:
            guidedActivityLines.join("\n") ||
            `Join our hands-on class activity for ${title}.`,
        },
        {
          page: 9,
          theme: "Classroom Activity 2",
          title: "Individual Practice",
          content:
            assessmentItems.slice(0, 5).join("\n") ||
            `Complete our classroom worksheet on ${title}.`,
        },
        {
          page: 10,
          theme: "Wrap-Up & Assignment",
          title: "Wrap-Up & Take-Home Task",
          content: wrapUpContent,
        },
      ];
    }
  }

  if (targetPageCount && targetPageCount > 0 && targetPageCount < pages.length) {
    return pages
      .slice(0, targetPageCount)
      .map((p, idx) => ({ ...p, page: idx + 1 }));
  }
  return pages;
}

/**
 * Port of SlideBot-AI's `OUTLINE_PROMPT_TEMPLATE` & `REFINE_OUTLINE_PROMPT`
 */
export async function refineOutlineWithAI(
  currentOutline: SlideBotOutlinePage[],
  feedback: string,
  plan: LessonPlan,
  pageCount?: number,
  customApiKey?: string
): Promise<SlideBotOutlinePage[]> {
  const apiKey = resolveApiKey(customApiKey);
  const isFilipino = plan.templateType === "matatag";
  const ctx = extractBlinkshotLessonContext(plan);
  const langRule = isFilipino
    ? "Write all slide themes, titles, and content in clear, age-appropriate Filipino for Kinder 2 / Grade 1."
    : "Write all slide themes, titles, and content in clear, age-appropriate English for Kinder 2 / Grade 1.";

  const countInstruction = pageCount
    ? `Target slide count: strictly ${pageCount} pages.`
    : `Maintain the 10-slide classroom standard (${currentOutline.length} pages) unless the teacher explicitly asks for a different slide count.`;

  const storyRule = ctx.hasStory
    ? "Because a story exists in this lesson plan, ensure the story scenes and events remain included in the slides."
    : "Focus strictly on the lesson context, concepts, guide questions, and classroom activities.";

  const prompt = `You are SlideBot AI, an expert Kinder 2 & Grade 1 classroom presentation architect.
Update the presentation outline below based on the teacher's feedback.
STRICT RULES:
- ${langRule}
- ${countInstruction}
- ${storyRule}
- Focus strictly on the context and activities within the lesson; do NOT add unnecessary school boilerplate or off-topic filler.
- ZERO emojis anywhere.
- NEVER reveal answers on quiz/activity slides.
- Keep bullet lines concise (max 4-5 lines per slide, separated by \\n).
- Return ONLY valid JSON matching: {"pages":[{"page":1,"theme":"...","title":"...","content":"line 1\\nline 2"}]}

Current Outline:
${JSON.stringify(
  currentOutline.map(({ page, theme, title, content }) => ({
    page,
    theme,
    title,
    content,
  }))
)}

Teacher Feedback / Instructions:
${feedback}`;

  const raw = await callGeminiText(prompt, apiKey);
  const parsed = raw
    ? parseJsonBlock<{ pages: SlideBotOutlinePage[] }>(raw)
    : null;
  if (!parsed?.pages || !Array.isArray(parsed.pages) || parsed.pages.length === 0) {
    return currentOutline;
  }

  return parsed.pages.map((p, idx) => {
    const prev = currentOutline[idx];
    const isQuiz = /quiz|activity|practice|gawain|pagsasanay|pagtataya/i.test(
      `${p.theme} ${p.title}`
    );
    const cleanedContent = String(p.content || "")
      .split("\n")
      .map((line) => (isQuiz ? stripAnswerHints(line) : line.trim()))
      .filter(Boolean)
      .join("\n");
    return {
      page: idx + 1,
      theme: cleanLine(String(p.theme || prev?.theme || `Slide ${idx + 1}`), 60),
      title: cleanLine(String(p.title || prev?.title || `Slide ${idx + 1}`), 90),
      content: cleanedContent || prev?.content || "",
      integrations: prev?.integrations,
    };
  });
}

function inferLayoutKind(
  page: SlideBotOutlinePage,
  index: number,
  total: number
): SlideLayoutKind {
  if (index === 0) return "cover";
  if (page.integrations && page.integrations.length > 0) {
    return "integration-matrix";
  }
  const combined = `${page.theme} ${page.title}`.toLowerCase();
  if (
    /motivation|pagganyak|warm-up|wonder|picture|larawan|unang bahagi ng kuwento|story part 1|story time/.test(
      combined
    )
  ) {
    return "split-visual";
  }
  if (/quiz|activity|practice|gawain|pagsasanay|subukan|seatwork/.test(combined)) {
    return "quiz-cards";
  }
  if (index === total - 1 || /homework|assignment|takdang|wrap-up|tandaan/.test(combined)) {
    return "summary-card";
  }
  if (/objective|layunin|question|tanong/.test(combined)) {
    return "steps-flow";
  }
  return "grid-cards";
}

/**
 * Port of SlideBot-AI's `STYLE_GENERATION_PROMPT` & `REFINE_STYLE_PROMPT`:
 * Generates per-page visual layout concepts and detailed Gemini slide image prompts.
 */
export async function generateStyleDesignPlan(
  outline: SlideBotOutlinePage[],
  settings: SlideBotSettings,
  plan: LessonPlan,
  feedback?: string,
  customApiKey?: string
): Promise<SlideBotDesignPage[]> {
  const scheme = getEffectiveColorScheme(settings);
  const font =
    SLIDEBOT_FONT_SCHEMES[settings.fontSchemeId] ||
    SLIDEBOT_FONT_SCHEMES.classroom;

  const basePages: SlideBotDesignPage[] = outline.map((o, idx) => {
    const layoutKind = inferLayoutKind(o, idx, outline.length);
    const bullets = o.content
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 5);

    const designConcept =
      layoutKind === "cover"
        ? `Widescreen 16:9 title cover on ${scheme.background} with ${scheme.primary} header ribbon, LCCP crest badge, and bold ${font.titleFont} typography.`
        : layoutKind === "split-visual"
        ? `Two-column split discovery layout: structured prompt card on the left and framed lesson illustration on the right.`
        : layoutKind === "integration-matrix"
        ? `2x2 color-coded values integration grid (#93C37D Laudato Si, #A34500 Justice & Peace, #B4A6D5 GAD, #FF9900 LCCP-Care) beneath a summary banner.`
        : layoutKind === "quiz-cards"
        ? `Interactive classroom activity cards with numbered badges in ${scheme.primary} (student-safe: answers hidden).`
        : `Clean structured card layout on ${scheme.background} using ${scheme.primary} & ${scheme.secondary} accents with 22pt+ ${font.bodyFont} text.`;

    const prompt = `16:9 classroom presentation slide design. Background: ${scheme.background}, primary accent: ${scheme.primary}, secondary accent: ${scheme.secondary}. Slide header badge: "${o.theme}". Main title: "${o.title}". Key points: ${bullets.join("; ")}. Style: ${settings.designPrinciples.replace(/\s+/g, " ").slice(0, 220)}. Crisp, clean vector cards, warm educational aesthetics, no clutter.`;

    return {
      page: o.page,
      theme: o.theme,
      title: o.title,
      bullets,
      layoutKind,
      designConcept,
      prompt,
      integrations: o.integrations,
    };
  });

  if (!feedback?.trim()) {
    return basePages;
  }

  const apiKey = resolveApiKey(customApiKey);
  const aiPrompt = `You are SlideBot AI's visual presentation director.
Refine the per-page visual design concepts and slide prompts based on the teacher's style feedback.
Palette: background ${scheme.background}, primary ${scheme.primary}, secondary ${scheme.secondary}.
Return ONLY valid JSON: {"pages":[{"page":1,"designConcept":"...","prompt":"..."}]}

Current Design Plan:
${JSON.stringify(
  basePages.map((p) => ({
    page: p.page,
    theme: p.theme,
    title: p.title,
    designConcept: p.designConcept,
    prompt: p.prompt,
  }))
)}

Teacher Style Feedback:
${feedback}
(${plan.templateType === "matatag" ? "Filipino lesson" : plan.subject})`;

  const raw = await callGeminiText(aiPrompt, apiKey);
  const parsed = raw
    ? parseJsonBlock<{
        pages: Array<{ page: number; designConcept?: string; prompt?: string }>;
      }>(raw)
    : null;

  if (!parsed?.pages) return basePages;
  return basePages.map((bp) => {
    const m = parsed.pages.find((x) => x.page === bp.page);
    if (!m) return bp;
    return {
      ...bp,
      designConcept: m.designConcept || bp.designConcept,
      prompt: m.prompt || bp.prompt,
    };
  });
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [text];
}

function loadBrowserImage(src: string): Promise<HTMLImageElement | null> {
  if (typeof window === "undefined" || typeof Image === "undefined" || !src) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = setTimeout(() => resolve(null), 5000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * High-Resolution 1920x1080 16:9 Slide Renderer (JPEG 85% compression matching SlideBot-AI 2.0).
 * Supports custom/LCCP logos, uploaded Master Template backgrounds, lesson illustrations,
 * per-page image/table materials, and Kat's 4 color-coded integration cards.
 */
async function renderHighResCanvasSlide(
  designPage: SlideBotDesignPage,
  totalSlides: number,
  settings: SlideBotSettings,
  planIllustrationUri?: string,
  materials: PageMaterial[] = []
): Promise<string> {
  const width = settings.quality === "high" ? 1920 : 1600;
  const height = Math.round((width * 9) / 16);
  const scale = width / 1920;

  // Node.js test environment fallback (returns a valid SVG data URI)
  if (typeof document === "undefined") {
    const scheme = getEffectiveColorScheme(settings);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 1920 1080"><rect width="1920" height="1080" fill="${scheme.background}"/><rect width="1920" height="24" fill="${scheme.primary}"/><text x="100" y="180" font-family="Arial" font-size="56" font-weight="bold" fill="${scheme.textPrimary}">${designPage.title.replace(/[<>&"]/g, "")}</text></svg>`;
    return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.save();
  ctx.scale(scale, scale);

  const scheme = getEffectiveColorScheme(settings);
  const font =
    SLIDEBOT_FONT_SCHEMES[settings.fontSchemeId] ||
    SLIDEBOT_FONT_SCHEMES.classroom;

  // 1. Canvas Background (or Master Template Reference Background wash)
  ctx.fillStyle = scheme.background;
  ctx.fillRect(0, 0, 1920, 1080);

  if (settings.templateDataUri) {
    const tplImg = await loadBrowserImage(settings.templateDataUri);
    if (tplImg) {
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.drawImage(tplImg, 0, 0, 1920, 1080);
      ctx.restore();
    }
  }

  // Subtle decorative ambient corner shapes
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = scheme.primary;
  ctx.beginPath();
  ctx.arc(1840, 1020, 260, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = scheme.secondary;
  ctx.beginPath();
  ctx.arc(80, 1040, 180, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Top Accent Bar
  ctx.fillStyle = scheme.primary;
  ctx.fillRect(0, 0, 1920, 22);

  // 2. Logo Placement (Custom Logo or Official LCCP Crest)
  if (settings.logoPosition !== "none") {
    const logoSrc =
      settings.logoDataUri || `data:image/png;base64,${LCCP_CREST_BASE64}`;
    const logoImg = await loadBrowserImage(logoSrc);
    if (logoImg) {
      const lw = designPage.layoutKind === "cover" ? 136 : 92;
      const lh = lw;
      let lx = 1920 - lw - 68;
      let ly = 54;
      if (settings.logoPosition === "top-left") {
        lx = 68;
        ly = 48;
      } else if (settings.logoPosition === "bottom-right") {
        lx = 1920 - lw - 68;
        ly = 1080 - lh - 48;
      } else if (settings.logoPosition === "bottom-left") {
        lx = 68;
        ly = 1080 - lh - 48;
      }
      ctx.drawImage(logoImg, lx, ly, lw, lh);
    }
  }

  const imageMaterial = materials.find((m) => m.type === "image" && m.dataUri);
  const tableMaterial = materials.find((m) => m.type === "table" && m.tableText);

  // 3. Layout Rendering
  if (designPage.layoutKind === "cover") {
    // Cover Pill Badge
    ctx.font = `bold 28px ${font.bodyFont}`;
    const badgeW = Math.min(800, ctx.measureText(designPage.theme).width + 72);
    ctx.fillStyle = scheme.primary;
    drawRoundedRect(ctx, 120, 210, badgeW, 64, 32);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.textBaseline = "middle";
    ctx.fillText(designPage.theme, 156, 242);

    // Main Lesson Title
    ctx.fillStyle = scheme.textPrimary;
    ctx.font = `bold 72px ${font.titleFont}`;
    ctx.textBaseline = "top";
    const titleLines = wrapCanvasLines(ctx, designPage.title, 1520).slice(0, 3);
    let ty = 315;
    for (const line of titleLines) {
      ctx.fillText(line, 120, ty);
      ty += 88;
    }

    // Secondary Accent Bar
    ctx.fillStyle = scheme.secondary;
    drawRoundedRect(ctx, 120, ty + 24, 280, 12, 6);
    ctx.fill();

    // Cover Metadata Card
    const metaY = ty + 72;
    ctx.fillStyle = scheme.cardBg;
    ctx.strokeStyle = `${scheme.primary}35`;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 120, metaY, 1220, 250, 26);
    ctx.fill();
    ctx.stroke();

    ctx.font = `600 32px ${font.bodyFont}`;
    ctx.fillStyle = scheme.textSecondary;
    let my = metaY + 38;
    for (const b of designPage.bullets.slice(0, 4)) {
      ctx.fillText(b, 160, my);
      my += 48;
    }
  } else {
    // Content Slide Header
    const headerLeft = settings.logoPosition === "top-left" ? 185 : 96;
    ctx.font = `bold 24px ${font.bodyFont}`;
    const pillW = Math.min(640, ctx.measureText(designPage.theme).width + 56);
    ctx.fillStyle = scheme.primary;
    drawRoundedRect(ctx, headerLeft, 56, pillW, 50, 25);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.textBaseline = "middle";
    ctx.fillText(designPage.theme, headerLeft + 28, 81);

    ctx.fillStyle = scheme.textPrimary;
    ctx.font = `bold 48px ${font.titleFont}`;
    ctx.textBaseline = "top";
    const maxTitleW = settings.logoPosition === "top-right" ? 1560 : 1700;
    const hLines = wrapCanvasLines(ctx, designPage.title, maxTitleW).slice(0, 2);
    let hy = 124;
    for (const hl of hLines) {
      ctx.fillText(hl, headerLeft, hy);
      hy += 56;
    }

    const contentTop = Math.max(248, hy + 22);
    const contentHeight = 1080 - contentTop - 88;

    const visualUri =
      imageMaterial?.dataUri ||
      (designPage.layoutKind === "split-visual" ? planIllustrationUri : undefined);
    const visualImg = visualUri ? await loadBrowserImage(visualUri) : null;

    if (visualImg) {
      // Split Two-Column Layout (Bullets Left + Framed Visual Right)
      ctx.fillStyle = scheme.cardBg;
      ctx.strokeStyle = `${scheme.primary}40`;
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, 96, contentTop, 830, contentHeight, 28);
      ctx.fill();
      ctx.stroke();

      let by = contentTop + 44;
      designPage.bullets.slice(0, 5).forEach((b, idx) => {
        ctx.fillStyle = scheme.primary;
        ctx.beginPath();
        ctx.arc(148, by + 20, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `bold 22px ${font.bodyFont}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(idx + 1), 148, by + 21);
        ctx.textAlign = "left";

        ctx.fillStyle = scheme.textPrimary;
        ctx.font = `500 30px ${font.bodyFont}`;
        ctx.textBaseline = "top";
        const wrapped = wrapCanvasLines(ctx, b, 700).slice(0, 3);
        for (const wl of wrapped) {
          ctx.fillText(wl, 188, by);
          by += 40;
        }
        by += 26;
      });

      // Right Visual Card
      ctx.fillStyle = scheme.cardBg;
      ctx.strokeStyle = scheme.primary;
      ctx.lineWidth = 4;
      drawRoundedRect(ctx, 964, contentTop, 860, contentHeight, 28);
      ctx.fill();
      ctx.stroke();

      const pad = 24;
      const boxW = 860 - pad * 2;
      const boxH = contentHeight - pad * 2;
      const imgRatio = visualImg.width / Math.max(1, visualImg.height);
      const boxRatio = boxW / boxH;
      let dw = boxW;
      let dh = boxH;
      if (imgRatio > boxRatio) {
        dh = boxW / imgRatio;
      } else {
        dw = boxH * imgRatio;
      }
      const dx = 964 + pad + (boxW - dw) / 2;
      const dy = contentTop + pad + (boxH - dh) / 2;
      ctx.drawImage(visualImg, dx, dy, dw, dh);
    } else if (
      designPage.layoutKind === "integration-matrix" &&
      designPage.integrations &&
      designPage.integrations.length > 0
    ) {
      let matrixTop = contentTop;
      if (designPage.bullets[0] && !designPage.bullets[0].includes("Laudato Si:")) {
        ctx.fillStyle = scheme.cardBg;
        ctx.strokeStyle = `${scheme.primary}45`;
        ctx.lineWidth = 3;
        drawRoundedRect(ctx, 96, matrixTop, 1728, 120, 22);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = scheme.textPrimary;
        ctx.font = `italic 600 29px ${font.bodyFont}`;
        ctx.textBaseline = "top";
        const vLines = wrapCanvasLines(ctx, designPage.bullets[0], 1640).slice(0, 2);
        let vy = matrixTop + 26;
        for (const vl of vLines) {
          ctx.fillText(vl, 136, vy);
          vy += 36;
        }
        matrixTop += 144;
      }

      const cardW = 846;
      const cardH = Math.floor((1080 - matrixTop - 96 - 28) / 2);
      designPage.integrations.slice(0, 4).forEach((item, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = 96 + col * (cardW + 36);
        const cy = matrixTop + row * (cardH + 28);

        ctx.fillStyle = item.bgColor;
        ctx.strokeStyle = "#0F172A";
        ctx.lineWidth = 2.5;
        drawRoundedRect(ctx, cx, cy, cardW, cardH, 22);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#0F172A";
        ctx.font = `bold 30px ${font.titleFont}`;
        ctx.textBaseline = "top";
        ctx.fillText(item.label, cx + 32, cy + 26);

        ctx.font = `500 26px ${font.bodyFont}`;
        const ilines = wrapCanvasLines(ctx, item.text, cardW - 64).slice(0, 4);
        let iy = cy + 74;
        for (const il of ilines) {
          ctx.fillText(il, cx + 32, iy);
          iy += 35;
        }
      });
    } else if (tableMaterial?.tableText) {
      // Embedded Table Material Slide (Ported from SlideBot-AI 2.0 Table Material Embedding)
      const rows = tableMaterial.tableText
        .split("\n")
        .map((r) => r.trim())
        .filter(Boolean)
        .slice(0, 7)
        .map((r) =>
          r.includes("\t")
            ? r.split("\t")
            : r.includes("|")
            ? r
                .split("|")
                .map((c) => c.trim())
                .filter(Boolean)
            : r.split(",").map((c) => c.trim())
        );

      const cols = Math.max(1, ...rows.map((r) => r.length));
      const colW = Math.floor(1728 / cols);
      const rowH = Math.min(96, Math.floor(contentHeight / Math.max(1, rows.length)));

      rows.forEach((r, rIdx) => {
        const ry = contentTop + rIdx * rowH;
        ctx.fillStyle =
          rIdx === 0
            ? scheme.primary
            : rIdx % 2 === 1
            ? "#FFFFFF"
            : `${scheme.primary}10`;
        ctx.fillRect(96, ry, 1728, rowH);
        ctx.strokeStyle = "#CBD5E1";
        ctx.lineWidth = 2;
        ctx.strokeRect(96, ry, 1728, rowH);

        r.forEach((cell, cIdx) => {
          ctx.fillStyle = rIdx === 0 ? "#FFFFFF" : scheme.textPrimary;
          ctx.font = `${rIdx === 0 ? "bold" : "500"} 26px ${font.bodyFont}`;
          ctx.textBaseline = "middle";
          ctx.fillText(
            cleanLine(cell, 45),
            96 + cIdx * colW + 24,
            ry + rowH / 2
          );
        });
      });
    } else {
      // Structured Classroom Card List
      const items = designPage.bullets.slice(0, 5);
      const gap = 20;
      const cardH = Math.min(
        136,
        Math.floor((contentHeight - gap * Math.max(0, items.length - 1)) / Math.max(1, items.length))
      );

      items.forEach((item, idx) => {
        const cy = contentTop + idx * (cardH + gap);
        ctx.fillStyle = scheme.cardBg;
        ctx.strokeStyle = `${scheme.primary}38`;
        ctx.lineWidth = 2.5;
        drawRoundedRect(ctx, 96, cy, 1728, cardH, 20);
        ctx.fill();
        ctx.stroke();

        // Left accent strip on each card
        ctx.fillStyle = idx % 2 === 0 ? scheme.primary : scheme.secondary;
        drawRoundedRect(ctx, 96, cy, 16, cardH, 8);
        ctx.fill();

        // Number circle
        ctx.fillStyle = idx % 2 === 0 ? scheme.primary : scheme.secondary;
        ctx.beginPath();
        ctx.arc(162, cy + cardH / 2, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `bold 24px ${font.bodyFont}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(idx + 1), 162, cy + cardH / 2 + 1);
        ctx.textAlign = "left";

        ctx.fillStyle = scheme.textPrimary;
        ctx.font = `500 31px ${font.bodyFont}`;
        const lines = wrapCanvasLines(ctx, item, 1560).slice(0, 2);
        if (lines.length === 1) {
          ctx.textBaseline = "middle";
          ctx.fillText(lines[0], 212, cy + cardH / 2);
        } else {
          ctx.textBaseline = "top";
          ctx.fillText(lines[0], 212, cy + Math.max(16, (cardH - 74) / 2));
          ctx.fillText(lines[1], 212, cy + Math.max(16, (cardH - 74) / 2) + 38);
        }
      });
    }
  }

  // 4. Page Number Control (SlideBot-AI Layout Setting)
  if (settings.pageNumberPosition !== "none") {
    ctx.fillStyle = scheme.textSecondary;
    ctx.font = `600 22px ${font.bodyFont}`;
    ctx.textBaseline = "bottom";
    const label = `${designPage.page} / ${totalSlides}`;
    if (settings.pageNumberPosition === "bottom-center") {
      ctx.textAlign = "center";
      ctx.fillText(label, 960, 1054);
    } else if (settings.pageNumberPosition === "bottom-right") {
      ctx.textAlign = "right";
      ctx.fillText(label, 1840, 1054);
    } else {
      ctx.textAlign = "left";
      ctx.fillText(label, 80, 1054);
    }
    ctx.textAlign = "left";
  }

  ctx.restore();
  return canvas.toDataURL("image/jpeg", 0.88);
}

/**
 * Port of SlideBot-AI's `generate_ppt_image`:
 * Attempts multimodal Gemini 16:9 slide generation first (passing Master Template & Logo inline_data),
 * and seamlessly falls back to the High-Res 1920x1080 SlideBot Canvas Renderer if rate-limited or offline.
 */
export async function generateSlideBotSlideImage(
  designPage: SlideBotDesignPage,
  totalSlides: number,
  settings: SlideBotSettings,
  planIllustrationUri?: string,
  materials: PageMaterial[] = [],
  customApiKey?: string
): Promise<SlideBotGeneratedSlide> {
  const apiKey = resolveApiKey(customApiKey);

  // If user provided their own Gemini key (or Master Template image), attempt Gemini Multimodal Slide Image API first
  if (customApiKey && customApiKey.trim().length > 10) {
    const parts: Array<Record<string, unknown>> = [
      {
        text: `${designPage.prompt}\n\nSTRICT RULES: 16:9 widescreen presentation slide. Title: "${designPage.title}". Points: ${designPage.bullets.join(" | ")}. High legibility, zero gibberish text.`,
      },
    ];

    if (settings.templateDataUri) {
      const m = settings.templateDataUri.match(
        /^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/
      );
      if (m) {
        parts.push({ inline_data: { mime_type: m[1], data: m[2] } });
      }
    }

    for (const model of GEMINI_IMAGE_MODELS) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: AbortSignal.timeout(25000),
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: {
                responseModalities: ["TEXT", "IMAGE"],
              },
            }),
          }
        );
        if (res.ok) {
          const data = await res.json();
          const imgPart = (data?.candidates?.[0]?.content?.parts || []).find(
            (p: { inlineData?: { data?: string; mimeType?: string } }) =>
              p.inlineData?.data
          );
          if (imgPart?.inlineData?.data) {
            const mime = imgPart.inlineData.mimeType || "image/png";
            return {
              page: designPage.page,
              theme: designPage.theme,
              title: designPage.title,
              imageDataUri: `data:${mime};base64,${imgPart.inlineData.data}`,
              source: "gemini-image",
              timestamp: Date.now(),
            };
          }
        }
      } catch {
        // fallback to deterministic high-res SlideBot canvas renderer
      }
    }
  }

  const canvasUri = await renderHighResCanvasSlide(
    designPage,
    totalSlides,
    settings,
    planIllustrationUri,
    materials
  );
  return {
    page: designPage.page,
    theme: designPage.theme,
    title: designPage.title,
    imageDataUri: canvasUri,
    source: "slidebot-canvas",
    timestamp: Date.now(),
  };
}

/**
 * Port of SlideBot-AI's `REFINE_PAGE_PROMPT` (`/api/page/refine-and-regenerate`):
 * Fine-tunes a single slide's title, bullets, layout, or visual prompt without altering other slides.
 */
export async function refineSingleSlideWithAI(
  designPage: SlideBotDesignPage,
  feedback: string,
  totalSlides: number,
  settings: SlideBotSettings,
  planIllustrationUri?: string,
  materials: PageMaterial[] = [],
  customApiKey?: string
): Promise<{
  updatedDesign: SlideBotDesignPage;
  updatedSlide: SlideBotGeneratedSlide;
}> {
  const apiKey = resolveApiKey(customApiKey);
  const prompt = `You are SlideBot AI in Single-Slide Fine-Tuning Mode.
Modify ONLY what the teacher requested for Slide ${designPage.page}, keeping the rest intact.
NEVER reveal quiz answers. ZERO emojis.
Return ONLY valid JSON:
{
  "title": "...",
  "bullets": ["...", "..."],
  "layoutKind": "${designPage.layoutKind}",
  "designConcept": "...",
  "prompt": "..."
}
Valid layoutKind values: "cover", "split-visual", "grid-cards", "steps-flow", "integration-matrix", "quiz-cards", "summary-card".

Current Slide ${designPage.page}:
${JSON.stringify({
  title: designPage.title,
  bullets: designPage.bullets,
  layoutKind: designPage.layoutKind,
  designConcept: designPage.designConcept,
})}

Teacher Fine-Tuning Request:
${feedback}`;

  const raw = await callGeminiText(prompt, apiKey);
  const parsed = raw
    ? parseJsonBlock<{
        title?: string;
        bullets?: string[];
        layoutKind?: SlideLayoutKind;
        designConcept?: string;
        prompt?: string;
      }>(raw)
    : null;

  const updatedDesign: SlideBotDesignPage = {
    ...designPage,
    title: parsed?.title ? cleanLine(parsed.title, 95) : designPage.title,
    bullets:
      Array.isArray(parsed?.bullets) && parsed.bullets.length > 0
        ? parsed.bullets.slice(0, 5).map((b) => cleanLine(stripAnswerHints(String(b)), 135))
        : designPage.bullets,
    layoutKind: parsed?.layoutKind || designPage.layoutKind,
    designConcept: parsed?.designConcept || designPage.designConcept,
    prompt: parsed?.prompt || designPage.prompt,
  };

  const updatedSlide = await generateSlideBotSlideImage(
    updatedDesign,
    totalSlides,
    settings,
    planIllustrationUri,
    materials,
    customApiKey
  );

  return { updatedDesign, updatedSlide };
}

function getSafeDeckFilename(plan: LessonPlan): string {
  const raw =
    plan.templateType === "matatag"
      ? plan.subjectMatter.paksa
      : `${plan.subject}_${plan.subjectMatter.lesson}`;
  return (
    raw
      .replace(/[^a-zA-Z0-9\s\-_]/g, "")
      .trim()
      .replace(/\s+/g, "_")
      .slice(0, 55) || "SlideBot_Presentation"
  );
}

/**
 * 1. SlideBot-AI Native ZIP Package Download (`/api/download/{session_id}`)
 */
export async function downloadSlideBotZip(
  slides: SlideBotGeneratedSlide[],
  plan: LessonPlan
): Promise<void> {
  const zip = new JSZip();
  slides.forEach((s) => {
    const m = s.imageDataUri.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (m) {
      const ext = m[1].includes("png") ? "png" : "jpg";
      zip.file(`Slide_${String(s.page).padStart(2, "0")}.${ext}`, m[2], {
        base64: true,
      });
    }
  });
  const blob = await zip.generateAsync({ type: "blob" });
  saveAs(blob, `${getSafeDeckFilename(plan)}_Slides.zip`);
}

/**
 * 2. SlideBot-AI Widescreen 16:9 PDF Download (`/api/download/{session_id}/pdf`)
 */
export async function downloadSlideBotPdf(
  slides: SlideBotGeneratedSlide[],
  plan: LessonPlan
): Promise<void> {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "px",
    format: [1280, 720],
  });

  slides.forEach((s, idx) => {
    if (idx > 0) doc.addPage([1280, 720], "landscape");
    const fmt = s.imageDataUri.includes("image/png") ? "PNG" : "JPEG";
    doc.addImage(s.imageDataUri, fmt, 0, 0, 1280, 720, undefined, "FAST");
  });

  doc.save(`${getSafeDeckFilename(plan)}.pdf`);
}

/**
 * 3. Editable 16:9 PowerPoint (.pptx) Download (with editable native text boxes, cards, crest & illustrations)
 */
export async function generateSlideBotEditablePptx(
  designPages: SlideBotDesignPage[],
  settings: SlideBotSettings,
  plan: LessonPlan,
  profile?: TeacherProfile,
  allMaterials: Record<number, PageMaterial[]> = {}
): Promise<Blob | ArrayBuffer> {
  const scheme = getEffectiveColorScheme(settings);
  const font =
    SLIDEBOT_FONT_SCHEMES[settings.fontSchemeId] ||
    SLIDEBOT_FONT_SCHEMES.classroom;
  const hex = (c: string) => c.replace("#", "");

  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = profile?.teacherName || "Ms. Kathrynn Ross L. Acola";
  pptx.company = profile?.schoolName || "La Consolacion College - Pasig";
  pptx.title =
    plan.templateType === "matatag"
      ? plan.subjectMatter.paksa
      : plan.subjectMatter.lesson;

  const logoDataUri =
    settings.logoDataUri || `data:image/png;base64,${LCCP_CREST_BASE64}`;

  designPages.forEach((dp, idx) => {
    const slide = pptx.addSlide();
    slide.background = { color: hex(scheme.background) };

    if (
      settings.templateDataUri &&
      /^data:image\/(png|jpeg|jpg);base64,/i.test(settings.templateDataUri)
    ) {
      slide.addImage({
        data: settings.templateDataUri,
        x: 0,
        y: 0,
        w: 13.333,
        h: 7.5,
        transparency: 84,
      });
    }

    // Top accent bar
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.333,
      h: 0.15,
      fill: { color: hex(scheme.primary) },
      line: { type: "none" },
    });

    // Logo
    if (
      settings.logoPosition !== "none" &&
      /^data:image\/(png|jpeg|jpg);base64,/i.test(logoDataUri)
    ) {
      const size = dp.layoutKind === "cover" ? 1.1 : 0.72;
      const lx = settings.logoPosition.includes("left") ? 0.55 : 13.333 - size - 0.55;
      const ly = settings.logoPosition.includes("bottom") ? 7.5 - size - 0.35 : 0.35;
      slide.addImage({ data: logoDataUri, x: lx, y: ly, w: size, h: size });
    }

    if (dp.layoutKind === "cover") {
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.85,
        y: 1.35,
        w: 4.5,
        h: 0.5,
        fill: { color: hex(scheme.primary) },
        line: { type: "none" },
        rectRadius: 0.25,
      });
      slide.addText(dp.theme, {
        x: 0.85,
        y: 1.35,
        w: 4.5,
        h: 0.5,
        fontFace: font.bodyFont,
        fontSize: 16,
        bold: true,
        color: "FFFFFF",
        align: "center",
        valign: "middle",
      });

      slide.addText(dp.title, {
        x: 0.85,
        y: 2.05,
        w: 10.4,
        h: 2.1,
        fontFace: font.titleFont,
        fontSize: font.sizes.mainTitle,
        bold: true,
        color: hex(scheme.textPrimary),
        align: "left",
        valign: "top",
      });

      slide.addShape(pptx.ShapeType.rect, {
        x: 0.85,
        y: 4.3,
        w: 2.2,
        h: 0.09,
        fill: { color: hex(scheme.secondary) },
        line: { type: "none" },
      });

      slide.addText(
        dp.bullets.map((b) => ({
          text: b,
          options: { breakLine: true, paraSpaceAfter: 8 },
        })),
        {
          x: 0.85,
          y: 4.6,
          w: 10.5,
          h: 2.2,
          fontFace: font.bodyFont,
          fontSize: 20,
          color: hex(scheme.textSecondary),
          align: "left",
          valign: "top",
        }
      );
    } else {
      const headerX = settings.logoPosition === "top-left" ? 1.45 : 0.7;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: headerX,
        y: 0.42,
        w: 3.9,
        h: 0.44,
        fill: { color: hex(scheme.primary) },
        line: { type: "none" },
        rectRadius: 0.22,
      });
      slide.addText(dp.theme, {
        x: headerX,
        y: 0.42,
        w: 3.9,
        h: 0.44,
        fontFace: font.bodyFont,
        fontSize: 15,
        bold: true,
        color: "FFFFFF",
        align: "center",
        valign: "middle",
      });

      slide.addText(dp.title, {
        x: headerX,
        y: 0.98,
        w: 11.2,
        h: 0.82,
        fontFace: font.titleFont,
        fontSize: font.sizes.pageTitle,
        bold: true,
        color: hex(scheme.textPrimary),
        align: "left",
        valign: "top",
      });

      const mats = allMaterials[idx] || [];
      const imgMat = mats.find(
        (m) =>
          m.type === "image" &&
          m.dataUri &&
          /^data:image\/(png|jpeg|jpg);base64,/i.test(m.dataUri)
      );
      const visualUri =
        imgMat?.dataUri ||
        (dp.layoutKind === "split-visual" &&
        plan.generatedIllustrationUrl &&
        /^data:image\/(png|jpeg|jpg);base64,/i.test(plan.generatedIllustrationUrl)
          ? plan.generatedIllustrationUrl
          : undefined);

      if (visualUri) {
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.7,
          y: 1.95,
          w: 5.6,
          h: 4.9,
          fill: { color: hex(scheme.cardBg) },
          line: { color: hex(scheme.primary), pt: 1.5 },
          rectRadius: 0.14,
        });
        slide.addText(
          dp.bullets.map((b, bIdx) => ({
            text: `${bIdx + 1}. ${b}`,
            options: { breakLine: true, paraSpaceAfter: 14 },
          })),
          {
            x: 0.95,
            y: 2.2,
            w: 5.1,
            h: 4.4,
            fontFace: font.bodyFont,
            fontSize: font.sizes.body,
            color: hex(scheme.textPrimary),
            align: "left",
            valign: "top",
          }
        );

        slide.addShape(pptx.ShapeType.roundRect, {
          x: 6.6,
          y: 1.95,
          w: 6.0,
          h: 4.9,
          fill: { color: hex(scheme.cardBg) },
          line: { color: hex(scheme.primary), pt: 2 },
          rectRadius: 0.14,
        });
        slide.addImage({
          data: visualUri,
          x: 6.78,
          y: 2.12,
          w: 5.64,
          h: 4.56,
          sizing: { type: "contain", w: 5.64, h: 4.56 },
        });
      } else if (
        dp.layoutKind === "integration-matrix" &&
        dp.integrations &&
        dp.integrations.length > 0
      ) {
        dp.integrations.slice(0, 4).forEach((item, iIdx) => {
          const col = iIdx % 2;
          const row = Math.floor(iIdx / 2);
          const cx = 0.7 + col * 6.05;
          const cy = 2.0 + row * 2.4;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: cx,
            y: cy,
            w: 5.85,
            h: 2.2,
            fill: { color: hex(item.bgColor) },
            line: { color: "0F172A", pt: 1 },
            rectRadius: 0.12,
          });
          slide.addText(item.label, {
            x: cx + 0.22,
            y: cy + 0.18,
            w: 5.4,
            h: 0.42,
            fontFace: font.titleFont,
            fontSize: 19,
            bold: true,
            color: "0F172A",
            align: "left",
            valign: "top",
          });
          slide.addText(item.text, {
            x: cx + 0.22,
            y: cy + 0.68,
            w: 5.4,
            h: 1.35,
            fontFace: font.bodyFont,
            fontSize: 17,
            color: "0F172A",
            align: "left",
            valign: "top",
          });
        });
      } else {
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.7,
          y: 1.95,
          w: 11.9,
          h: 4.9,
          fill: { color: hex(scheme.cardBg) },
          line: { color: hex(scheme.primary), pt: 1.5 },
          rectRadius: 0.14,
        });
        slide.addText(
          dp.bullets.map((b, bIdx) => ({
            text: `${bIdx + 1}. ${b}`,
            options: { breakLine: true, paraSpaceAfter: 16 },
          })),
          {
            x: 1.0,
            y: 2.22,
            w: 11.3,
            h: 4.4,
            fontFace: font.bodyFont,
            fontSize: font.sizes.body,
            color: hex(scheme.textPrimary),
            align: "left",
            valign: "top",
          }
        );
      }
    }

    // Page number
    if (settings.pageNumberPosition !== "none") {
      const align =
        settings.pageNumberPosition === "bottom-left"
          ? "left"
          : settings.pageNumberPosition === "bottom-right"
          ? "right"
          : "center";
      slide.addText(`${dp.page} / ${designPages.length}`, {
        x: 0.7,
        y: 7.02,
        w: 11.9,
        h: 0.35,
        fontFace: font.bodyFont,
        fontSize: 13,
        color: hex(scheme.textSecondary),
        align,
        valign: "middle",
      });
    }
  });

  if (typeof window !== "undefined") {
    return (await pptx.write({ outputType: "blob" })) as Blob;
  }
  return (await pptx.write({ outputType: "arraybuffer" })) as ArrayBuffer;
}

export async function downloadSlideBotEditablePptx(
  designPages: SlideBotDesignPage[],
  settings: SlideBotSettings,
  plan: LessonPlan,
  profile?: TeacherProfile,
  allMaterials: Record<number, PageMaterial[]> = {}
): Promise<void> {
  const blob = (await generateSlideBotEditablePptx(
    designPages,
    settings,
    plan,
    profile,
    allMaterials
  )) as Blob;
  saveAs(blob, `${getSafeDeckFilename(plan)}.pptx`);
}
