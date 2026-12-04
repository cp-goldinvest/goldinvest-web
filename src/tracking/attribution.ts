"use client";

import { getConsent, readCookie, writeCookie } from "./consent";

export type Channel =
  | "direct"
  | "organic_search"
  | "paid_search"
  | "organic_social"
  | "paid_social"
  | "email"
  | "ai_assistant"
  | "gbp"
  | "referral"
  | "other_campaign";

export type Touch = {
  channel: Channel;
  source: string | null;
  medium: string | null;
  campaign: string | null;
  term: string | null;
  content: string | null;
  gclid: string | null;
  fbclid: string | null;
  /** Samo adresa strane sa koje se došlo, bez parametara. */
  referrer: string | null;
  landingPage: string;
  timestamp: string;
};

export type Attribution = {
  firstTouch: Touch | null;
  lastTouch: Touch | null;
  currentVisit: Touch | null;
};

const FT = "evolio_ft";
const LT = "evolio_lt";
const MAX_AGE = 60 * 60 * 24 * 90; // 90 dana

const AI_HOSTS = ["chatgpt.com", "chat.openai.com", "perplexity.ai", "gemini.google.com", "claude.ai", "copilot.microsoft.com"];
const SEARCH_HOSTS = ["google.", "bing.com", "yahoo.", "duckduckgo.com", "yandex.", "ecosia.org", "search.brave.com"];
const SOCIAL_HOSTS = ["facebook.com", "instagram.com", "linkedin.com", "lnkd.in", "t.co", "x.com", "twitter.com", "youtube.com", "tiktok.com", "pinterest."];

const matches = (host: string, list: string[]) =>
  list.some((h) => (h.endsWith(".") ? host.includes(h) : host === h || host.endsWith(`.${h}`)));

const cut = (value: string | null, max = 150) => (value ? value.slice(0, max) : null);

function classify(t: Omit<Touch, "channel">, referrerHost: string | null): Channel {
  const source = (t.source ?? "").toLowerCase();
  const medium = (t.medium ?? "").toLowerCase();
  const paid = ["cpc", "ppc", "paid", "paidsearch", "paid_search", "paid_social", "paidsocial", "display", "cpm"].includes(medium);

  if (matches(source, AI_HOSTS) || (referrerHost && matches(referrerHost, AI_HOSTS))) return "ai_assistant";
  // Google Business profil: linkovi sa ?utm_source=google&utm_medium=gbp
  if (medium === "gbp") return "gbp";
  if (t.gclid) return "paid_search";
  if (t.fbclid && paid) return "paid_social";
  if (medium === "email" || medium === "newsletter") return "email";
  if (paid) return matches(source, SOCIAL_HOSTS) || ["facebook", "instagram", "meta", "linkedin"].includes(source) ? "paid_social" : "paid_search";
  if (t.source || t.medium || t.campaign) return medium === "social" ? "organic_social" : "other_campaign";
  if (t.fbclid) return "organic_social";
  if (!referrerHost) return "direct";
  if (matches(referrerHost, SEARCH_HOSTS)) return "organic_search";
  if (matches(referrerHost, SOCIAL_HOSTS)) return "organic_social";
  return "referral";
}

function readTouch(name: string): Touch | null {
  const raw = readCookie(name);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Touch;
  } catch {
    return null;
  }
}

/** Trenutna poseta: računa se jednom po učitavanju sajta i drži samo u memoriji. */
let current: Touch | null = null;

function captureCurrentVisit(): Touch {
  if (current) return current;
  const params = new URLSearchParams(location.search);
  let referrer: string | null = null;
  let referrerHost: string | null = null;
  try {
    if (document.referrer) {
      const ref = new URL(document.referrer);
      if (ref.hostname !== location.hostname) {
        referrer = `${ref.origin}${ref.pathname}`;
        referrerHost = ref.hostname.replace(/^www\./, "");
      }
    }
  } catch {
    // Neispravan referrer: tretiramo kao direktan dolazak.
  }

  const base = {
    source: cut(params.get("utm_source")),
    medium: cut(params.get("utm_medium")),
    campaign: cut(params.get("utm_campaign")),
    term: cut(params.get("utm_term")),
    content: cut(params.get("utm_content")),
    gclid: cut(params.get("gclid"), 200),
    fbclid: cut(params.get("fbclid"), 200),
    referrer: cut(referrer, 200),
    landingPage: location.pathname.slice(0, 200),
    timestamp: new Date().toISOString(),
  };
  current = { ...base, channel: classify(base, referrerHost) };
  return current;
}

/**
 * Upisuje evolio_ft (samo prvi put) i evolio_lt, ali samo uz analitički pristanak.
 * Poslednji dodir se ne prepisuje direktnim dolaskom (npr. osvežavanjem strane).
 */
export function persistAttribution() {
  const visit = captureCurrentVisit();
  if (!getConsent()?.analytics) return;
  if (!readTouch(FT)) writeCookie(FT, JSON.stringify(visit), MAX_AGE);
  if (visit.channel !== "direct" || !readTouch(LT)) writeCookie(LT, JSON.stringify(visit), MAX_AGE);
}

export function getAttribution(): Attribution {
  if (typeof window === "undefined") return { firstTouch: null, lastTouch: null, currentVisit: null };
  const currentVisit = captureCurrentVisit();
  const allowed = !!getConsent()?.analytics;
  return {
    firstTouch: allowed ? readTouch(FT) : null,
    lastTouch: allowed ? readTouch(LT) : null,
    currentVisit,
  };
}
