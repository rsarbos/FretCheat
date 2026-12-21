export type FretCheatPlan =
  | 'free'
  | 'pro_monthly'
  | 'pro_yearly'
  | 'founding_lifetime';

export interface FretCheatProfile {
  plan?: FretCheatPlan | null;
  stem_splits_used?: number | null;
  stem_splits_reset_at?: string | null;
}

export function getUserEntitlements(profile?: FretCheatProfile | null) {
  const plan = profile?.plan ?? 'free';
  const isPro = plan === 'pro_monthly' || plan === 'pro_yearly' || plan === 'founding_lifetime';

  return {
    isPro,
    unlimitedInfographics: true,
    monthlyStemSplitLimit: isPro ? 30 : 0,
  };
}
