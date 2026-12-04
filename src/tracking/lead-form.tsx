"use client";

import Link from "next/link";
import { getAttribution } from "./attribution";
import { channelLabels, consentIntro, consentNote, HONEYPOT_FIELD } from "./lead-consent";
import { track } from "./track";
import { trackingConfig, type FormType } from "./tracking.config";

/**
 * Zajednički deo za forme: dodaje izvor posete, pristanke i honeypot uz postojeća polja
 * (forma zadržava svoj state i validaciju), a posle uspešnog slanja šalje generate_lead.
 */
export function buildLeadExtras(form: HTMLFormElement) {
  const data = new FormData(form);
  const consents = Object.fromEntries(
    trackingConfig.marketingChannels.map((channel) => [channel, data.get(`consent_${channel}`) === "on"]),
  ) as Partial<Record<"email" | "viber" | "sms", boolean>>;
  return {
    consents,
    attribution: getAttribution(),
    pageUrl: `${location.origin}${location.pathname}`,
    [HONEYPOT_FIELD]: String(data.get(HONEYPOT_FIELD) ?? ""),
  };
}

/** Samo izvor posete (npr. za newsletter, koji ne ide u Evolio). */
export function buildAttributionOnly() {
  return { attribution: getAttribution() };
}

export function trackLead(formType: FormType) {
  track("generate_lead", { form_type: formType });
}

/** Skriveno polje: ljudi ga ne vide i ne dobijaju fokus, botovi ga popune. */
export function HoneypotField() {
  return (
    <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
      <label>
        Ne popunjavajte ovo polje
        <input type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  );
}

const font = { fontFamily: "var(--font-rethink), sans-serif" };

/** Opcioni pristanci po kanalu, podrazumevano nečekirani, i link na politiku privatnosti. */
export function LeadConsentFields() {
  const channels = trackingConfig.marketingChannels;
  return (
    <fieldset style={font}>
      {channels.length ? (
        <>
          <legend className="text-[13px] leading-relaxed text-[#6B6B6B]">{consentIntro}</legend>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
            {channels.map((channel) => (
              <label key={channel} className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-[#1B1B1C]">
                <input
                  type="checkbox"
                  name={`consent_${channel}`}
                  defaultChecked={false}
                  className="size-4 accent-[#BF8E41]"
                />
                {channelLabels[channel]}
              </label>
            ))}
          </div>
        </>
      ) : null}
      <p className="mt-2 text-[12px] leading-relaxed text-[#9D9072]">
        {channels.length ? `${consentNote} ` : "Podatke iz forme koristimo da odgovorimo na upit. "}
        <Link href="/politika-privatnosti" className="font-medium text-[#BF8E41] underline underline-offset-2">
          Politika privatnosti
        </Link>
      </p>
    </fieldset>
  );
}
