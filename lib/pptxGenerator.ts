import PptxGenJS from "pptxgenjs";
import { saveAs } from "file-saver";
import type { LessonPlan, TeacherProfile } from "./types";
import { LCCP_CREST_BASE64 } from "./schoolLogos";
import { getInternalGeminiKey } from "./sampleData";

export type PptxThemeId =
  | "kids-storybook"
  | "science-explorer"
  | "clean-classroom"
  | "lccp-heritage";

export interface PptxTheme {
  id: PptxThemeId;
  name: string;
  tagline: string;
  canvaInspirationUrl: string;
  canvasBg: string; // 6-char hex without #
  primary: string;
  secondary: string;
  cardBg: string;
  cardBorder: string;
  textDark: string;
  textMuted: string;
  badgeText: string;
}

export const CANVA_FREE_TEMPLATES_URL =
  "https://www.canva.com/presentations/templates/";

export interface VerifiedCanvaTemplate {
  id: string;
  title: string;
  subjectTag: string;
  pages: number;
  url: string;
  subjects: string[];
}

export const VERIFIED_FREE_CANVA_TEMPLATES: VerifiedCanvaTemplate[] = [
  {
    id: "EAGCKcnCYgU",
    title: "Five Senses Science Presentation",
    subjectTag: "Science • Grade 1 / Kinder 2",
    pages: 11,
    url: "https://www.canva.com/templates/EAGCKcnCYgU-five-senses-science-presentation/",
    subjects: ["science"],
  },
  {
    id: "EAGNkTnCcB0",
    title: "What Is a Habitat? Presentation",
    subjectTag: "Science • Elementary",
    pages: 10,
    url: "https://www.canva.com/templates/EAGNkTnCcB0-what-is-a-habitat-presentation/",
    subjects: ["science"],
  },
  {
    id: "EAFEYzRk7Yw",
    title: "Ethnic Festive Wika Lesson Education Presentation",
    subjectTag: "Filipino / Wika • Elementary",
    pages: 8,
    url: "https://www.canva.com/templates/EAFEYzRk7Yw-beige-blue-and-red-ethnic-festive-wika-lesson-education-presentation/",
    subjects: ["filipino", "matatag"],
  },
  {
    id: "EAFlRaIrK-g",
    title: "Rhyming Practice Presentation",
    subjectTag: "Language Arts • Kindergarten",
    pages: 10,
    url: "https://www.canva.com/templates/EAFlRaIrK-g-rhyming-practice-presentation/",
    subjects: ["language", "english"],
  },
  {
    id: "EAFokR4DaQg",
    title: "Colorful Alphabet Learning Presentation",
    subjectTag: "Early Literacy • Kindergarten",
    pages: 27,
    url: "https://www.canva.com/templates/EAFokR4DaQg-colorful-alphabet-learning-presentation/",
    subjects: ["language", "filipino"],
  },
  {
    id: "EAHXSScBILE",
    title: "Colorful Playful Illustration Kindergarten Presentation",
    subjectTag: "All Subjects • Kinder 2",
    pages: 10,
    url: "https://www.canva.com/templates/EAHXSScBILE-colorful-playful-illustration-kindergarten-presentation/",
    subjects: ["science", "language", "math", "rve", "filipino"],
  },
];

export function getCanvaTopicSearchUrl(lessonTitle: string): string {
  const clean = (lessonTitle || "elementary lesson")
    .replace(/^lesson\s*\d+\s*[:\-]\s*/i, "")
    .trim();
  return `https://www.canva.com/presentations/templates/?query=${encodeURIComponent(clean)}`;
}

export const PPTX_THEMES: Record<PptxThemeId, PptxTheme> = {
  "kids-storybook": {
    id: "kids-storybook",
    name: "Kids Storybook",
    tagline: "Warm cream & sunny amber inspired by Canva elementary story decks",
    canvaInspirationUrl:
      "https://www.canva.com/presentations/templates/education/",
    canvasBg: "FFFDF7",
    primary: "D97706",
    secondary: "2E7D32",
    cardBg: "FFFFFF",
    cardBorder: "FDE68A",
    textDark: "1E293B",
    textMuted: "475569",
    badgeText: "FFFFFF",
  },
  "science-explorer": {
    id: "science-explorer",
    name: "Science Explorer",
    tagline: "Fresh mint & ocean discovery inspired by Canva science lessons",
    canvaInspirationUrl:
      "https://www.canva.com/presentations/templates/science/",
    canvasBg: "F0FDF4",
    primary: "059669",
    secondary: "0284C7",
    cardBg: "FFFFFF",
    cardBorder: "A7F3D0",
    textDark: "0F172A",
    textMuted: "334155",
    badgeText: "FFFFFF",
  },
  "clean-classroom": {
    id: "clean-classroom",
    name: "Clean Classroom",
    tagline: "Crisp slate & royal navy inspired by Canva clean classroom decks",
    canvaInspirationUrl:
      "https://www.canva.com/presentations/templates/education/",
    canvasBg: "F8FAFC",
    primary: "1E3A8A",
    secondary: "D97706",
    cardBg: "FFFFFF",
    cardBorder: "CBD5E1",
    textDark: "0F172A",
    textMuted: "475569",
    badgeText: "FFFFFF",
  },
  "lccp-heritage": {
    id: "lccp-heritage",
    name: "LCCP Heritage",
    tagline: "Warm ivory & Augustinian maroon for La Consolacion College Pasig",
    canvaInspirationUrl: CANVA_FREE_TEMPLATES_URL,
    canvasBg: "FAF9F6",
    primary: "7F1D1D",
    secondary: "B45309",
    cardBg: "FFFFFF",
    cardBorder: "E7E5E4",
    textDark: "1C1917",
    textMuted: "57534E",
    badgeText: "FFFFFF",
  },
};

export type PptxSlideKind =
  | "title"
  | "objectives"
  | "motivation"
  | "discussion"
  | "questions"
  | "values"
  | "activity"
  | "assignment";

export interface PptxIntegrationPill {
  label: string;
  text: string;
  bgColor: string; // 6-char hex without #
}

export interface PptxSlideData {
  id: PptxSlideKind;
  enabled: boolean;
  badge: string;
  title: string;
  subtitle?: string;
  bullets: string[];
  imageDataUri?: string;
  integrations?: PptxIntegrationPill[];
  footerNote?: string;
}

export function getRecommendedPptxThemeId(plan: LessonPlan): PptxThemeId {
  if (plan.templateType === "matatag") {
    return "kids-storybook";
  }
  const subj = (plan.subject || "").toLowerCase();
  if (subj.includes("science")) return "science-explorer";
  if (subj.includes("math") || subj.includes("rve") || subj.includes("christian")) {
    return "clean-classroom";
  }
  return "kids-storybook";
}

function stripAnswerHints(text: string): string {
  return text
    .replace(/\(\s*(?:answer|ans|sagot)\s*[:\-][^)]*\)/gi, "")
    .replace(/\s*[-–—]\s*(?:answer|ans|sagot)\s*[:\-].*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanBullet(text: string, maxLen = 140): string {
  const cleaned = text
    .replace(/^[\-\*•\d]+[\.\)]\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  return cleaned.slice(0, maxLen - 1).trim() + "…";
}

export function buildSlidesFromLessonPlan(
  plan: LessonPlan,
  profile?: TeacherProfile
): PptxSlideData[] {
  const isFilipino = plan.templateType === "matatag";
  const schoolName =
    (plan.templateType === "lccp" ? plan.header?.institution : undefined) ||
    profile?.schoolName ||
    "LA CONSOLACION COLLEGE-PASIG";

  if (isFilipino) {
    const lessonTitle = plan.subjectMatter.paksa || "Banghay-Aralin sa Filipino";
    const teacherName =
      plan.signatories?.preparedBy ||
      profile?.teacherNameFilipino ||
      "Bb. Kathrynn Ross L. Acola";
    const gradeLabel = plan.gradeSection || "Grade 1";
    const objectives = (plan.objectives || [])
      .filter(Boolean)
      .slice(0, 5)
      .map((o) => cleanBullet(o, 130));

    const motivationLines = (plan.procedures?.motivation || "")
      .split("\n")
      .map((l) => cleanBullet(l, 125))
      .filter(Boolean)
      .slice(0, 4);

    const discussionSteps = (plan.procedures?.discussion?.steps || [])
      .filter(Boolean)
      .slice(0, 5)
      .map((s) => cleanBullet(s, 135));

    const guideQuestions = (plan.procedures?.discussion?.guideQuestions || [])
      .filter(Boolean)
      .slice(0, 5)
      .map((q) => cleanBullet(q, 130));

    const integrations: PptxIntegrationPill[] = [];
    if (plan.integrations?.laudatoSi) {
      integrations.push({
        label: "Laudato Si",
        text: cleanBullet(plan.integrations.laudatoSi, 115),
        bgColor: "93C37D",
      });
    }
    if (plan.integrations?.justiceAndPeace) {
      integrations.push({
        label: "Justice and Peace Education",
        text: cleanBullet(plan.integrations.justiceAndPeace, 115),
        bgColor: "A34500",
      });
    }
    if (plan.integrations?.genderAndDevelopment) {
      integrations.push({
        label: "Gender and Development",
        text: cleanBullet(plan.integrations.genderAndDevelopment, 115),
        bgColor: "B4A6D5",
      });
    }
    if (plan.integrations?.lccpCare) {
      integrations.push({
        label: "LCCP- Care",
        text: cleanBullet(plan.integrations.lccpCare, 115),
        bgColor: "FF9900",
      });
    }

    const activityItems = (plan.assessment?.summativeItems || [])
      .filter(Boolean)
      .slice(0, 5)
      .map((item) => cleanBullet(stripAnswerHints(item), 130));

    const assignmentLines = [
      ...(plan.procedures?.summary
        ? [cleanBullet(plan.procedures.summary, 135)]
        : []),
      ...(plan.assignment ? [cleanBullet(plan.assignment, 135)] : []),
    ];

    return [
      {
        id: "title",
        enabled: true,
        badge: `Filipino • ${gradeLabel}`,
        title: lessonTitle,
        subtitle: `${schoolName} • ${teacherName}`,
        bullets: [
          plan.dateCoverage || "",
          plan.schoolYear || profile?.schoolYear || "S.Y. 2026-2027",
        ].filter(Boolean),
        footerNote: schoolName,
      },
      {
        id: "objectives",
        enabled: true,
        badge: "Mga Layunin",
        title: "Ano ang Ating Matututuhan Ngayon?",
        bullets:
          objectives.length > 0
            ? objectives
            : [`Mauunawaan ang aralin tungkol sa ${lessonTitle}.`],
      },
      {
        id: "motivation",
        enabled: true,
        badge: "Pagganyak",
        title: "Tingnan at Pag-isipan Natin!",
        bullets:
          motivationLines.length > 0
            ? motivationLines
            : [`Pagmasdan ang larawan tungkol sa ${lessonTitle}.`],
        imageDataUri: plan.generatedIllustrationUrl,
      },
      {
        id: "discussion",
        enabled: true,
        badge: "Pagtalakay ng Aralin",
        title: lessonTitle,
        bullets:
          discussionSteps.length > 0
            ? discussionSteps
            : [`Talakayin ang mahahalagang konsepto sa ${lessonTitle}.`],
      },
      {
        id: "questions",
        enabled: true,
        badge: "Gabay na Tanong",
        title: "Pag-usapan Natin!",
        bullets:
          guideQuestions.length > 0
            ? guideQuestions
            : [`Ano ang natutuhan mo mula sa aralin tungkol sa ${lessonTitle}?`],
      },
      {
        id: "values",
        enabled: true,
        badge: "Pagpapahalaga",
        title: "Mabuting Aral at Integrasyon",
        bullets: plan.procedures?.valuesIntegration
          ? [cleanBullet(plan.procedures.valuesIntegration, 140)]
          : [],
        integrations,
      },
      {
        id: "activity",
        enabled: true,
        badge: "Pagsasanay",
        title: plan.assessment?.summativeInstruction
          ? cleanBullet(plan.assessment.summativeInstruction, 90)
          : "Subukan Natin!",
        bullets:
          activityItems.length > 0
            ? activityItems
            : [`Sagutan ang gawain tungkol sa ${lessonTitle}.`],
      },
      {
        id: "assignment",
        enabled: true,
        badge: "Paglalahat at Takdang-Aralin",
        title: "Tandaan at Gawin sa Bahay",
        bullets:
          assignmentLines.length > 0
            ? assignmentLines
            : [`Balik-aralan ang ${lessonTitle} kasama ang pamilya.`],
      },
    ];
  }

  // LCCP Learning Plan (English: Science, Language, Mathematics, RVE)
  const lessonTitle =
    plan.subjectMatter?.lesson ||
    plan.adidse?.lessonTitle ||
    `${plan.subject} Lesson`;
  const teacherName =
    plan.signatories?.preparedBy ||
    profile?.teacherName ||
    "Ms. Kathrynn Ross L. Acola";
  const gradeLabel = plan.gradeLevel || "Kinder 2";

  const objectives = (plan.objectives || [])
    .filter(Boolean)
    .slice(0, 5)
    .map((o) => cleanBullet(o, 130));

  const motivationLines = (plan.procedures?.motivation || "")
    .split("\n")
    .map((l) => cleanBullet(l, 125))
    .filter(Boolean)
    .slice(0, 4);

  const discussionBullets: string[] = [];
  const guideQuestions: string[] = [];
  for (const strat of plan.procedures?.learningStrategies || []) {
    if (strat.title && strat.instructions) {
      discussionBullets.push(
        cleanBullet(`${strat.title}: ${strat.instructions}`, 135)
      );
    } else if (strat.instructions) {
      discussionBullets.push(cleanBullet(strat.instructions, 135));
    }
    if (strat.questions) {
      for (const q of strat.questions) {
        if (q.trim()) guideQuestions.push(cleanBullet(q, 130));
      }
    }
  }

  const integrations: PptxIntegrationPill[] = [];
  if (plan.integrations) {
    integrations.push(
      {
        label: "Laudato Si",
        text: cleanBullet(plan.integrations.laudatoSi, 115),
        bgColor: "93C37D",
      },
      {
        label: "Justice and Peace Education",
        text: cleanBullet(plan.integrations.justiceAndPeace, 115),
        bgColor: "A34500",
      },
      {
        label: "Gender and Development",
        text: cleanBullet(plan.integrations.genderAndDevelopment, 115),
        bgColor: "B4A6D5",
      },
      {
        label: "LCCP- Care",
        text: cleanBullet(plan.integrations.lccpCare, 115),
        bgColor: "FF9900",
      }
    );
  }

  const activityItems = (plan.assessment || [])
    .filter(Boolean)
    .slice(0, 5)
    .map((item) => cleanBullet(stripAnswerHints(item), 130));

  const assignmentLines = [
    ...(plan.closure ? [cleanBullet(plan.closure, 135)] : []),
    ...(plan.assignment ? [cleanBullet(plan.assignment, 135)] : []),
  ];

  return [
    {
      id: "title",
      enabled: true,
      badge: `${plan.subject} • ${gradeLabel}`,
      title: lessonTitle,
      subtitle: `${schoolName} • ${teacherName}`,
      bullets: [
        plan.dateCoverage || "",
        plan.term || "",
        plan.header?.schoolYear || profile?.schoolYear || "S.Y. 2026-2027",
      ].filter(Boolean),
      footerNote: schoolName,
    },
    {
      id: "objectives",
      enabled: true,
      badge: "Learning Objectives",
      title: "What We Will Learn Today",
      bullets:
        objectives.length > 0
          ? objectives
          : [`Explore and understand ${lessonTitle}.`],
    },
    {
      id: "motivation",
      enabled: true,
      badge: "Warm-Up & Discovery",
      title: "Look and Wonder!",
      bullets:
        motivationLines.length > 0
          ? motivationLines
          : [`Look closely at our picture for ${lessonTitle}.`],
      imageDataUri: plan.generatedIllustrationUrl,
    },
    {
      id: "discussion",
      enabled: true,
      badge: "Lesson Discussion",
      title: lessonTitle,
      bullets:
        discussionBullets.length > 0
          ? discussionBullets.slice(0, 5)
          : [`Discover the key ideas of ${lessonTitle}.`],
    },
    {
      id: "questions",
      enabled: true,
      badge: "Guide Questions",
      title: "Let's Talk Together!",
      bullets:
        guideQuestions.length > 0
          ? guideQuestions.slice(0, 5)
          : [
              `What did you notice about ${lessonTitle}?`,
              `How can we apply ${lessonTitle} every day?`,
            ],
    },
    {
      id: "values",
      enabled: true,
      badge: "Values & Integration",
      title: "Living Our Values",
      bullets: plan.valuesStatement
        ? [cleanBullet(plan.valuesStatement, 140)]
        : [],
      integrations: integrations.length > 0 ? integrations : undefined,
    },
    {
      id: "activity",
      enabled: true,
      badge: "Classroom Activity",
      title: "Let's Practice!",
      bullets:
        activityItems.length > 0
          ? activityItems
          : [`Complete our guided activity on ${lessonTitle}.`],
    },
    {
      id: "assignment",
      enabled: true,
      badge: "Wrap-Up & Homework",
      title: "Remember & Practice at Home",
      bullets:
        assignmentLines.length > 0
          ? assignmentLines
          : [`Review ${lessonTitle} at home with your family.`],
    },
  ];
}

export async function polishSlidesWithGemini(
  slides: PptxSlideData[],
  plan: LessonPlan,
  customApiKey?: string
): Promise<PptxSlideData[]> {
  const envKey =
    typeof process !== "undefined"
      ? process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.GEMINI_API_KEY
      : undefined;
  const apiKey = (customApiKey || envKey || getInternalGeminiKey()).trim();
  if (!apiKey) return slides;

  const isFilipino = plan.templateType === "matatag";
  const langRule = isFilipino
    ? "Write all titles and bullets in clear, friendly Filipino for Grade 1 / Kinder 2."
    : "Write all titles and bullets in clear, friendly English for Kinder 2 / Grade 1.";

  const payload = slides.map((s) => ({
    id: s.id,
    title: s.title,
    bullets: s.bullets,
  }));

  const prompt = `You are a Kinder 2 & Grade 1 classroom slide designer.
Rewrite the slide titles and bullets below so they are super clear, short (max 14 words per bullet), and engaging for young learners.
STRICT RULES:
- ${langRule}
- ZERO emojis.
- NEVER reveal answers on the "activity" slide.
- Keep the exact same slide IDs and array length.
- Return ONLY valid JSON array: [{"id":"...","title":"...","bullets":["..."]}].

Input slides:
${JSON.stringify(payload)}`;

  const models = ["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-flash-latest"];
  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(12000),
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.4,
            },
          }),
        }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!rawText) continue;

      const cleaned = rawText
        .replace(/```(?:json)?/gi, "")
        .replace(/```/g, "")
        .trim();
      const parsed = JSON.parse(cleaned) as Array<{
        id: string;
        title?: string;
        bullets?: string[];
      }>;
      if (!Array.isArray(parsed)) continue;

      return slides.map((orig) => {
        const match = parsed.find((p) => p.id === orig.id);
        if (!match) return orig;
        const nextBullets =
          Array.isArray(match.bullets) && match.bullets.length > 0
            ? match.bullets
                .slice(0, 5)
                .map((b) =>
                  orig.id === "activity"
                    ? cleanBullet(stripAnswerHints(String(b)), 130)
                    : cleanBullet(String(b), 130)
                )
            : orig.bullets;
        return {
          ...orig,
          title: match.title ? cleanBullet(String(match.title), 85) : orig.title,
          bullets: nextBullets,
        };
      });
    } catch {
      // try next model
    }
  }

  return slides;
}

export async function generateLessonPlanPptx(
  slides: PptxSlideData[],
  themeId: PptxThemeId,
  plan: LessonPlan,
  profile?: TeacherProfile
): Promise<Blob | ArrayBuffer> {
  const theme = PPTX_THEMES[themeId] || PPTX_THEMES["kids-storybook"];
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13.333" x 7.5" (16:9)
  pptx.author = profile?.teacherName || "Kathrynn Ross L. Acola";
  pptx.company = profile?.schoolName || "La Consolacion College - Pasig";
  pptx.title =
    plan.templateType === "matatag"
      ? plan.subjectMatter.paksa
      : plan.subjectMatter.lesson;

  const activeSlides = slides.filter((s) => s.enabled);
  const crestDataUri = `data:image/png;base64,${LCCP_CREST_BASE64}`;

  for (const s of activeSlides) {
    const slide = pptx.addSlide();
    slide.background = { color: theme.canvasBg };

    // Top accent bar
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.333,
      h: 0.16,
      fill: { color: theme.primary },
      line: { type: "none" },
    });

    if (s.id === "title") {
      // LCCP Crest top-right
      slide.addImage({
        data: crestDataUri,
        x: 11.45,
        y: 0.45,
        w: 1.25,
        h: 1.25,
      });

      // Pill badge
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.85,
        y: 1.25,
        w: 4.6,
        h: 0.52,
        fill: { color: theme.primary },
        line: { type: "none" },
        rectRadius: 0.25,
      });
      slide.addText(s.badge, {
        x: 0.85,
        y: 1.25,
        w: 4.6,
        h: 0.52,
        fontFace: "Arial",
        fontSize: 18,
        bold: true,
        color: theme.badgeText,
        align: "center",
        valign: "middle",
      });

      // Main Lesson Title (28pt-44pt bold)
      slide.addText(s.title, {
        x: 0.85,
        y: 2.05,
        w: 10.3,
        h: 2.1,
        fontFace: "Arial",
        fontSize: 42,
        bold: true,
        color: theme.textDark,
        align: "left",
        valign: "top",
      });

      // Accent divider
      slide.addShape(pptx.ShapeType.rect, {
        x: 0.85,
        y: 4.35,
        w: 2.4,
        h: 0.1,
        fill: { color: theme.secondary },
        line: { type: "none" },
      });

      // Subtitle (School & Teacher)
      if (s.subtitle) {
        slide.addText(s.subtitle, {
          x: 0.85,
          y: 4.7,
          w: 11.5,
          h: 0.6,
          fontFace: "Arial",
          fontSize: 22,
          bold: true,
          color: theme.textMuted,
          align: "left",
          valign: "top",
        });
      }

      // Meta line (Week / Term / S.Y.)
      if (s.bullets.length > 0) {
        slide.addText(s.bullets.join("  •  "), {
          x: 0.85,
          y: 5.4,
          w: 11.5,
          h: 0.5,
          fontFace: "Arial",
          fontSize: 18,
          color: theme.textMuted,
          align: "left",
          valign: "top",
        });
      }
      continue;
    }

    // Standard Content Slide Header
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.7,
      y: 0.45,
      w: 3.8,
      h: 0.45,
      fill: { color: theme.primary },
      line: { type: "none" },
      rectRadius: 0.22,
    });
    slide.addText(s.badge, {
      x: 0.7,
      y: 0.45,
      w: 3.8,
      h: 0.45,
      fontFace: "Arial",
      fontSize: 16,
      bold: true,
      color: theme.badgeText,
      align: "center",
      valign: "middle",
    });

    slide.addText(s.title, {
      x: 0.7,
      y: 1.02,
      w: 11.9,
      h: 0.85,
      fontFace: "Arial",
      fontSize: 32,
      bold: true,
      color: theme.textDark,
      align: "left",
      valign: "top",
    });

    // Motivation Slide with Embedded Lesson Illustration
    const isRasterBase64 =
      !!s.imageDataUri &&
      /^data:image\/(png|jpeg|jpg|gif);base64,/i.test(s.imageDataUri);
    if (s.id === "motivation" && isRasterBase64 && s.imageDataUri) {
      // Left card: Motivation prompts
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.7,
        y: 2.0,
        w: 5.6,
        h: 4.9,
        fill: { color: theme.cardBg },
        line: { color: theme.cardBorder, pt: 2 },
        rectRadius: 0.15,
      });
      slide.addText(
        s.bullets.map((b) => ({
          text: b,
          options: { bullet: true, breakLine: true, paraSpaceAfter: 14 },
        })),
        {
          x: 0.95,
          y: 2.25,
          w: 5.1,
          h: 4.4,
          fontFace: "Arial",
          fontSize: 22,
          color: theme.textDark,
          align: "left",
          valign: "top",
        }
      );

      // Right frame: Generated Illustration
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 6.6,
        y: 2.0,
        w: 6.0,
        h: 4.9,
        fill: { color: theme.cardBg },
        line: { color: theme.primary, pt: 2.5 },
        rectRadius: 0.15,
      });
      slide.addImage({
        data: s.imageDataUri,
        x: 6.78,
        y: 2.18,
        w: 5.64,
        h: 4.54,
        sizing: { type: "contain", w: 5.64, h: 4.54 },
      });
      continue;
    }

    // Values & Integration Slide (with Kat's 4 color-coded integration cards when present)
    if (s.id === "values" && s.integrations && s.integrations.length > 0) {
      let startY = 1.95;
      if (s.bullets.length > 0) {
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.7,
          y: startY,
          w: 11.9,
          h: 0.95,
          fill: { color: theme.cardBg },
          line: { color: theme.cardBorder, pt: 1.5 },
          rectRadius: 0.12,
        });
        slide.addText(s.bullets[0], {
          x: 0.95,
          y: startY + 0.12,
          w: 11.4,
          h: 0.72,
          fontFace: "Arial",
          fontSize: 20,
          italic: true,
          color: theme.textDark,
          align: "left",
          valign: "middle",
        });
        startY += 1.12;
      }

      const cardW = 5.8;
      const cardH = 1.85;
      s.integrations.slice(0, 4).forEach((item, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = 0.7 + col * 6.1;
        const cy = startY + row * 2.02;

        slide.addShape(pptx.ShapeType.roundRect, {
          x: cx,
          y: cy,
          w: cardW,
          h: cardH,
          fill: { color: item.bgColor },
          line: { color: "1E293B", pt: 1 },
          rectRadius: 0.12,
        });
        slide.addText(item.label, {
          x: cx + 0.22,
          y: cy + 0.16,
          w: cardW - 0.44,
          h: 0.42,
          fontFace: "Arial",
          fontSize: 18,
          bold: true,
          color: "0F172A",
          align: "left",
          valign: "top",
        });
        slide.addText(item.text, {
          x: cx + 0.22,
          y: cy + 0.62,
          w: cardW - 0.44,
          h: 1.1,
          fontFace: "Arial",
          fontSize: 16,
          color: "0F172A",
          align: "left",
          valign: "top",
        });
      });
      continue;
    }

    // Default Clean Card Layout (Objectives, Discussion, Guide Questions, Activity, Assignment)
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.7,
      y: 2.0,
      w: 11.9,
      h: 4.95,
      fill: { color: theme.cardBg },
      line: { color: theme.cardBorder, pt: 2 },
      rectRadius: 0.15,
    });

    slide.addText(
      s.bullets.map((b, idx) => ({
        text: `${idx + 1}. ${b}`,
        options: { breakLine: true, paraSpaceAfter: 16 },
      })),
      {
        x: 1.0,
        y: 2.28,
        w: 11.3,
        h: 4.45,
        fontFace: "Arial",
        fontSize: 22,
        color: theme.textDark,
        align: "left",
        valign: "top",
      }
    );
  }

  if (typeof window !== "undefined") {
    return (await pptx.write({ outputType: "blob" })) as Blob;
  }
  return (await pptx.write({ outputType: "arraybuffer" })) as ArrayBuffer;
}

export async function downloadLessonPlanPptx(
  slides: PptxSlideData[],
  themeId: PptxThemeId,
  plan: LessonPlan,
  profile?: TeacherProfile
): Promise<void> {
  const blob = (await generateLessonPlanPptx(
    slides,
    themeId,
    plan,
    profile
  )) as Blob;
  const rawTitle =
    plan.templateType === "matatag"
      ? plan.subjectMatter.paksa
      : `${plan.subject}_${plan.subjectMatter.lesson}`;
  const safeName = rawTitle
    .replace(/[^a-zA-Z0-9\s\-_]/g, "")
    .trim()
    .replace(/\s+/g, "_")
    .slice(0, 60);
  saveAs(blob, `${safeName || "Lesson_Presentation"}.pptx`);
}
