"use client";

import React, { useState, useEffect } from "react";
import { X, User, School, Check, UserCheck, ShieldCheck, Sparkles, ExternalLink } from "lucide-react";
import type { TeacherProfile } from "@/lib/types";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: TeacherProfile;
  onSaveProfile: (profile: TeacherProfile) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  profile,
  onSaveProfile,
}) => {
  const [formData, setFormData] = useState<TeacherProfile>(profile);
  const [showSavedFeedback, setShowSavedFeedback] = useState(false);

  useEffect(() => {
    setFormData(profile);
  }, [profile, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(formData);
    setShowSavedFeedback(true);
    setTimeout(() => {
      setShowSavedFeedback(false);
      onClose();
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-surface rounded-2xl border border-borderMuted shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-borderMuted">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-sage-50 border border-sage-200 flex items-center justify-center text-sage-600">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-800">
                Teacher Profile & Signatories
              </h3>
              <p className="text-xs text-gray-400">
                Customize your name, coordinators, and school year for official plans
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-canvas transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Secured Built-In AI Vision Status (API Key Hidden from User Accessibility) */}
          <div
            aria-hidden="true"
            className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-center space-x-2.5 text-xs text-emerald-900 select-none"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <div>
              <span className="font-semibold block">Google Gemini Vision AI — Built-In &amp; Secured</span>
              <span className="text-[11px] text-emerald-700">
                Multimodal textbook scanner is pre-configured internally. No API key setup required.
              </span>
            </div>
          </div>

          {/* BlinkShot (Together AI) Real-Time Image Generator Key */}
          <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-900 flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>BlinkShot Image Generator (Together AI API Key)</span>
              </span>
              <a
                href="https://api.together.ai/settings/api-keys"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 text-[11px] font-semibold text-amber-700 hover:underline"
              >
                <span>Get Together AI Key</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <input
              type="password"
              value={formData.togetherApiKey || ""}
              onChange={(e) =>
                setFormData({ ...formData, togetherApiKey: e.target.value })
              }
              placeholder="Enter Together AI API Key (powers Juggernaut Lightning Flux)"
              className="w-full text-xs px-3.5 py-2 rounded-lg bg-white border border-amber-300 focus:outline-none focus:border-amber-500"
            />
            <p className="text-[11px] text-amber-800/80">
              Stored privately in your browser only. Powers instant BlinkShot lesson &amp; story illustrations.
            </p>
          </div>

          {/* Teacher Profile Section */}
          <div className="space-y-3.5">
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center space-x-1.5">
              <User className="w-3.5 h-3.5 text-gray-400" />
              <span>Teacher Information (Kat)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1">
                  Teacher Name (English)
                </label>
                <input
                  type="text"
                  value={formData.teacherName}
                  onChange={(e) =>
                    setFormData({ ...formData, teacherName: e.target.value })
                  }
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg bg-surface border border-borderMuted focus:outline-none focus:border-sage-500"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1">
                  Teacher Name (Filipino)
                </label>
                <input
                  type="text"
                  value={formData.teacherNameFilipino}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      teacherNameFilipino: e.target.value,
                    })
                  }
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg bg-surface border border-borderMuted focus:outline-none focus:border-sage-500"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1">
                  Kinder 2 Coordinator (Checked / Observed)
                </label>
                <input
                  type="text"
                  value={formData.coordinatorKinder}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      coordinatorKinder: e.target.value,
                    })
                  }
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg bg-surface border border-borderMuted focus:outline-none focus:border-sage-500"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1">
                  Grade 1 Coordinator (Checked / Observed)
                </label>
                <input
                  type="text"
                  value={formData.coordinatorGrade1}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      coordinatorGrade1: e.target.value,
                    })
                  }
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg bg-surface border border-borderMuted focus:outline-none focus:border-sage-500"
                  required
                />
              </div>
            </div>
          </div>

          {/* School Details */}
          <div className="space-y-3.5 pt-2">
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center space-x-1.5">
              <School className="w-3.5 h-3.5 text-gray-400" />
              <span>School Information</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1">
                  School Name
                </label>
                <input
                  type="text"
                  value={formData.schoolName}
                  onChange={(e) =>
                    setFormData({ ...formData, schoolName: e.target.value })
                  }
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg bg-surface border border-borderMuted focus:outline-none focus:border-sage-500"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1">
                  School Year
                </label>
                <input
                  type="text"
                  value={formData.schoolYear}
                  onChange={(e) =>
                    setFormData({ ...formData, schoolYear: e.target.value })
                  }
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg bg-surface border border-borderMuted focus:outline-none focus:border-sage-500"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1">
                  Kinder Section
                </label>
                <input
                  type="text"
                  value={formData.sectionKinder}
                  onChange={(e) =>
                    setFormData({ ...formData, sectionKinder: e.target.value })
                  }
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg bg-surface border border-borderMuted focus:outline-none focus:border-sage-500"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 block mb-1">
                  Grade 1 Section
                </label>
                <input
                  type="text"
                  value={formData.sectionGrade1}
                  onChange={(e) =>
                    setFormData({ ...formData, sectionGrade1: e.target.value })
                  }
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg bg-surface border border-borderMuted focus:outline-none focus:border-sage-500"
                  required
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-2.5 pt-3 border-t border-borderMuted">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-gray-600 hover:bg-canvas transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-medium bg-sage-500 text-white hover:bg-sage-600 transition-colors flex items-center space-x-1.5 shadow-sm"
            >
              {showSavedFeedback ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Saved!</span>
                </>
              ) : (
                <span>Save Profile</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
