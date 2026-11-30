import test from "node:test";
import assert from "node:assert";
import {
  buildSlidesFromLessonPlan,
  getRecommendedPptxThemeId,
  generateLessonPlanPptx,
} from "../lib/pptxGenerator";
import {
  sampleMatatagPlan,
  sampleK2SciencePlan,
  defaultTeacherProfile,
} from "../lib/sampleData";

test("buildSlidesFromLessonPlan builds 8 Filipino slides for MATATAG and 8 English slides for Science", () => {
  const filipinoSlides = buildSlidesFromLessonPlan(
    sampleMatatagPlan,
    defaultTeacherProfile
  );
  assert.strictEqual(filipinoSlides.length, 8);
  assert.strictEqual(filipinoSlides[1].badge, "Mga Layunin");
  assert.strictEqual(getRecommendedPptxThemeId(sampleMatatagPlan), "kids-storybook");

  const scienceSlides = buildSlidesFromLessonPlan(
    sampleK2SciencePlan,
    defaultTeacherProfile
  );
  assert.strictEqual(scienceSlides.length, 8);
  assert.strictEqual(scienceSlides[1].badge, "Learning Objectives");
  assert.strictEqual(getRecommendedPptxThemeId(sampleK2SciencePlan), "science-explorer");
  const valuesSlide = scienceSlides.find((s) => s.id === "values");
  assert.ok(valuesSlide?.integrations && valuesSlide.integrations.length === 4);
});

test("generateLessonPlanPptx produces a valid non-empty PPTX ZIP archive", async () => {
  const slides = buildSlidesFromLessonPlan(
    sampleK2SciencePlan,
    defaultTeacherProfile
  );
  const buffer = (await generateLessonPlanPptx(
    slides,
    "science-explorer",
    sampleK2SciencePlan,
    defaultTeacherProfile
  )) as ArrayBuffer;

  const bytes = new Uint8Array(buffer);
  assert.ok(bytes.length > 10000, `Expected PPTX > 10KB, got ${bytes.length}`);
  // PPTX is a ZIP archive starting with 'PK' (0x50, 0x4B)
  assert.strictEqual(bytes[0], 0x50);
  assert.strictEqual(bytes[1], 0x4b);
});
