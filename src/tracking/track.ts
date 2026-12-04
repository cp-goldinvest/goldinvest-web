"use client";

import { trackingConfig, type FormType } from "./tracking.config";

/**
 * Dozvoljeni događaji i njihovi parametri. Nikad lični podaci (ime, email, telefon, poruka).
 * Svi događaji automatski dobijaju page_path.
 */
export type TrackEvents = {
  generate_lead: { form_type: FormType };
  click_phone: Record<string, never>;
  click_email: Record<string, never>;
  click_whatsapp: Record<string, never>;
  click_viber: Record<string, never>;
  click_directions: Record<string, never>;
  click_cta: { cta_name: string };
};
export type TrackEvent = keyof TrackEvents;

type TrackWindow = Window & {
  gtag?: (...args: unknown[]) => void;
  fbq?: (...args: unknown[]) => void;
};

let enabled = false;

/** Postavlja <TrackingProvider> na osnovu isTrackingEnabled() sa servera. */
export function setTrackingEnabled(value: boolean) {
  enabled = value;
}

export function isClientTrackingEnabled() {
  return enabled;
}

export function track<E extends TrackEvent>(
  event: E,
  ...[params]: TrackEvents[E] extends Record<string, never> ? [params?: TrackEvents[E]] : [params: TrackEvents[E]]
) {
  if (!enabled || typeof window === "undefined") return;
  const w = window as TrackWindow;
  const payload = { ...(params ?? {}), page_path: location.pathname };

  // gtag sam poštuje Consent Mode: bez pristanka šalje samo anonimni signal bez kolačića.
  w.gtag?.("event", event, payload);

  if (event === "generate_lead") {
    const label = trackingConfig.googleAdsConversionLabels?.generate_lead;
    if (trackingConfig.googleAdsId && label) {
      w.gtag?.("event", "conversion", { send_to: `${trackingConfig.googleAdsId}/${label}` });
    }
    // fbq postoji samo ako je dat marketinški pristanak (učitava se tek tada).
    w.fbq?.("track", "Lead");
  }
}
