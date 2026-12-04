/**
 * Serverski deo Evolio paketa: provera ulaza, slanje upita u Evolio, rate limit i upozorenja.
 * Env (samo server, nikad NEXT_PUBLIC_): EVOLIO_INGEST_URL, EVOLIO_SITE_KEY, ALERT_EMAIL.
 */
import { isTrackingEnabled } from "./enabled";
import { consentText } from "./lead-consent";
import { trackingConfig, type FormType, type MarketingChannel } from "./tracking.config";

/* ---------- Rate limit po IP-ju (u memoriji instance, dovoljno protiv ponovljenog slanja) ---------- */

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

export function clientIp(request: Request) {
  return request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export function isRateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [key, times] of hits) if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(key);
  }
  return recent.length > MAX_PER_WINDOW;
}

/* ---------- Provera podataka koje šalje forma ---------- */

const TOUCH_KEYS = [
  "channel",
  "source",
  "medium",
  "campaign",
  "term",
  "content",
  "gclid",
  "fbclid",
  "referrer",
  "landingPage",
  "timestamp",
] as const;

export type Touch = Record<(typeof TOUCH_KEYS)[number], string | null>;
export type Attribution = { firstTouch: Touch | null; lastTouch: Touch | null; currentVisit: Touch | null };
export type Consents = Record<MarketingChannel, boolean>;

function cleanTouch(input: unknown): Touch | null {
  if (!input || typeof input !== "object") return null;
  const src = input as Record<string, unknown>;
  const touch = {} as Touch;
  for (const key of TOUCH_KEYS) {
    const value = src[key];
    touch[key] = typeof value === "string" && value ? value.slice(0, 300) : null;
  }
  return touch;
}

/** Zadržava tačno oblik koji Evolio očekuje (source/medium..., ne utm_*), sa ograničenom dužinom. */
export function cleanAttribution(input: unknown): Attribution {
  const src = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  return {
    firstTouch: cleanTouch(src.firstTouch),
    lastTouch: cleanTouch(src.lastTouch),
    currentVisit: cleanTouch(src.currentVisit),
  };
}

/** Pristanak važi samo za kanale iz konfiguracije; ostali su uvek false. */
export function cleanConsents(input: unknown): Consents {
  const src = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const allowed = trackingConfig.marketingChannels;
  return {
    email: allowed.includes("email") && src.email === true,
    viber: allowed.includes("viber") && src.viber === true,
    sms: allowed.includes("sms") && src.sms === true,
  };
}

export function cleanPageUrl(input: unknown): string | null {
  if (typeof input !== "string" || input.length > 500) return null;
  try {
    const url = new URL(input);
    return url.protocol === "https:" || url.protocol === "http:" ? `${url.origin}${url.pathname}` : null;
  } catch {
    return null;
  }
}

/** Kratak opis izvora za interni mejl (bez kolačića i ID-jeva klikova). */
export function describeSource(attribution: Attribution) {
  const t = attribution.lastTouch ?? attribution.currentVisit;
  if (!t) return null;
  const parts = [t.channel, t.source, t.medium, t.campaign].filter(Boolean);
  return parts.length ? parts.join(" / ") : null;
}

/* ---------- Slanje u Evolio ---------- */

export type EvolioResult = "sent" | "skipped" | "failed";

export type EvolioLead = {
  formType: FormType;
  name: string;
  email: string | null;
  phone: string | null;
  message: string | null;
  consents: Consents;
  attribution: Attribution;
  pageUrl: string | null;
};

const MAX_BODY_BYTES = 32 * 1024;

/** Payload v1. Greška ili timeout (5 s) ne obara formu: vraća "failed". */
export async function sendToEvolio(lead: EvolioLead): Promise<EvolioResult> {
  const url = process.env.EVOLIO_INGEST_URL;
  if (!isTrackingEnabled()) return "skipped";
  if (!url) {
    console.warn("Evolio: EVOLIO_INGEST_URL nije postavljen, upit nije prosleđen");
    return "skipped";
  }

  const payload = {
    version: 1,
    brandSlug: trackingConfig.brandSlug,
    formType: lead.formType,
    contact: { name: lead.name, email: lead.email, phone: lead.phone },
    message: lead.message,
    consents: lead.consents,
    consentText: consentText(),
    attribution: lead.attribution,
    pageUrl: lead.pageUrl,
    submittedAt: new Date().toISOString(),
  };

  let body = JSON.stringify(payload);
  if (new TextEncoder().encode(body).length > MAX_BODY_BYTES) {
    // Poruka je jedino polje koje može biti dugačko; skraćujemo je da telo stane u 32 KB.
    body = JSON.stringify({ ...payload, message: lead.message?.slice(0, 8000) ?? null });
    if (new TextEncoder().encode(body).length > MAX_BODY_BYTES) {
      console.error("Evolio: telo upita je preveliko");
      return "failed";
    }
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-evolio-site-key": process.env.EVOLIO_SITE_KEY ?? "" },
      body,
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      console.error("Evolio: odbijen upit", { status: response.status });
      return "failed";
    }
    return "sent";
  } catch (error) {
    console.error("Evolio: slanje nije uspelo", { reason: error instanceof Error ? error.name : "unknown" });
    return "failed";
  }
}

/* ---------- Upozorenje na ALERT_EMAIL (najviše jedan mejl na 15 min po instanci) ---------- */

export type AlertKind = "form_db_failed" | "form_email_failed" | "evolio_failed";

const ALERT_INTERVAL_MS = 15 * 60 * 1000;
let lastAlertAt = 0;

const ALERT_TEXT: Record<AlertKind, string> = {
  form_db_failed: "Upit sa forme nije upisan u bazu (Supabase).",
  form_email_failed: "Obaveštenje o upitu sa forme nije poslato mejlom.",
  evolio_failed: "Upit sa forme nije prosleđen u Evolio.",
};

/** Kratak mejl bez ličnih podataka: sajt, vreme, tip greške. Samo na produkciji. */
export async function sendAlert(kind: AlertKind) {
  if (!isTrackingEnabled()) return;
  const to = process.env.ALERT_EMAIL;
  const key = process.env.RESEND_API_KEY;
  if (!to || !key) {
    console.warn("Upozorenje nije poslato: nema ALERT_EMAIL ili RESEND_API_KEY", { kind });
    return;
  }
  const now = Date.now();
  if (now - lastAlertAt < ALERT_INTERVAL_MS) return;
  lastAlertAt = now;

  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.MAIL_FROM || "Gold Invest <onboarding@resend.dev>",
        to: [to],
        subject: `[Upozorenje] ${trackingConfig.brandSlug}: ${kind}`,
        text: [
          `Sajt: ${trackingConfig.brandSlug} (${process.env.VERCEL_ENV ?? "lokalno"})`,
          `Vreme: ${new Date().toISOString()}`,
          `Greška: ${kind}`,
          ALERT_TEXT[kind],
          "",
          "Detalji su u Vercel logovima. Sledeće upozorenje najranije za 15 minuta.",
        ].join("\n"),
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (error) {
    console.error("Upozorenje nije poslato", { reason: error instanceof Error ? error.name : "unknown" });
  }
}

/** Oznaka za naslov mejla van produkcije. */
export function testPrefix() {
  return isTrackingEnabled() ? "" : "[TEST] ";
}
