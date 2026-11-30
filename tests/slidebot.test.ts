import test from "node:test";
import assert from "node:assert";
import {
  buildInitialLessonOutline,
  generateStyleDesignPlan,
  generateSlideBotSlideImage,
  generateSlideBotEditablePptx,
  stripAnswerHints,
  getDefaultPresetForPlan,
  SLIDEBOT_STYLE_PRESETS,
  type SlideBotSettings,
} from "../lib/slideBotEngine";
import {
  sampleMatatagPlan,
  sampleK2SciencePlan,
  defaultTeacherProfile,
} from "../lib/sampleData";

const sampleSettings: SlideBotSettings = {
  stylePreset: "science",
  designPrinciples: SLIDEBOT_STYLE_PRESETS.science.principles,
  contentRichness: "default",
  quality: "high",
  colorSchemeId: "science",
  useCustomColors: false,
  customColors: {
    background: "#FFFFFF",
    primary: "#059669",
    secondary: "#0284C7",
    accent: "#F59E0B",
    textPrimary: "#0F172A",
  },
  fontSchemeId: "classroom",
  logoDataUri: null,
  logoPosition: "top-right",
  pageNumberPosition: "bottom-center",
  templateDataUri: null,
  templateAnalysis: null,
};

test("SlideBot AI builds language-aligned outlines and strips quiz answer hints", () => {
  const filipinoOutline = buildInitialLessonOutline(
    sampleMatatagPlan,
    defaultTeacherProfile
  );
  assert.strictEqual(filipinoOutline.length, 8);
  assert.strictEqual(filipinoOutline[1].theme, "Mga Layunin");
  assert.strictEqual(getDefaultPresetForPlan(sampleMatatagPlan), "storybook");

  const scienceOutline = buildInitialLessonOutline(
    sampleK2SciencePlan,
    defaultTeacherProfile
  );
  assert.strictEqual(scienceOutline.length, 8);
  assert.strictEqual(scienceOutline[1].theme, "Learning Objectives");
  assert.strictEqual(getDefaultPresetForPlan(sampleK2SciencePlan), "science");
  assert.strictEqual(scienceOutline[5].integrations?.length, 4);

  assert.strictEqual(
    stripAnswerHints("Which organ helps us see? (Answer: Eyes)"),
    "Which organ helps us see?"
  );
  assert.strictEqual(
    stripAnswerHints("1. Anong bahagi ang ginagamit sa pandinig? - Sagot: Tainga"),
    "1. Anong bahagi ang ginagamit sa pandinig?"
  );
});

test("SlideBot AI generates design plan, slide renders, and valid editable PPTX", async () => {
  const outline = buildInitialLessonOutline(
    sampleK2SciencePlan,
    defaultTeacherProfile
  );
  const designPlan = await generateStyleDesignPlan(
    outline,
    sampleSettings,
    sampleK2SciencePlan
  );
  assert.strictEqual(designPlan.length, 8);
  assert.strictEqual(designPlan[0].layoutKind, "cover");
  assert.strictEqual(designPlan[5].layoutKind, "integration-matrix");

  const renderedSlide = await generateSlideBotSlideImage(
    designPlan[0],
    designPlan.length,
    sampleSettings
  );
  assert.ok(renderedSlide.imageDataUri.startsWith("data:image/"));

  const pptxBuffer = (await generateSlideBotEditablePptx(
    designPlan,
    sampleSettings,
    sampleK2SciencePlan,
    defaultTeacherProfile
  )) as ArrayBuffer;
  const bytes = new Uint8Array(pptxBuffer);
  assert.ok(bytes.length > 10000, `Expected PPTX > 10KB, got ${bytes.length}`);
  assert.strictEqual(bytes[0], 0x50); // 'P'
  assert.strictEqual(bytes[1], 0x4b); // 'K'
});
