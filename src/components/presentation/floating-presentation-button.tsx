"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import {
  Presentation,
  X,
  Maximize2,
  Minimize2,
  ExternalLink,
  Sparkles,
  Loader2,
  Keyboard,
} from "lucide-react";

export function FloatingPresentationButton() {
  const { language, isRTL } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const modalPanelRef = useRef<HTMLDivElement>(null);

  const isArabic = language === "ar" || isRTL;

  // Close modal and restore focus
  const handleClose = useCallback(() => {
    setIsOpen(false);
    setIsFullscreen(false);
    buttonRef.current?.focus();
  }, []);

  // Listen to Escape key on window and postMessage from presentation iframe
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
      }
    };

    const handleMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === "SMARTMED_CLOSE_PRESENTATION") {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("message", handleMessage);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("message", handleMessage);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, handleClose]);

  // Reset loading state whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
    }
  }, [isOpen]);

  const texts = {
    buttonLabel: isArabic ? "العرض التقديمي" : "Presentation",
    buttonBadge: isArabic ? "22 شريحة" : "22 Slides",
    modalTitle: isArabic
      ? "العرض التقديمي لمنصة المتابعة الذكية"
      : "SmartMed Platform Presentation",
    modalSubtitle: isArabic
      ? "استعراض تفاعلي مبسط للمزايا والشاشات لغير التقنيين والمحكّمين"
      : "Interactive non-technical walkthrough of all features and screens",
    badgeInteractive: isArabic ? "22 شريحة تفاعلية" : "22 Interactive Slides",
    openNewTab: isArabic ? "فتح في نافذة جديدة" : "Open in New Tab",
    toggleFullscreen: isFullscreen
      ? isArabic ? "تصغير الحجم" : "Exit Fullscreen"
      : isArabic ? "ملء الشاشة" : "Fullscreen",
    close: isArabic ? "إغلاق (Esc)" : "Close (Esc)",
    navHint: isArabic
      ? "استخدم مفاتيح الأسهم (→ / ←) أو المسافة للتنقل، و F لملء الشاشة، و Esc للإغلاق"
      : "Use arrow keys (→ / ←) or Space to navigate, F for fullscreen, Esc to close",
    loading: isArabic ? "جارٍ تحميل العرض التقديمي..." : "Loading presentation deck...",
  };

  return (
    <>
      {/* Floating Action Button (FAB) */}
      <aside
        aria-label={texts.modalTitle}
        className="fixed bottom-5 end-5 z-40 print:hidden select-none pointer-events-auto"
      >
        <button
          ref={buttonRef}
          type="button"
          onClick={() => setIsOpen(true)}
          className="group relative flex items-center gap-2.5 px-4 py-3 sm:px-5 sm:py-3.5 rounded-full bg-gradient-to-r from-teal-700 via-teal-600 to-emerald-600 hover:from-teal-800 hover:via-teal-700 hover:to-emerald-700 text-white font-medium shadow-xl hover:shadow-2xl hover:shadow-teal-700/25 active:scale-95 transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-400/50 border border-teal-400/30 backdrop-blur-xs"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          title={`${texts.buttonLabel} — ${texts.buttonBadge}`}
        >
          {/* Pulsing Live Dot */}
          <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-200" />
          </span>

          {/* Presentation Icon */}
          <Presentation className="w-5 h-5 text-white transition-transform group-hover:scale-110" aria-hidden="true" />

          {/* Button Text */}
          <span className="text-xs sm:text-sm font-semibold tracking-wide">
            {texts.buttonLabel}
          </span>

          {/* Count Badge */}
          <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white border border-white/25">
            {texts.buttonBadge}
          </span>
        </button>
      </aside>

      {/* Presentation Modal Dialog */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="presentation-modal-title"
          aria-describedby="presentation-modal-desc"
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-sm transition-opacity duration-200 animate-in fade-in"
          onClick={(e) => {
            // Dismiss when clicking the backdrop
            if (e.target === e.currentTarget) {
              handleClose();
            }
          }}
        >
          <div
            ref={modalPanelRef}
            className={`relative flex flex-col bg-surface-card rounded-2xl border border-hairline shadow-2xl overflow-hidden transition-all duration-200 ${isFullscreen
                ? "w-screen h-screen max-w-none max-h-none rounded-none border-0"
                : "w-full max-w-6xl h-[92vh] max-h-[92vh]"
              }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <header className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-3.5 bg-surface-elevated border-b border-hairline flex-shrink-0">
              {/* Title & Badge */}
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-teal-500/15 border border-teal-500/25 text-teal-700 dark:text-teal-400 flex items-center justify-center flex-shrink-0">
                  <Presentation className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2
                      id="presentation-modal-title"
                      className="text-sm sm:text-base font-bold text-label-primary truncate"
                    >
                      {texts.modalTitle}
                    </h2>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-800 dark:bg-teal-950/50 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                      <span>{texts.badgeInteractive}</span>
                    </span>
                  </div>
                  <p
                    id="presentation-modal-desc"
                    className="text-xs text-label-tertiary hidden sm:block truncate mt-0.5"
                  >
                    {texts.modalSubtitle}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1.5 flex-shrink-0">
                {/* Open in New Tab Button */}
                <a
                  href="/presentation.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-label-secondary hover:text-label-primary hover:bg-surface-canvas border border-hairline transition-colors"
                  title={texts.openNewTab}
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden md:inline">{texts.openNewTab}</span>
                </a>

                {/* Fullscreen Toggle */}
                <button
                  type="button"
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-label-secondary hover:text-label-primary hover:bg-surface-canvas border border-hairline transition-colors"
                  aria-label={texts.toggleFullscreen}
                  title={texts.toggleFullscreen}
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>

                {/* Close Button */}
                <button
                  type="button"
                  onClick={handleClose}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-label-secondary hover:text-danger hover:bg-danger-tint/20 border border-hairline transition-colors"
                  aria-label={texts.close}
                  title={texts.close}
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            {/* Modal Body / Presentation Iframe */}
            <div className="relative flex-1 w-full bg-slate-900 overflow-hidden">
              {isLoading && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-surface-card text-label-secondary">
                  <Loader2 className="w-7 h-7 text-teal-600 animate-spin" aria-hidden="true" />
                  <p className="text-xs sm:text-sm font-medium">{texts.loading}</p>
                </div>
              )}

              <iframe
                src="/presentation.html"
                title={texts.modalTitle}
                className="w-full h-full border-0 bg-transparent"
                allow="fullscreen"
                onLoad={() => setIsLoading(false)}
              />
            </div>

            {/* Modal Footer / Navigation Hint Bar */}
            <footer className="px-4 py-2 bg-surface-elevated/80 border-t border-hairline flex items-center justify-between text-[11px] text-label-tertiary flex-shrink-0">
              <div className="flex items-center gap-1.5 truncate">
                <Keyboard className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" aria-hidden="true" />
                <span className="truncate">{texts.navHint}</span>
              </div>
              <div className="hidden sm:flex items-center gap-2 text-[10px] font-mono text-label-tertiary">
                <span className="px-1.5 py-0.5 rounded bg-surface-canvas border border-hairline">Esc</span>
                <span>{isArabic ? "للإغلاق" : "to close"}</span>
              </div>
            </footer>
          </div>
        </div>
      )}
    </>
  );
}
