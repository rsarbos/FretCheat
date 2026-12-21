type AnalyticsEvent =
  | 'studio_opened'
  | 'cheatsheet_exported'
  | 'signup_modal_shown'
  | 'signup_completed'
  | 'checkout_started'
  | 'share_link_copied';

declare global {
  interface Window {
    posthog?: { capture: (event: string, properties?: Record<string, unknown>) => void };
    plausible?: (event: string, options?: { props?: Record<string, unknown> }) => void;
  }
}

export function trackAnalytics(event: AnalyticsEvent, properties?: Record<string, unknown>): void {
  try {
    const posthogKey = import.meta.env.VITE_POSTHOG_KEY?.trim();
    if (posthogKey && window.posthog) {
      window.posthog.capture(event, properties);
      return;
    }
    const plausibleDomain = import.meta.env.VITE_PLAUSIBLE_DOMAIN?.trim();
    if (plausibleDomain && window.plausible) {
      window.plausible(event, { props: properties });
    }
  } catch {
    // Analytics must never block or break the studio.
  }
}
