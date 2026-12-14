import React, { useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Compass, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface TourStep {
  targetId: string;
  title: string;
  description: string;
  preferredSide?: 'top' | 'bottom' | 'left' | 'right';
}

const TOUR_STEPS: TourStep[] = [
  {
    targetId: 'progression',
    title: '12-Bar & Detected Progression',
    description:
      'Follow the active measure in real time. Click any bar to jump straight to that chord, or hit Lock Chord to freeze on one change while you practice.',
    preferredSide: 'bottom',
  },
  {
    targetId: 'fretboard',
    title: 'Interactive Fretboard & Triad Shapes',
    description:
      'All 12 keys update live on the neck. Click any fret to hear the guitar pitch. Triad pairs separate shapes using circles vs. rounded squares and connecting polygons.',
    preferredSide: 'bottom',
  },
  {
    targetId: 'controls',
    title: 'Bottom Studio Toggles & Soloing Concepts',
    description:
      'Switch keys, progression styles, and 14 soloing concepts across 5 harmonic categories, or toggle between Note Names and Chord Degrees.',
    preferredSide: 'top',
  },
  {
    targetId: 'tour-string-sets',
    title: 'Numbered String Sets & CAGED Boxes',
    description:
      'Isolate any adjacent 3-string set by guitar string number (1–3, 2–4, 3–5, 4–6), view all 6 strings (1–6), or lock into CAGED Position Boxes 1–5.',
    preferredSide: 'top',
  },
  {
    targetId: 'tour-lick-btn',
    title: 'Floating Left Lick Pill & Practice Tools',
    description:
      'Open the full Lick & Tip tab popup, trigger instant playback, cycle 0.5×–1× practice speeds, loop phrases, or isolate the lick path directly on the neck.',
    preferredSide: 'right',
  },
  {
    targetId: 'audio-hub',
    title: 'Floating Audio Pill, 4-Stem Mixer & Tuner',
    description:
      'Open Synth for adjustable band stems, MP3 to upload songs with 4-stem separation (Drums, Bass, Harmony, Lead Mute) and tempo sync, YouTube/Mic tracking, or launch the Chromatic Tuner.',
    preferredSide: 'left',
  },
];

interface StudioTourProps {
  isOpen: boolean;
  onClose: () => void;
}

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

export const StudioTour: React.FC<StudioTourProps> = ({ isOpen, onClose }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);

  const currentStep = TOUR_STEPS[stepIdx] ?? TOUR_STEPS[0];

  const measureTarget = useCallback(() => {
    if (!isOpen) return;
    const el = document.getElementById(currentStep.targetId);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const pad = 8;
    setTargetRect({
      top: Math.max(8, r.top - pad),
      left: Math.max(8, r.left - pad),
      width: Math.min(window.innerWidth - 16, r.width + pad * 2),
      height: Math.min(window.innerHeight - 16, r.height + pad * 2),
    });
  }, [isOpen, currentStep.targetId]);

  useEffect(() => {
    if (!isOpen) {
      setStepIdx(0);
      return;
    }

    const el = document.getElementById(currentStep.targetId);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 20 || r.bottom > window.innerHeight - 20) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }

    measureTarget();
    const timer = window.setTimeout(measureTarget, 220);

    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [isOpen, stepIdx, currentStep.targetId, measureTarget]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        if (stepIdx < TOUR_STEPS.length - 1) setStepIdx((i) => i + 1);
        else onClose();
      } else if (e.key === 'ArrowLeft') {
        if (stepIdx > 0) setStepIdx((i) => i - 1);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, stepIdx, onClose]);

  if (typeof document === 'undefined') return null;

  // Compute smart card coordinates next to the spotlight cutout
  const cardWidth = Math.min(350, window.innerWidth - 32);
  const cardApproxHeight = 205;
  let cardTop = Math.max(24, window.innerHeight * 0.5 - cardApproxHeight * 0.5);
  let cardLeft = Math.max(16, window.innerWidth * 0.5 - cardWidth * 0.5);

  if (targetRect) {
    const side = currentStep.preferredSide ?? 'bottom';
    if (side === 'left') {
      cardLeft = Math.max(16, targetRect.left - cardWidth - 16);
      cardTop = Math.min(
        window.innerHeight - cardApproxHeight - 16,
        Math.max(76, targetRect.top + targetRect.height * 0.5 - cardApproxHeight * 0.5)
      );
    } else if (side === 'right') {
      cardLeft = Math.min(
        window.innerWidth - cardWidth - 16,
        targetRect.left + targetRect.width + 16
      );
      cardTop = Math.min(
        window.innerHeight - cardApproxHeight - 16,
        Math.max(76, targetRect.top + targetRect.height * 0.5 - cardApproxHeight * 0.5)
      );
    } else if (side === 'top' && targetRect.top > cardApproxHeight + 24) {
      cardTop = targetRect.top - cardApproxHeight - 14;
      cardLeft = Math.min(
        window.innerWidth - cardWidth - 90,
        Math.max(16, targetRect.left + targetRect.width * 0.5 - cardWidth * 0.5)
      );
    } else if (targetRect.top + targetRect.height + cardApproxHeight + 24 < window.innerHeight) {
      cardTop = targetRect.top + targetRect.height + 14;
      cardLeft = Math.min(
        window.innerWidth - cardWidth - 90,
        Math.max(16, targetRect.left + targetRect.width * 0.5 - cardWidth * 0.5)
      );
    } else {
      cardTop = Math.max(76, targetRect.top - cardApproxHeight - 14);
      cardLeft = Math.min(
        window.innerWidth - cardWidth - 90,
        Math.max(16, targetRect.left + targetRect.width * 0.5 - cardWidth * 0.5)
      );
    }
  }

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[10050]"
          role="dialog"
          aria-modal="true"
          aria-label="Studio Guided Tour"
        >
          {/* Clickable dim catch layer when no spotlight box */}
          <div className="fixed inset-0" onClick={onClose} />

          {/* Spotlight Cutout Frame */}
          {targetRect && (
            <motion.div
              key={`spotlight-${currentStep.targetId}`}
              initial={{ opacity: 0.5 }}
              animate={{
                opacity: 1,
                top: targetRect.top,
                left: targetRect.left,
                width: targetRect.width,
                height: targetRect.height,
              }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="fixed rounded-2xl pointer-events-none ring-2 ring-[#2EFF66] shadow-[0_0_0_9999px_rgba(18,19,24,0.48)]"
            />
          )}

          {/* Frosted Glass Tour Card */}
          <motion.div
            key={`tour-card-${stepIdx}`}
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: 'fixed',
              top: cardTop,
              left: cardLeft,
              width: cardWidth,
            }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white/95 backdrop-blur-2xl text-[#181A20] rounded-3xl p-5 border border-white shadow-[0_24px_70px_rgba(0,0,0,0.28)]"
          >
            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular font-bold text-[#646462]">
                <Compass size={13} className="text-[#181A20]" />
                <span>
                  Step {stepIdx + 1} of {TOUR_STEPS.length}
                </span>
              </div>
              <button
                type="button"
                aria-label="Close guided tour"
                onClick={onClose}
                className="p-1.5 rounded-lg text-[#646462] hover:bg-[#EAEAE4] hover:text-[#181A20] transition-colors cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>

            <h3 className="text-base font-bold tracking-tight text-[#181A20] mb-1.5">
              {currentStep.title}
            </h3>
            <p className="text-xs leading-relaxed text-[#4A4A48] mb-4">
              {currentStep.description}
            </p>

            {/* Footer Controls */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/[0.06]">
              {/* Step Dots */}
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {TOUR_STEPS.map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === stepIdx ? 'w-4 bg-[#2EFF66]' : 'w-1.5 bg-[#D2D2CC]'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                {stepIdx > 0 ? (
                  <button
                    type="button"
                    onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#EDEDEA] hover:bg-[#E0E0DA] text-[#181A20] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <ArrowLeft size={12} />
                    <span>Back</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3 py-1.5 rounded-xl text-[#646462] hover:bg-[#EDEDEA] hover:text-[#181A20] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Skip
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (stepIdx < TOUR_STEPS.length - 1) {
                      setStepIdx((i) => i + 1);
                    } else {
                      onClose();
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-[#181A20] text-white hover:bg-[#2C2F38] text-xs font-semibold transition-colors cursor-pointer"
                >
                  <span>{stepIdx === TOUR_STEPS.length - 1 ? 'Done' : 'Next'}</span>
                  {stepIdx < TOUR_STEPS.length - 1 && <ArrowRight size={12} />}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};
