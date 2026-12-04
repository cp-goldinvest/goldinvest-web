"use client";

import { useEffect } from "react";
import { persistAttribution } from "./attribution";
import { ConsentBanner } from "./consent-banner";
import { getConsent, onConsentChange, type Consent } from "./consent";
import { setTrackingEnabled, track, type TrackEvent } from "./track";
import { trackingConfig } from "./tracking.config";

type ScriptWindow = Window & {
  gtag?: (...args: unknown[]) => void;
  fbq?: ((...args: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown };
  _fbq?: unknown;
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
};

const loaded = { clarity: false, meta: false, ads: false };

function injectScript(src: string) {
  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

/** Clarity (analitički) i Meta/Google Ads (marketinški) se učitavaju tek posle pristanka. */
function loadConsentedTools(consent: Consent | null) {
  const w = window as ScriptWindow;
  const { clarityProjectId, metaPixelId, googleAdsId } = trackingConfig;

  if (consent?.analytics && clarityProjectId && !loaded.clarity) {
    loaded.clarity = true;
    w.clarity = w.clarity || Object.assign((...args: unknown[]) => { (w.clarity!.q = w.clarity!.q || []).push(args); }, {});
    injectScript(`https://www.clarity.ms/tag/${clarityProjectId}`);
  }

  if (consent?.marketing && metaPixelId && !loaded.meta) {
    loaded.meta = true;
    if (!w.fbq) {
      const fbq = Object.assign(
        (...args: unknown[]) => {
          if (fbq.callMethod) (fbq.callMethod as (...a: unknown[]) => void)(...args);
          else fbq.queue!.push(args);
        },
        { queue: [] as unknown[], loaded: true, version: "2.0", callMethod: undefined as unknown },
      );
      w.fbq = fbq;
      w._fbq = fbq;
    }
    injectScript("https://connect.facebook.net/en_US/fbevents.js");
    w.fbq("init", metaPixelId);
    w.fbq("track", "PageView");
  }

  if (consent?.marketing && googleAdsId && !loaded.ads && w.gtag) {
    loaded.ads = true;
    w.gtag("config", googleAdsId);
  }
}

const LINK_EVENTS: [RegExp, TrackEvent][] = [
  [/^tel:/i, "click_phone"],
  [/^mailto:/i, "click_email"],
  [/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i, "click_whatsapp"],
  [/^viber:/i, "click_viber"],
  [/^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl)/i, "click_directions"],
];

/** Globalni listener: kontakt linkovi i CTA (data-track-cta="naziv"). Ne šalje tekst linka ni broj. */
function onDocumentClick(event: MouseEvent) {
  const target = event.target as Element | null;
  if (!target?.closest) return;

  const cta = target.closest<HTMLElement>("[data-track-cta]");
  if (cta?.dataset.trackCta) track("click_cta", { cta_name: cta.dataset.trackCta.slice(0, 60) });

  const link = target.closest<HTMLAnchorElement>("a[href]");
  if (!link) return;
  const href = link.getAttribute("href") ?? "";
  const hit = LINK_EVENTS.find(([pattern]) => pattern.test(href));
  if (hit) track(hit[1] as Exclude<TrackEvent, "generate_lead" | "click_cta">);
}

export function TrackingProvider({ enabled }: { enabled: boolean }) {
  useEffect(() => {
    setTrackingEnabled(enabled);
    // Izvor posete: u memoriji uvek, u kolačiću tek uz analitički pristanak.
    persistAttribution();
    if (enabled) loadConsentedTools(getConsent());

    const unsubscribe = onConsentChange((consent) => {
      persistAttribution();
      if (enabled) loadConsentedTools(consent);
    });
    document.addEventListener("click", onDocumentClick, { capture: true });
    return () => {
      unsubscribe();
      document.removeEventListener("click", onDocumentClick, { capture: true });
    };
  }, [enabled]);

  return trackingConfig.consentProvider === "evolio" ? <ConsentBanner /> : null;
}
