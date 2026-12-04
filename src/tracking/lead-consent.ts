import { trackingConfig, type MarketingChannel } from "./tracking.config";

/** Ime skrivenog polja za botove. Server odbacuje upit ako je popunjeno. */
export const HONEYPOT_FIELD = "website";

/** Nazivi kanala za tekst uz kućice. */
export const channelLabels: Record<MarketingChannel, string> = {
  email: "e-mailom",
  viber: "na Viber",
  sms: "SMS porukom",
};

/**
 * Tekst pristanka koji vidi posetilac. Isti tekst ide u Evolio uz upit (consentText),
 * da se zna na šta je pristao. Menja se samo ovde, i forma i server ga čitaju odavde.
 */
export const consentIntro = "Želim da povremeno primam ponude i obaveštenja od Gold Invest:";
export const consentNote =
  "Nije obavezno. Pristanak možete povući bilo kad. Podatke iz forme koristimo da odgovorimo na upit.";

export function consentText(channels: MarketingChannel[] = trackingConfig.marketingChannels) {
  return `${consentIntro} ${channels.map((c) => channelLabels[c]).join(", ")}. ${consentNote} Politika privatnosti: /politika-privatnosti`;
}
