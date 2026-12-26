import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Lock, Sparkles, X, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  HAS_LIVE_STRIPE_LINK,
  PaywallTriggerReason,
  STRIPE_CONFIG,
} from '../../config/billing';

interface PaywallModalProps {
  isOpen: boolean;
  reason: PaywallTriggerReason;
  onClose: () => void;
  onPreviewUnlock: () => void;
}

const REASON_HEADLINES: Record<PaywallTriggerReason, { badge: string; title: string; subtitle: string }> = {
  'song-upload': {
    badge: 'Pro Song & Stem Engine',
    title: 'Turn any MP3/WAV song into your personal jam studio',
    subtitle:
      'Upload Creedence, Hendrix, Mayer, or any favorite track—split it into 4 live audio stems and compact it to 8, 12, 16, or 24 synth bars.',
  },
  'pro-concept': {
    badge: 'Pro Soloing Lenses',
    title: 'Unlock Bebop, Altered 7alt, Lydian Dominant & Rootless 9ths',
    subtitle:
      'Step beyond pentatonics and basic triads with the exact jazz-blues & fusion lenses pros use over real chord changes.',
  },
  'pro-key': {
    badge: 'All 12 Musical Keys',
    title: 'Play comfortably in horn & flat keys (E♭, B♭, F, A♭, F♯, B)',
    subtitle:
      'Free tier covers guitar standards A, E, G, C, D. Unlock every key on the neck with instant transposition.',
  },
  'lick-pro': {
    badge: 'Pro Lick Lab & Slow-Down Trainer',
    title: 'Unlock all 4 lick variations, looping & 0.5×–0.75× speed',
    subtitle:
      'Drill tough phrases slowly, loop any 1-bar line over the progression, and cycle fresh fretboard variations on demand.',
  },
  upgrade: {
    badge: 'FretCheat Pro',
    title: 'Less than a pack of guitar strings. Cancel anytime.',
    subtitle:
      'Get unlimited MP3/WAV 4-stem separation, 12/24-bar synth stem compaction, all 14 soloing concepts, and all 12 keys.',
  },
};

const PRO_BENEFITS = [
  'Upload any MP3 / WAV / OGG → 4-Stem Audio Mixer (Drums, Bass, Harmony, Lead Mute)',
  'Compact whole songs into clean 8, 12, 16, or 24-bar Synthesised Stems',
  'All 14 Soloing Lenses (Bebop, Lydian ♯11, 7alt, Rootless m7♭5, Dim7, Guide Tones)',
  'All 12 Keys + Unlimited Lick Variations, Loop & 0.5×–0.75× Practice Speed',
];

export const PaywallModal: React.FC<PaywallModalProps> = ({
  isOpen,
  reason,
  onClose,
  onPreviewUnlock,
}) => {
  const [billingPlan, setBillingPlan] = useState<'monthly' | 'annual'>(() =>
    STRIPE_CONFIG.monthlyUrl ? 'monthly' : STRIPE_CONFIG.annualUrl ? 'annual' : 'monthly'
  );
  const [user, setUser] = useState<import('firebase/auth').User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isStartingCheckout, setIsStartingCheckout] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !HAS_LIVE_STRIPE_LINK) {
      setIsAuthReady(false);
      return;
    }
    setIsAuthReady(false);
    let isCancelled = false;
    let unsubscribe: (() => void) | undefined;

    void Promise.all([import('firebase/auth'), import('../../config/firebase')])
      .then(([{ onAuthStateChanged }, { firebaseAuth }]) => {
        if (isCancelled) return;
        unsubscribe = onAuthStateChanged(
          firebaseAuth,
          (currentUser) => {
            setUser(currentUser);
            setIsAuthReady(true);
          },
          (error) => {
            setAuthError(`Could not load Google account status: ${error.message}`);
            setIsAuthReady(true);
          }
        );
      })
      .catch((error: unknown) => {
        if (isCancelled) return;
        setAuthError(
          `Could not load Google sign-in: ${error instanceof Error ? error.message : 'Please try again.'}`
        );
        setIsAuthReady(true);
      });

    return () => {
      isCancelled = true;
      unsubscribe?.();
    };
  }, [isOpen]);

  if (typeof document === 'undefined') return null;

  const copy = REASON_HEADLINES[reason] ?? REASON_HEADLINES.upgrade;
  const activeStripeUrl =
    billingPlan === 'annual'
      ? STRIPE_CONFIG.annualUrl
      : STRIPE_CONFIG.monthlyUrl;

  const handleCheckout = async () => {
    if (!activeStripeUrl) return;
    setIsStartingCheckout(true);
    setAuthError(null);
    try {
      const [{ signInWithPopup }, { firebaseAuth, googleAuthProvider }] = await Promise.all([
        import('firebase/auth'),
        import('../../config/firebase'),
      ]);
      const checkoutUser =
        firebaseAuth.currentUser ??
        (await signInWithPopup(firebaseAuth, googleAuthProvider)).user;
      setUser(checkoutUser);
      const checkoutUrl = new URL(activeStripeUrl);
      if (checkoutUser.email) {
        checkoutUrl.searchParams.set('prefilled_email', checkoutUser.email);
      }
      window.location.assign(checkoutUrl.toString());
    } catch (error) {
      setAuthError(
        `Google sign-in failed: ${error instanceof Error ? error.message : 'Please try again.'}`
      );
      setIsStartingCheckout(false);
    }
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="paywall-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-[10020] bg-black/55 backdrop-blur-md flex items-center justify-center p-4"
        >
          <motion.section
            key="paywall-card"
            role="dialog"
            aria-modal="true"
            aria-label="FretCheat Pro Upgrade"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-[30px] bg-[#14161B] text-white border border-white/15 shadow-[0_32px_90px_rgba(0,0,0,0.6)] overflow-hidden relative"
          >
            {/* Subtle top #2EFF66 glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[380px] h-40 rounded-full blur-3xl bg-[#2EFF66]/20"
            />

            <div className="relative p-6 sm:p-7 space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between gap-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2EFF66]/15 border border-[#2EFF66]/40 text-[#2EFF66] text-[11px] font-bold">
                  <Lock size={11} />
                  <span>{copy.badge}</span>
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close upgrade modal"
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>

              <div>
                <h2 className="text-2xl font-bold tracking-tight text-white text-balance leading-tight">
                  {copy.title}
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-[#B8BCB8] leading-relaxed">
                  {copy.subtitle}
                </p>
              </div>

              {/* Monthly vs Annual No-Brainer Plan Switcher */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setBillingPlan('monthly')}
                  disabled={HAS_LIVE_STRIPE_LINK && !STRIPE_CONFIG.monthlyUrl}
                  className={`rounded-2xl p-3.5 text-left border transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                    billingPlan === 'monthly'
                      ? 'bg-white/10 border-[#2EFF66] ring-1 ring-[#2EFF66]/60'
                      : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="text-[11px] font-semibold text-[#A4A8A4]">Monthly Pass</div>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-2xl font-bold font-mono-tabular text-white">
                      {STRIPE_CONFIG.monthlyPriceLabel}
                    </span>
                    <span className="text-xs text-[#A4A8A4]">{STRIPE_CONFIG.monthlyCadence}</span>
                  </div>
                  <div className="mt-1 text-[10px] text-[#2EFF66] font-semibold">
                    Less than a pack of strings
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setBillingPlan('annual')}
                  disabled={HAS_LIVE_STRIPE_LINK && !STRIPE_CONFIG.annualUrl}
                  className={`rounded-2xl p-3.5 text-left border transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 relative ${
                    billingPlan === 'annual'
                      ? 'bg-white/10 border-[#2EFF66] ring-1 ring-[#2EFF66]/60'
                      : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                  }`}
                >
                  <span className="absolute -top-2 right-3 px-2 py-0.5 rounded-full bg-[#2EFF66] text-[#181A20] text-[9px] font-extrabold uppercase tracking-wide">
                    Save 35%
                  </span>
                  <div className="text-[11px] font-semibold text-[#A4A8A4]">Annual Pro</div>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-2xl font-bold font-mono-tabular text-white">
                      {STRIPE_CONFIG.annualPriceLabel}
                    </span>
                    <span className="text-xs text-[#A4A8A4]">{STRIPE_CONFIG.annualCadence}</span>
                  </div>
                  <div className="mt-1 text-[10px] text-[#B8BCB8] font-mono-tabular">
                    Only {STRIPE_CONFIG.annualMonthlyEquivalent}
                  </div>
                </button>
              </div>

              {/* Benefits List */}
              <ul className="space-y-2 pt-1">
                {PRO_BENEFITS.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2.5 text-xs text-[#E4E6E2]">
                    <span className="w-4 h-4 rounded-full bg-[#2EFF66]/20 text-[#2EFF66] flex items-center justify-center shrink-0 mt-0.5">
                      <Check size={11} strokeWidth={3} />
                    </span>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>

              {/* Primary Stripe Checkout Action */}
              <div className="space-y-2.5 pt-1">
                {activeStripeUrl ? (
                  <div className="space-y-2">
                    <p className="text-[11px] text-center text-[#B8BCB8]">
                      Free play stays account-free. Create or sign in with Google to continue to checkout.
                    </p>
                    <button
                      type="button"
                      onClick={handleCheckout}
                      disabled={isStartingCheckout || !isAuthReady}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#2EFF66] text-[#181A20] hover:brightness-95 disabled:opacity-70 text-sm font-bold shadow-[0_10px_28px_rgba(46,255,102,0.35)] transition-all cursor-pointer disabled:cursor-wait"
                    >
                      <span className="w-5 h-5 rounded-full bg-white text-[#4285F4] font-bold flex items-center justify-center">
                        G
                      </span>
                      <span>
                        {isStartingCheckout
                          ? 'Connecting to Google…'
                          : !isAuthReady
                            ? 'Preparing Google sign-in…'
                          : user
                            ? `Continue to checkout · ${billingPlan === 'annual' ? `${STRIPE_CONFIG.annualPriceLabel}/yr` : `${STRIPE_CONFIG.monthlyPriceLabel}/mo`}`
                            : `Create account with Google · ${billingPlan === 'annual' ? `${STRIPE_CONFIG.annualPriceLabel}/yr` : `${STRIPE_CONFIG.monthlyPriceLabel}/mo`}`}
                      </span>
                      {isAuthReady && !isStartingCheckout && <ArrowUpRight size={15} />}
                    </button>
                    {authError && (
                      <p role="alert" className="text-[11px] text-center text-red-300 leading-snug">
                        {authError}
                      </p>
                    )}
                  </div>
                ) : HAS_LIVE_STRIPE_LINK ? (
                  <p role="status" className="text-xs text-center text-[#B8BCB8]">
                    Checkout for the {billingPlan} plan is not configured yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        onPreviewUnlock();
                        onClose();
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#2EFF66] text-[#181A20] hover:brightness-95 text-sm font-bold shadow-[0_10px_28px_rgba(46,255,102,0.35)] transition-all cursor-pointer"
                    >
                      <Sparkles size={15} />
                      <span>Preview Pro Features Free (Stripe Link Ready)</span>
                    </button>
                    <p className="text-[11px] text-center text-[#989C98] leading-snug">
                      Add <code className="text-[#D6D8D4]">VITE_STRIPE_PAYMENT_LINK</code> in your environment secrets to route this button straight to live Stripe Checkout.
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8E948E] pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck size={13} className="text-[#2EFF66]" />
                    <span>Secured by Stripe · Instant unlock · Cancel anytime</span>
                  </span>
                  {HAS_LIVE_STRIPE_LINK && (
                    <button
                      type="button"
                      onClick={() => {
                        onPreviewUnlock();
                        onClose();
                      }}
                      className="text-[#9EA39E] hover:text-white underline underline-offset-2 cursor-pointer"
                    >
                      Already paid? Restore access
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
