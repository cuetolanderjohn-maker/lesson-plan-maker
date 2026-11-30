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
  sampleK2RvePlan,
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

test("SlideBot AI builds 10-slide classroom standard outlines with Story slides when a story exists", () => {
  // 1. Filipino lesson WITH story ("Iyan ang lider") -> 10 slides including Story Part 1 & Part 2
  const filipinoOutline = buildInitialLessonOutline(
    sampleMatatagPlan,
    defaultTeacherProfile
  );
  assert.strictEqual(filipinoOutline.length, 10);
  assert.strictEqual(filipinoOutline[1].theme, "Mga Layunin");
  assert.strictEqual(filipinoOutline[3].theme, "Unang Bahagi ng Kuwento");
  assert.strictEqual(filipinoOutline[4].theme, "Ikalawang Bahagi ng Kuwento");
  assert.ok(filipinoOutline[7].theme.includes("Gawain 1"));
  assert.ok(filipinoOutline[8].theme.includes("Gawain 2"));
  assert.strictEqual(getDefaultPresetForPlan(sampleMatatagPlan), "storybook");

  // 2. Science lesson WITHOUT story ("Care for the Sense Organs") -> 10 slides focused on Concepts & Activities
  const scienceOutline = buildInitialLessonOutline(
    sampleK2SciencePlan,
    defaultTeacherProfile
  );
  assert.strictEqual(scienceOutline.length, 10);
  assert.strictEqual(scienceOutline[1].theme, "Learning Objectives");
  assert.strictEqual(scienceOutline[3].theme, "Lesson Context: Concept 1");
  assert.strictEqual(scienceOutline[4].theme, "Lesson Context: Concept 2");
  assert.strictEqual(scienceOutline[5].theme, "Deepening & Examples");
  assert.strictEqual(scienceOutline[7].theme, "Classroom Activity 1");
  assert.strictEqual(scienceOutline[8].theme, "Classroom Activity 2");
  assert.strictEqual(getDefaultPresetForPlan(sampleK2SciencePlan), "science");

  // 3. English RVE lesson WITH story ("God Gives Us Jesus") -> 10 slides including Story Part 1 & Part 2
  const rveOutline = buildInitialLessonOutline(
    sampleK2RvePlan,
    defaultTeacherProfile
  );
  assert.strictEqual(rveOutline.length, 10);
  assert.strictEqual(rveOutline[3].theme, "Story Part 1");
  assert.strictEqual(rveOutline[4].theme, "Story Part 2");

  // 4. Quiz answer stripping
  assert.strictEqual(
    stripAnswerHints("Which organ helps us see? (Answer: Eyes)"),
    "Which organ helps us see?"
  );
  assert.strictEqual(
    stripAnswerHints("1. Anong bahagi ang ginagamit sa pandinig? - Sagot: Tainga"),
    "1. Anong bahagi ang ginagamit sa pandinig?"
  );
});

test("SlideBot AI maps Story Part 1 & Warm-Up to split-visual and generates valid 10-slide PPTX", async () => {
  const filOutline = buildInitialLessonOutline(
    sampleMatatagPlan,
    defaultTeacherProfile
  );
  const filDesign = await generateStyleDesignPlan(
    filOutline,
    sampleSettings,
    sampleMatatagPlan
  );
  assert.strictEqual(filDesign.length, 10);
  assert.strictEqual(filDesign[0].layoutKind, "cover");
  assert.strictEqual(filDesign[2].layoutKind, "split-visual"); // Warm-Up / Pagganyak
  assert.strictEqual(filDesign[3].layoutKind, "split-visual"); // Story Part 1 / Unang Bahagi ng Kuwento
  assert.strictEqual(filDesign[7].layoutKind, "quiz-cards");
  assert.strictEqual(filDesign[8].layoutKind, "quiz-cards");

  const outline = buildInitialLessonOutline(
    sampleK2SciencePlan,
    defaultTeacherProfile
  );
  const designPlan = await generateStyleDesignPlan(
    outline,
    sampleSettings,
    sampleK2SciencePlan
  );
  assert.strictEqual(designPlan.length, 10);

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
