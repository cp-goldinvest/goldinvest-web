/**
 * Tracking radi samo na produkciji (goldinvest.rs). Preview i lokalno ne šalju ništa
 * ni u GA4 ni u Evolio. Čita se na serveru; klijent dobija vrednost kroz <TrackingProvider>.
 */
export function isTrackingEnabled() {
  return process.env.VERCEL_ENV === "production";
}
