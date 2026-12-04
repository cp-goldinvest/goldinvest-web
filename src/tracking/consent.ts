"use client";

import { trackingConfig } from "./tracking.config";

/** Verzija teksta/kategorija pristanka. Povećati kad se promeni spisak alata, da se pristanak traži ponovo. */
export const CONSENT_VERSION = 1;
const COOKIE = "evolio_consent";
const MAX_AGE = 60 * 60 * 24 * 365; // 12 meseci
const EVENT = "evolio:consent";

export type Consent = {
  version: number;
  /** ISO datum izbora. */
  date: string;
  necessary: true;
  analytics: boolean;
  marketing: boolean;
};

type ConsentWindow = Window & {
  Cookiebot?: { consented?: boolean; consent?: { statistics?: boolean; marketing?: boolean } };
  getCkyConsent?: () => { isUserActionCompleted?: boolean; categories?: { analytics?: boolean; advertisement?: boolean } };
};

export function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.split("; ").find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

export function writeCookie(name: string, value: string, maxAgeSeconds: number) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAgeSeconds}; Path=/; SameSite=Lax${secure}`;
}

function deleteCookie(name: string) {
  const host = location.hostname;
  const domains = ["", host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`];
  for (const domain of domains) {
    document.cookie = `${name}=; Max-Age=0; Path=/${domain ? `; Domain=${domain}` : ""}`;
  }
}

/**
 * Jedina funkcija za čitanje pristanka u celom paketu, bez obzira na consentProvider.
 * Vraća null dok korisnik nije izabrao (tada se ništa analitičko ni marketinško ne učitava).
 */
export function getConsent(): Consent | null {
  if (typeof window === "undefined") return null;
  const w = window as ConsentWindow;

  switch (trackingConfig.consentProvider) {
    case "cookiebot": {
      const cb = w.Cookiebot;
      if (!cb?.consented) return null;
      return { version: CONSENT_VERSION, date: "", necessary: true, analytics: !!cb.consent?.statistics, marketing: !!cb.consent?.marketing };
    }
    case "cookieyes": {
      const cy = w.getCkyConsent?.();
      if (!cy?.isUserActionCompleted) return null;
      return { version: CONSENT_VERSION, date: "", necessary: true, analytics: !!cy.categories?.analytics, marketing: !!cy.categories?.advertisement };
    }
    case "other":
      return null;
    case "evolio":
    default: {
      const raw = readCookie(COOKIE);
      if (!raw) return null;
      try {
        const parsed = JSON.parse(raw) as Partial<Consent>;
        if (parsed.version !== CONSENT_VERSION) return null;
        return { version: CONSENT_VERSION, date: String(parsed.date ?? ""), necessary: true, analytics: !!parsed.analytics, marketing: !!parsed.marketing };
      } catch {
        return null;
      }
    }
  }
}

type Gtag = (...args: unknown[]) => void;

/** Šalje Google Consent Mode v2 "update" prema izboru. */
export function applyGoogleConsent(consent: Pick<Consent, "analytics" | "marketing">) {
  const gtag = (window as Window & { gtag?: Gtag }).gtag;
  if (!gtag) return;
  const ads = consent.marketing ? "granted" : "denied";
  gtag("consent", "update", {
    analytics_storage: consent.analytics ? "granted" : "denied",
    ad_storage: ads,
    ad_user_data: ads,
    ad_personalization: ads,
  });
}

/** Čuva izbor iz Evolio banera, obaveštava Google i ostatak paketa. */
export function saveConsent(choice: { analytics: boolean; marketing: boolean }) {
  const previous = getConsent();
  const consent: Consent = { version: CONSENT_VERSION, date: new Date().toISOString(), necessary: true, ...choice };
  writeCookie(COOKIE, JSON.stringify(consent), MAX_AGE);
  applyGoogleConsent(consent);

  // Povučen pristanak: brišemo kolačiće te kategorije koliko god možemo iz browsera.
  if (previous?.analytics && !consent.analytics) {
    for (const name of document.cookie.split("; ").map((c) => c.split("=")[0])) {
      if (name === "evolio_ft" || name === "evolio_lt" || name.startsWith("_ga") || name.startsWith("_cl") || name === "CLID") deleteCookie(name);
    }
  }
  if (previous?.marketing && !consent.marketing) {
    for (const name of document.cookie.split("; ").map((c) => c.split("=")[0])) {
      if (name.startsWith("_gcl") || name === "_fbp" || name === "_fbc") deleteCookie(name);
    }
  }

  window.dispatchEvent(new CustomEvent(EVENT, { detail: consent }));
  return consent;
}

/** Pretplata na promenu pristanka. Vraća funkciju za odjavu. */
export function onConsentChange(listener: (consent: Consent | null) => void) {
  const handler = () => listener(getConsent());
  window.addEventListener(EVENT, handler);
  // Spoljni alati javljaju promenu svojim događajima.
  window.addEventListener("CookiebotOnConsentReady", handler);
  document.addEventListener("cookieyes_consent_update", handler);
  return () => {
    window.removeEventListener(EVENT, handler);
    window.removeEventListener("CookiebotOnConsentReady", handler);
    document.removeEventListener("cookieyes_consent_update", handler);
  };
}

/** Otvara podešavanja kolačića (link u futeru). */
export const OPEN_SETTINGS_EVENT = "evolio:open-consent";
export function openConsentSettings() {
  window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));
}
