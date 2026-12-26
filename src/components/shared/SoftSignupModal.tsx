import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Bookmark, Check, Download, Sparkles, X, ShieldCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export type SoftSignupReason = 'remove-watermark' | 'save-sheet' | 'repeat-export';

interface SoftSignupModalProps {
  isOpen: boolean;
  reason: SoftSignupReason;
  onClose: () => void;
  onAuthenticated: (email?: string) => void;
}

const REASON_COPY: Record<
  SoftSignupReason,
  { badge: string; title: string; subtitle: string; cta: string }
> = {
  'remove-watermark': {
    badge: 'Clean Print Export',
    title: 'Export watermark-free HD posters for free',
    subtitle:
      'Create a free FretCheat account in one click to remove the footer watermark, keep custom branding crisp, and access your saved cheat sheets anytime.',
    cta: 'Continue free with Google',
  },
  'save-sheet': {
    badge: 'Cloud Sheet Library',
    title: 'Save & organize your custom Fret-Path sheets',
    subtitle:
      'Sign in for free to save unlimited guitar cheat sheets, revisit your favorite lick diagrams, and reprint them at full resolution on any device.',
    cta: 'Save sheet with Google',
  },
  'repeat-export': {
    badge: 'Unlimited Exports',
    title: 'Your first poster was on us — save your free account',
    subtitle:
      'Sign in in seconds to keep exporting unlimited 2× PNG posters and print-ready PDFs, plus unlock watermark-free mode and sheet saving.',
    cta: 'Unlock unlimited exports free',
  },
};

const FREE_PERKS = [
  'Watermark-free 2× HD PNG & print-ready PDF exports',
  'Save & edit unlimited custom Fret-Path cheat sheets',
  'Shareable QR posters linking straight to your jam settings',
];

export const SoftSignupModal: React.FC<SoftSignupModalProps> = ({
  isOpen,
  reason,
  onClose,
  onAuthenticated,
}) => {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (typeof document === 'undefined') return null;

  const copy = REASON_COPY[reason];

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError(null);
    try {
      if (!supabase) {
        throw new Error('Supabase is not configured.');
      }
      const returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      window.localStorage.setItem('fretcheat_auth_return_to', returnTo);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: { prompt: 'select_account' },
        },
      });
      if (error) throw error;
    } catch (err) {
      setError(
        err instanceof Error ? `Google sign-in unavailable (${err.message}).` : 'Google sign-in could not complete.'
      );
      setBusy(false);
    }
  };

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !cleaned.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    setError(null);
    if (!supabase) {
      setError('Supabase is not configured.');
      setBusy(false);
      return;
    }
    const returnTo = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    window.localStorage.setItem('fretcheat_auth_return_to', returnTo);
    supabase.auth
      .signInWithOtp({
        email: cleaned,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      })
      .then(({ error }) => {
        if (error) throw error;
        setError(null);
        onAuthenticated(cleaned);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Magic link could not be sent.');
      })
      .finally(() => setBusy(false));
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="soft-signup-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-[10030] bg-black/55 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.section
            key="soft-signup-card"
            role="dialog"
            aria-modal="true"
            aria-label="Free FretCheat Account"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[28px] bg-[#14161B] text-white border border-white/15 shadow-[0_32px_90px_rgba(0,0,0,0.6)] overflow-hidden relative"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[320px] h-36 rounded-full blur-3xl bg-[#C85A32]/25"
            />

            <div className="relative p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2EFF66]/15 border border-[#2EFF66]/40 text-[#2EFF66] text-[11px] font-bold">
                  {reason === 'save-sheet' ? (
                    <Bookmark size={11} />
                  ) : reason === 'remove-watermark' ? (
                    <Sparkles size={11} />
                  ) : (
                    <Download size={11} />
                  )}
                  <span>{copy.badge}</span>
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close sign up modal"
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              <div>
                <h2 className="text-xl font-bold tracking-tight leading-snug">{copy.title}</h2>
                <p className="mt-1.5 text-xs text-[#B8BCB8] leading-relaxed">{copy.subtitle}</p>
              </div>

              <ul className="space-y-1.5">
                {FREE_PERKS.map((perk) => (
                  <li key={perk} className="flex items-start gap-2 text-xs text-[#E4E6E2]">
                    <span className="w-4 h-4 rounded-full bg-[#2EFF66]/20 text-[#2EFF66] flex items-center justify-center shrink-0 mt-0.5">
                      <Check size={10} strokeWidth={3} />
                    </span>
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-2xl bg-[#2EFF66] hover:brightness-95 text-[#181A20] text-sm font-bold shadow-[0_10px_28px_rgba(46,255,102,0.3)] transition-all cursor-pointer disabled:opacity-60"
              >
                <span className="w-5 h-5 rounded-full bg-white text-[#4285F4] font-bold text-xs flex items-center justify-center">
                  G
                </span>
                <span>{busy ? 'Signing in…' : copy.cta}</span>
              </button>

              <div className="flex items-center gap-2 text-[10px] text-[#7D828C] uppercase tracking-widest font-mono-tabular">
                <span className="h-px flex-1 bg-white/10" />
                <span>or email</span>
                <span className="h-px flex-1 bg-white/10" />
              </div>

              <form onSubmit={handleEmailSubmit} className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-xs text-white placeholder:text-[#7D828C] focus:outline-none focus:border-[#2EFF66]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                >
                  {busy ? 'Sending…' : 'Send Magic Link'}
                </button>
              </form>

              {error && (
                <p role="alert" className="text-[11px] text-amber-300 leading-snug">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between text-[10.5px] text-[#8E948E] pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={12} className="text-[#2EFF66]" />
                  <span>Free forever • No card required</span>
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  className="hover:text-white underline underline-offset-2 cursor-pointer"
                >
                  Maybe later
                </button>
              </div>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
