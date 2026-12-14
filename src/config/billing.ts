import { PitchClass, SoloConceptId } from '../types/music';

/**
 * Stripe Payment Link Configuration (Live Production Ready)
 *
 * Set these in your environment (.env / AI Studio Secrets):
 *   VITE_STRIPE_PAYMENT_LINK=https://buy.stripe.com/your_monthly_link
 *   VITE_STRIPE_ANNUAL_PAYMENT_LINK=https://buy.stripe.com/your_annual_link
 *
 * Or paste your public https://buy.stripe.com/... links into the fallback strings below.
 * In Stripe Dashboard -> Payment Link -> After payment -> Redirect to:
 *   https://YOUR_DOMAIN/?checkout=success
 */
const RAW_MONTHLY_LINK = (
  import.meta.env.VITE_STRIPE_PAYMENT_LINK || ''
).trim();

const RAW_ANNUAL_LINK = (
  import.meta.env.VITE_STRIPE_ANNUAL_PAYMENT_LINK || ''
).trim();

export function sanitizeCheckoutUrl(raw: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export const STRIPE_CONFIG = {
  monthlyUrl: sanitizeCheckoutUrl(RAW_MONTHLY_LINK),
  annualUrl: sanitizeCheckoutUrl(RAW_ANNUAL_LINK),
  monthlyPriceLabel: '$4.99',
  monthlyCadence: '/mo',
  annualPriceLabel: '$39',
  annualCadence: '/yr',
  annualMonthlyEquivalent: '$3.25/mo',
};

export const HAS_LIVE_STRIPE_LINK = Boolean(
  STRIPE_CONFIG.monthlyUrl || STRIPE_CONFIG.annualUrl
);

// Set to false whenever you want to re-enable the Pro paywall gate with your live Stripe link
export const ALL_FEATURES_UNLOCKED = true;

const PRO_STORAGE_KEY = 'hn_pro_unlocked_v1';

export function readProUnlocked(): boolean {
  if (ALL_FEATURES_UNLOCKED) return true;
  try {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('checkout') === 'success') {
      window.localStorage.setItem(PRO_STORAGE_KEY, '1');
      params.delete('checkout');
      const nextQuery = params.toString();
      const cleanUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
      return true;
    }
    return window.localStorage.getItem(PRO_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setProUnlockedStorage(unlocked: boolean): void {
  try {
    if (typeof window === 'undefined') return;
    if (unlocked) {
      window.localStorage.setItem(PRO_STORAGE_KEY, '1');
    } else {
      window.localStorage.removeItem(PRO_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

// Free starter tier boundaries (gives guitarists full instant Aha! moment)
export const FREE_KEYS = new Set<PitchClass>([9, 4, 7, 0, 2]); // A, E, G, C, D

export const FREE_SOLO_CONCEPTS = new Set<SoloConceptId>([
  'basic_triads',
  'mixolydian_triad_pairs',
  'minor_major_pentatonic',
  'chord_mixolydian',
  'dorian_funk_blues',
  'dom7_arpeggio',
]);

export function isKeyFree(keyRoot: PitchClass): boolean {
  return FREE_KEYS.has(keyRoot);
}

export function isConceptFree(conceptId: SoloConceptId): boolean {
  return FREE_SOLO_CONCEPTS.has(conceptId);
}

export type PaywallTriggerReason =
  | 'song-upload'
  | 'pro-concept'
  | 'pro-key'
  | 'lick-pro'
  | 'upgrade';
