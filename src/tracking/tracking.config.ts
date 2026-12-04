/**
 * Evolio tracking paket v1.3: jedino mesto koje se menja po sajtu.
 * Tajne vrednosti (EVOLIO_INGEST_URL, EVOLIO_SITE_KEY, ALERT_EMAIL) su u env, nikad ovde.
 */

export type ConsentProvider = "evolio" | "cookiebot" | "cookieyes" | "other";
export type MarketingChannel = "email" | "viber" | "sms";

export const trackingConfig = {
  /** Slug brenda iz Evolio tabele projects. */
  brandSlug: "goldinvest",
  /** GA4 Measurement ID (property za goldinvest.rs). null = GA4 se ne učitava. */
  ga4MeasurementId: "G-58P24FTM2S" as string | null,
  gtmId: null as string | null,
  googleAdsId: null as string | null,
  /** Npr. { generate_lead: "AbCdEf123" }. */
  googleAdsConversionLabels: null as Record<string, string> | null,
  metaPixelId: null as string | null,
  clarityProjectId: null as string | null,
  consentProvider: "evolio" as ConsentProvider,
  formTypes: [
    "kontakt",
    "kontakt:kupovina",
    "kontakt:otkup",
    "kontakt:avansna",
    "kontakt:poklon",
    "kontakt:opste",
  ] as const,
  marketingChannels: ["email", "viber"] as MarketingChannel[],
};

export type FormType = (typeof trackingConfig.formTypes)[number];

/**
 * Tema iz padajuće liste kontakt forme -> formType. Nepoznata tema = "kontakt".
 * Ključevi moraju biti isti kao u SUBJECTS u ContactForm.
 */
export const contactSubjectFormTypes: Record<string, FormType> = {
  "Kupovina zlata - upit za cenu": "kontakt:kupovina",
  "Otkup zlata - procena": "kontakt:otkup",
  "Avansna kupovina / rezervacija": "kontakt:avansna",
  "Poklon pakovanje": "kontakt:poklon",
  "Opšte pitanje": "kontakt:opste",
};

export function contactFormType(subject: string | null | undefined): FormType {
  return (subject && contactSubjectFormTypes[subject]) || "kontakt";
}

/** Telefon za poruku "Slanje nije uspelo, pozovite nas na ...". */
export const fallbackPhone = "061/426-4129";

/** Alati za stranicu /podesavanje-kolacica, izvedeni iz konfiguracije (prikazuju se samo uključeni). */
export function trackingTools() {
  const c = trackingConfig;
  const tools: {
    name: string;
    provider: string;
    category: "neophodni" | "analitički" | "marketinški";
    cookies: string;
    purpose: string;
    retention: string;
  }[] = [
    {
      name: "Pristanak za kolačiće",
      provider: "Gold Invest (ovaj sajt)",
      category: "neophodni",
      cookies: "evolio_consent",
      purpose: "Pamti vaš izbor u vezi sa kolačićima.",
      retention: "12 meseci",
    },
  ];
  if (c.ga4MeasurementId || c.gtmId) {
    tools.push({
      name: "Google Analytics 4",
      provider: "Google Ireland Ltd.",
      category: "analitički",
      cookies: "_ga, _ga_*",
      purpose: "Merenje posećenosti i korišćenja sajta, bez ličnih podataka iz formi.",
      retention: "do 14 meseci",
    });
    tools.push({
      name: "Izvor posete",
      provider: "Gold Invest (ovaj sajt)",
      category: "analitički",
      cookies: "evolio_ft, evolio_lt",
      purpose: "Pamti odakle ste prvi i poslednji put došli na sajt (npr. Google, oglas, link).",
      retention: "90 dana",
    });
  }
  if (c.clarityProjectId) {
    tools.push({
      name: "Microsoft Clarity",
      provider: "Microsoft Corporation",
      category: "analitički",
      cookies: "_clck, _clsk, CLID",
      purpose: "Mape klikova i snimci sesija radi poboljšanja sajta.",
      retention: "do 12 meseci",
    });
  }
  if (c.googleAdsId) {
    tools.push({
      name: "Google Ads",
      provider: "Google Ireland Ltd.",
      category: "marketinški",
      cookies: "_gcl_*",
      purpose: "Merenje uspešnosti oglasa (konverzije).",
      retention: "90 dana",
    });
  }
  if (c.metaPixelId) {
    tools.push({
      name: "Meta Pixel",
      provider: "Meta Platforms Ireland Ltd.",
      category: "marketinški",
      cookies: "_fbp, _fbc",
      purpose: "Merenje uspešnosti oglasa na Facebooku i Instagramu.",
      retention: "90 dana",
    });
  }
  return tools;
}
