import test from "node:test";
import assert from "node:assert";
import {
  BLINKSHOT_PRIMARY_MODEL,
  BLINKSHOT_WIDTH,
  BLINKSHOT_HEIGHT,
  BLINKSHOT_STEPS,
  BLINKSHOT_ITERATIVE_SEED,
  extractBlinkshotLessonContext,
  buildBlinkshotPromptFromPlan,
  buildBlinkshotPayload,
  generateBlinkshotImage,
} from "../lib/blinkshotGenerator";
import {
  sampleMatatagPlan,
  sampleKinder2FilipinoPlan,
  sampleLccpPlan,
  sampleK2SciencePlan,
  sampleK2RvePlan,
} from "../lib/sampleData";

test("BlinkShot accurately detects story vs non-story lesson plans across Filipino and English subjects", () => {
  const filStory = extractBlinkshotLessonContext(sampleMatatagPlan);
  assert.strictEqual(filStory.hasStory, true);
  assert.strictEqual(filStory.subject, "Filipino");
  assert.ok(filStory.caption.includes("Kuwento"));

  const k2FilStory = extractBlinkshotLessonContext(sampleKinder2FilipinoPlan);
  assert.strictEqual(k2FilStory.hasStory, true);

  const rveStory = extractBlinkshotLessonContext(sampleK2RvePlan);
  assert.strictEqual(rveStory.hasStory, true);

  const sciNoStory = extractBlinkshotLessonContext(sampleK2SciencePlan);
  assert.strictEqual(sciNoStory.hasStory, false);
  assert.strictEqual(sciNoStory.subject, "Science");

  const langNoStory = extractBlinkshotLessonContext(sampleLccpPlan);
  assert.strictEqual(langNoStory.hasStory, false);
});

test("BlinkShot builds Flux payload matching Nutlope/blinkshot specs and iterative seed", () => {
  const prompt = buildBlinkshotPromptFromPlan(sampleMatatagPlan);
  assert.ok(prompt.includes("Iyan ang lider"));
  assert.ok(prompt.includes("no text"));

  const customPrompt = buildBlinkshotPromptFromPlan({
    ...sampleK2SciencePlan,
    blinkshotPrompt: "Young Kinder 2 children washing hands and caring for eyes in bright classroom",
  });
  assert.strictEqual(
    customPrompt,
    "Young Kinder 2 children washing hands and caring for eyes in bright classroom"
  );

  const payload = buildBlinkshotPayload({
    prompt,
    style: "storybook",
    iterativeMode: true,
  });
  assert.strictEqual(payload.model, BLINKSHOT_PRIMARY_MODEL);
  assert.strictEqual(payload.width, BLINKSHOT_WIDTH);
  assert.strictEqual(payload.height, BLINKSHOT_HEIGHT);
  assert.strictEqual(payload.steps, BLINKSHOT_STEPS);
  assert.strictEqual(payload.seed, BLINKSHOT_ITERATIVE_SEED);
});

test("generateBlinkshotImage returns null cleanly without fallback art when Together API key is unset", async () => {
  const res = await generateBlinkshotImage({
    prompt: "Children reading a storybook",
    style: "storybook",
    apiKey: "",
  });
  assert.strictEqual(res, null);
});
