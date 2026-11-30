"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Download,
  Sparkles,
  ExternalLink,
  Presentation,
  Check,
  Loader2,
  Palette,
} from "lucide-react";
import type { LessonPlan, TeacherProfile } from "@/lib/types";
import {
  PPTX_THEMES,
  CANVA_FREE_TEMPLATES_URL,
  VERIFIED_FREE_CANVA_TEMPLATES,
  getCanvaTopicSearchUrl,
  type PptxThemeId,
  type PptxSlideData,
  getRecommendedPptxThemeId,
  buildSlidesFromLessonPlan,
  polishSlidesWithGemini,
  downloadLessonPlanPptx,
} from "@/lib/pptxGenerator";
import { LCCP_CREST_BASE64 } from "@/lib/schoolLogos";

interface PptxPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: LessonPlan;
  profile: TeacherProfile;
}

export const PptxPreviewModal: React.FC<PptxPreviewModalProps> = ({
  isOpen,
  onClose,
  plan,
  profile,
}) => {
  const [themeId, setThemeId] = useState<PptxThemeId>(() =>
    getRecommendedPptxThemeId(plan)
  );
  const [slides, setSlides] = useState<PptxSlideData[]>(() =>
    buildSlidesFromLessonPlan(plan, profile)
  );
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isPolishing, setIsPolishing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [polishedNotice, setPolishedNotice] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setThemeId(getRecommendedPptxThemeId(plan));
      setSlides(buildSlidesFromLessonPlan(plan, profile));
      setSelectedIndex(0);
      setPolishedNotice(false);
    }
  }, [isOpen, plan, profile]);

  if (!isOpen) return null;

  const theme = PPTX_THEMES[themeId];
  const activeSlide = slides[selectedIndex] || slides[0];
  const enabledCount = slides.filter((s) => s.enabled).length;
  const lessonTitle =
    plan.templateType === "matatag"
      ? plan.subjectMatter.paksa
      : plan.subjectMatter.lesson;
  const subjectKey =
    plan.templateType === "matatag"
      ? "filipino"
      : (plan.subject || "").toLowerCase();
  const sortedCanvaTemplates = [...VERIFIED_FREE_CANVA_TEMPLATES].sort(
    (a, b) => {
      const aMatch = a.subjects.some((s) => subjectKey.includes(s)) ? 1 : 0;
      const bMatch = b.subjects.some((s) => subjectKey.includes(s)) ? 1 : 0;
      return bMatch - aMatch;
    }
  );

  const toggleSlide = (idx: number) => {
    setSlides((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, enabled: !s.enabled } : s))
    );
  };

  const handlePolishWithGemini = async () => {
    setIsPolishing(true);
    setPolishedNotice(false);
    try {
      const updated = await polishSlidesWithGemini(
        slides,
        plan,
        profile.geminiApiKey
      );
      setSlides(updated);
      setPolishedNotice(true);
    } finally {
      setIsPolishing(false);
    }
  };

  const handleDownload = async () => {
    if (enabledCount === 0) return;
    setIsExporting(true);
    try {
      await downloadLessonPlanPptx(slides, themeId, plan, profile);
    } catch (err) {
      console.error("PPTX export failed:", err);
      alert("Error generating PowerPoint file. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-6">
      <div className="bg-white rounded-3xl shadow-2xl border border-stone-200 w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-6 py-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3 bg-stone-50/70">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-xs">
              <Presentation className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-stone-900 tracking-tight">
                PowerPoint Slide Maker (16:9 Editable .pptx)
              </h2>
              <p className="text-xs text-stone-500">
                {enabledCount} of {slides.length} slides selected &bull; Classroom-safe (quiz answers hidden)
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <a
              href={getCanvaTopicSearchUrl(lessonTitle)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 transition-colors"
              title="Search free Canva presentation templates for this exact lesson topic"
            >
              <span>Search Topic on Canva</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <a
              href={CANVA_FREE_TEMPLATES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-medium text-stone-700 bg-white hover:bg-stone-100 border border-stone-200 transition-colors"
              title="Browse all free presentation templates on Canva"
            >
              <span>All Free Canva Templates</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-stone-500 hover:text-stone-900 hover:bg-stone-200/70 transition-colors cursor-pointer"
              aria-label="Close PowerPoint preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Theme Selector Bar */}
        <div className="px-6 py-3 border-b border-stone-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 mr-1">
              <Palette className="w-3.5 h-3.5" />
              <span>Canva-Inspired Theme:</span>
            </span>
            {(Object.keys(PPTX_THEMES) as PptxThemeId[]).map((id) => {
              const t = PPTX_THEMES[id];
              const isSelected = id === themeId;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setThemeId(id)}
                  className={`inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-stone-900 text-white border-stone-900 shadow-xs"
                      : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100"
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-black/15"
                    style={{ backgroundColor: `#${t.primary}` }}
                  />
                  <span>{t.name}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handlePolishWithGemini}
            disabled={isPolishing}
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 transition-colors cursor-pointer disabled:opacity-60"
          >
            {isPolishing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>
              {isPolishing
                ? "Polishing Slides..."
                : polishedNotice
                ? "Polished with Gemini AI"
                : "Polish with Gemini AI"}
            </span>
          </button>
        </div>

        {/* Real Free Canva Templates Bar (Verified on canva.com) */}
        <div className="px-6 py-2.5 border-b border-stone-200 bg-teal-50/40 flex items-center gap-2 overflow-x-auto">
          <span className="text-[11px] font-semibold text-teal-900 shrink-0">
            Free Canva Templates:
          </span>
          {sortedCanvaTemplates.map((tpl) => (
            <a
              key={tpl.id}
              href={tpl.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-teal-50 border border-teal-200/80 text-[11px] font-medium text-stone-800 shrink-0 transition-colors"
              title={`Open "${tpl.title}" (${tpl.pages} pages) in Canva`}
            >
              <span>{tpl.title}</span>
              <span className="text-[10px] text-teal-700">({tpl.subjectTag.split("•")[0].trim()})</span>
              <ExternalLink className="w-3 h-3 text-teal-600" />
            </a>
          ))}
        </div>

        {/* Body: Left Slide List + Right 16:9 Live Preview */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden bg-stone-100/70">
          {/* Left Slide Checklist */}
          <div className="w-full lg:w-72 border-b lg:border-b-0 lg:border-r border-stone-200 bg-white overflow-y-auto p-3 space-y-1.5 max-h-48 lg:max-h-none">
            {slides.map((s, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={s.id}
                  onClick={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? "bg-stone-900 text-white border-stone-900"
                      : "bg-white hover:bg-stone-50 text-stone-800 border-stone-200"
                  } ${!s.enabled ? "opacity-50" : ""}`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSlide(idx);
                      }}
                      className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                        s.enabled
                          ? isSelected
                            ? "bg-emerald-500 border-emerald-500 text-white"
                            : "bg-stone-900 border-stone-900 text-white"
                          : "bg-white border-stone-300"
                      }`}
                      aria-label={`Toggle ${s.badge}`}
                    >
                      {s.enabled && <Check className="w-3 h-3" />}
                    </button>
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold truncate">
                        {idx + 1}. {s.badge}
                      </div>
                      <div
                        className={`text-[10px] truncate ${
                          isSelected ? "text-stone-300" : "text-stone-500"
                        }`}
                      >
                        {s.title}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right 16:9 Canvas Preview */}
          <div className="flex-1 p-4 sm:p-8 flex items-center justify-center overflow-y-auto">
            {activeSlide && (
              <div
                className="w-full max-w-3xl aspect-[16/9] rounded-2xl shadow-lg border border-stone-300/80 overflow-hidden flex flex-col relative"
                style={{ backgroundColor: `#${theme.canvasBg}` }}
              >
                {/* Top Accent Strip */}
                <div
                  className="h-2.5 w-full shrink-0"
                  style={{ backgroundColor: `#${theme.primary}` }}
                />

                {activeSlide.id === "title" ? (
                  <div className="flex-1 p-6 sm:p-10 flex flex-col justify-center relative">
                    <img
                      src={`data:image/png;base64,${LCCP_CREST_BASE64}`}
                      alt="LCCP Crest"
                      className="w-14 h-14 sm:w-20 sm:h-20 object-contain absolute top-5 right-6"
                    />
                    <span
                      className="inline-block self-start px-3.5 py-1 rounded-full text-xs sm:text-sm font-bold mb-4"
                      style={{
                        backgroundColor: `#${theme.primary}`,
                        color: `#${theme.badgeText}`,
                      }}
                    >
                      {activeSlide.badge}
                    </span>
                    <h3
                      className="text-xl sm:text-3xl md:text-4xl font-bold leading-tight max-w-[82%]"
                      style={{ color: `#${theme.textDark}` }}
                    >
                      {activeSlide.title}
                    </h3>
                    <div
                      className="w-24 h-1.5 rounded-full my-4"
                      style={{ backgroundColor: `#${theme.secondary}` }}
                    />
                    {activeSlide.subtitle && (
                      <p
                        className="text-xs sm:text-base font-semibold"
                        style={{ color: `#${theme.textMuted}` }}
                      >
                        {activeSlide.subtitle}
                      </p>
                    )}
                    {activeSlide.bullets.length > 0 && (
                      <p
                        className="text-[11px] sm:text-xs mt-1.5"
                        style={{ color: `#${theme.textMuted}` }}
                      >
                        {activeSlide.bullets.join(" • ")}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 p-5 sm:p-7 flex flex-col overflow-hidden">
                    <span
                      className="inline-block self-start px-3 py-0.5 rounded-full text-[11px] sm:text-xs font-bold mb-2"
                      style={{
                        backgroundColor: `#${theme.primary}`,
                        color: `#${theme.badgeText}`,
                      }}
                    >
                      {activeSlide.badge}
                    </span>
                    <h3
                      className="text-lg sm:text-2xl font-bold mb-3 leading-snug"
                      style={{ color: `#${theme.textDark}` }}
                    >
                      {activeSlide.title}
                    </h3>

                    {activeSlide.id === "motivation" &&
                    activeSlide.imageDataUri ? (
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 min-h-0">
                        <div
                          className="rounded-xl p-3.5 border-2 overflow-y-auto"
                          style={{
                            backgroundColor: `#${theme.cardBg}`,
                            borderColor: `#${theme.cardBorder}`,
                          }}
                        >
                          <ul
                            className="list-disc pl-5 space-y-2 text-xs sm:text-sm"
                            style={{ color: `#${theme.textDark}` }}
                          >
                            {activeSlide.bullets.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        </div>
                        <div
                          className="rounded-xl p-2 border-2 flex items-center justify-center overflow-hidden"
                          style={{
                            backgroundColor: `#${theme.cardBg}`,
                            borderColor: `#${theme.primary}`,
                          }}
                        >
                          <img
                            src={activeSlide.imageDataUri}
                            alt="Lesson Illustration"
                            className="w-full h-full object-contain rounded-lg"
                          />
                        </div>
                      </div>
                    ) : activeSlide.id === "values" &&
                      activeSlide.integrations &&
                      activeSlide.integrations.length > 0 ? (
                      <div className="flex-1 flex flex-col gap-2.5 min-h-0 overflow-y-auto">
                        {activeSlide.bullets[0] && (
                          <div
                            className="rounded-xl px-3.5 py-2 border text-xs italic"
                            style={{
                              backgroundColor: `#${theme.cardBg}`,
                              borderColor: `#${theme.cardBorder}`,
                              color: `#${theme.textDark}`,
                            }}
                          >
                            {activeSlide.bullets[0]}
                          </div>
                        )}
                        <div className="grid grid-cols-2 gap-2.5 flex-1">
                          {activeSlide.integrations.slice(0, 4).map((item) => (
                            <div
                              key={item.label}
                              className="rounded-xl p-2.5 border border-stone-800/40"
                              style={{ backgroundColor: `#${item.bgColor}` }}
                            >
                              <div className="text-[11px] font-bold text-stone-900">
                                {item.label}
                              </div>
                              <div className="text-[10px] sm:text-xs text-stone-900 mt-1 leading-snug">
                                {item.text}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div
                        className="flex-1 rounded-xl p-4 border-2 overflow-y-auto"
                        style={{
                          backgroundColor: `#${theme.cardBg}`,
                          borderColor: `#${theme.cardBorder}`,
                        }}
                      >
                        <ol
                          className="list-decimal pl-5 space-y-2 text-xs sm:text-sm"
                          style={{ color: `#${theme.textDark}` }}
                        >
                          {activeSlide.bullets.map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-stone-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-stone-500">
            16:9 widescreen &bull; Clean Arial typography (22pt+ body) &bull; Fully editable in PowerPoint, WPS, or Canva
          </p>
          <div className="flex items-center space-x-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={isExporting || enabledCount === 0}
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white shadow-sm transition-all cursor-pointer disabled:opacity-60"
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>
                {isExporting
                  ? "Building .pptx..."
                  : `Download PowerPoint (${enabledCount} Slides)`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
