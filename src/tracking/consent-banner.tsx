"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { getConsent, onConsentChange, OPEN_SETTINGS_EVENT, openConsentSettings, readCookie, saveConsent } from "./consent";

// Snimak je sirov kolačić (string), da useSyncExternalStore dobija stabilnu vrednost.
const subscribe = (cb: () => void) => onConsentChange(cb);
const snapshot = () => readCookie("evolio_consent") ?? "";
const serverSnapshot = () => null;

const font = { fontFamily: "var(--font-rethink), sans-serif" };

/** Sva tri dugmeta istog izgleda: "Odbij" je jednako istaknut kao "Prihvati sve". */
const choiceButton =
  "h-11 flex-1 sm:flex-none rounded-full border border-[#1B1B1C] bg-white px-5 text-[14px] font-semibold text-[#1B1B1C] transition-colors hover:bg-[#1B1B1C] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BF8E41]";

const categories = [
  { key: "necessary", title: "Neophodni", text: "Pamte vaš izbor o kolačićima. Bez njih sajt ne može da radi, zato su uvek uključeni." },
  { key: "analytics", title: "Analitički", text: "Pomažu nam da vidimo koliko ljudi poseti sajt i odakle dolaze. Ne koriste podatke iz formi." },
  { key: "marketing", title: "Marketinški", text: "Mere uspešnost oglasa. Uključuju se samo ako ih dozvolite." },
] as const;

export function ConsentBanner() {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [choice, setChoice] = useState({ analytics: false, marketing: false });
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  const hasChoice = raw !== null && getConsent() !== null;
  const visible = raw !== null && (!hasChoice || settingsOpen);

  // Dugme "Promeni izbor kolačića" (futer, stranica o kolačićima) otvara panel sa trenutnim izborom.
  useEffect(() => {
    const open = () => {
      const current = getConsent();
      setChoice({ analytics: !!current?.analytics, marketing: !!current?.marketing });
      setSettingsOpen(true);
    };
    window.addEventListener(OPEN_SETTINGS_EVENT, open);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, open);
  }, []);

  // Fokus ide na baner kad se panel podešavanja otvori.
  useEffect(() => {
    if (settingsOpen) panelRef.current?.focus();
  }, [settingsOpen]);

  if (!visible) return null;

  function decide(next: { analytics: boolean; marketing: boolean }) {
    saveConsent(next);
    setSettingsOpen(false);
  }

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === "Escape" && hasChoice) setSettingsOpen(false);
      }}
      // Na mobilnom iznad trake sa telefonom (MobilePhoneBar).
      className="fixed inset-x-3 bottom-[76px] md:bottom-5 z-[60] max-h-[calc(100svh-96px)] overflow-y-auto rounded-2xl border border-[#E8E3D8] bg-white p-5 text-[#1B1B1C] shadow-[0_24px_60px_-20px_rgba(27,27,28,0.45)] outline-none md:inset-x-auto md:right-5 md:max-w-md md:p-6"
      style={font}
    >
      <p id={titleId} className="text-[18px] font-semibold tracking-[-0.02em]">
        Kolačići na sajtu
      </p>
      <p className="mt-2 text-[14px] leading-relaxed text-[#6B6B6B]">
        Koristimo neophodne kolačiće da bi sajt radio. Analitičke i marketinške uključujemo samo uz vašu
        dozvolu. Izbor možete promeniti bilo kad preko linka &quot;Promeni izbor kolačića&quot; u dnu strane.{" "}
        <Link href="/podesavanje-kolacica" className="font-medium text-[#BF8E41] underline underline-offset-4">
          O kolačićima
        </Link>
      </p>

      {settingsOpen ? (
        <fieldset className="mt-5 flex flex-col gap-3">
          <legend className="sr-only">Izbor kolačića po kategorijama</legend>
          {categories.map((cat) => {
            const fixed = cat.key === "necessary";
            const checked = fixed ? true : choice[cat.key];
            return (
              <label
                key={cat.key}
                className="flex cursor-pointer gap-3 rounded-xl border border-[#F0EDE6] p-3.5 has-[:disabled]:cursor-default"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={fixed}
                  onChange={(e) => !fixed && setChoice((c) => ({ ...c, [cat.key]: e.target.checked }))}
                  className="mt-1 size-4 shrink-0 accent-[#BF8E41]"
                />
                <span>
                  <span className="block text-[14px] font-semibold">
                    {cat.title}
                    {fixed ? <span className="ml-2 text-[13px] font-normal text-[#9D9072]">uvek uključeni</span> : null}
                  </span>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-[#6B6B6B]">{cat.text}</span>
                </span>
              </label>
            );
          })}
        </fieldset>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className={choiceButton} onClick={() => decide({ analytics: true, marketing: true })}>
          Prihvati sve
        </button>
        <button type="button" className={choiceButton} onClick={() => decide({ analytics: false, marketing: false })}>
          Odbij
        </button>
        {settingsOpen ? (
          <button type="button" className={choiceButton} onClick={() => decide(choice)}>
            Sačuvaj izbor
          </button>
        ) : (
          <button
            type="button"
            className={choiceButton}
            aria-expanded={false}
            onClick={() => {
              setChoice({ analytics: false, marketing: false });
              setSettingsOpen(true);
            }}
          >
            Podešavanja
          </button>
        )}
      </div>
    </div>
  );
}

/** Dugme za ponovno otvaranje izbora (futer, stranica o kolačićima). Dugme, jer ne vodi na drugu stranu. */
export function CookieSettingsButton({
  className,
  style,
  label = "Promeni izbor kolačića",
}: {
  className?: string;
  style?: React.CSSProperties;
  label?: string;
}) {
  return (
    <button type="button" className={className} style={style} onClick={openConsentSettings}>
      {label}
    </button>
  );
}
