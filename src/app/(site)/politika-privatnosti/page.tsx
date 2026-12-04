import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { SectionContainer } from "@/components/ui/SectionContainer";

export const metadata: Metadata = {
  title: "Politika privatnosti | Gold Invest",
  description:
    "Politika privatnosti Gold Invest. Saznajte koje podatke prikupljamo, kako ih koristimo i kako štitimo vašu privatnost.",
  alternates: { canonical: "https://goldinvest.rs/politika-privatnosti" },
  openGraph: {
    title: "Politika privatnosti | Gold Invest",
    description: "Politika privatnosti Gold Invest. Saznajte koje podatke prikupljamo, kako ih koristimo i kako štitimo vašu privatnost.",
    url: "https://goldinvest.rs/politika-privatnosti",
    siteName: "Gold Invest",
    locale: "sr_RS",
    type: "website",
  },
};

const BREADCRUMBS = [
  { label: "Investiciono zlato", href: "/" },
  { label: "Politika privatnosti", href: "/politika-privatnosti" },
];

// TODO: pregled advokata (dopune iz Evolio tracking paketa, decembar 2026).
const SECTIONS = [
  {
    title: "1. Ko smo mi",
    content: `Gold Invest je specijalizovani diler investicionog zlata registrovan u Republici Srbiji. Ova Politika privatnosti opisuje na koji način prikupljamo, koristimo i čuvamo vaše lične podatke prilikom korišćenja veb sajta goldinvest.rs.

Za sva pitanja u vezi sa zaštitom ličnih podataka možete nas kontaktirati na: info@goldinvest.rs`,
  },
  {
    title: "2. Rukovalac podacima",
    content: `Rukovalac vašim podacima je:

GOLD INVEST 9999 d.o.o.
Adresa: Džordža Vašingtona 3, 11000 Beograd
PIB: 115503423
Matični broj: 22167294
E-mail: info@goldinvest.rs
Telefon: 061/426-4129

Lice za zaštitu podataka o ličnosti nije određeno. Za sva pitanja u vezi sa obradom podataka obratite nam se na info@goldinvest.rs.`,
  },
  {
    title: "3. Koji podaci se prikupljaju",
    content: `Prikupljamo isključivo podatke koje nam dobrovoljno dostavite:

- Ime i prezime
- Broj telefona
- E-mail adresa
- Sadržaj poruke (putem kontakt forme)

Ne prikupljamo podatke o platnim karticama niti druge finansijske informacije putem sajta.

Pored podataka iz forme, uz upit beležimo i podatke o izvoru posete: odakle ste došli na sajt (npr. Google pretraga, oglas ili link sa drugog sajta), oznake kampanje iz linka i stranicu na koju ste prvo stigli. Ako ste dozvolili analitičke kolačiće, ovi podaci se pamte do 90 dana. Naši pružaoci usluga za rad i bezbednost sajta vode i tehničke logove (npr. IP adresa i vreme pristupa).`,
  },
  {
    title: "4. Svrha obrade podataka",
    content: `Vaše podatke koristimo isključivo za:

- Odgovaranje na vaše upite i realizaciju kupovine
- Dostavu informacija o ceni zlata koje ste zatražili
- Ispunjavanje zakonskih obaveza u skladu sa propisima Republike Srbije (npr. Zakon o sprečavanju pranja novca)

Ne koristimo vaše podatke u marketinške svrhe bez vaše izričite saglasnosti.

Pored toga, podatke koristimo za:

- Evidenciju upita i praćenje izvora posete, da bismo znali preko kojih kanala nas klijenti pronalaze
- Slanje ponuda i obaveštenja e-mailom ili putem Vibera, isključivo ako ste to izabrali označavanjem polja u kontakt formi. Pristanak možete povući u svakom trenutku slanjem poruke na info@goldinvest.rs`,
  },
  {
    title: "5. Pravni osnov obrade",
    content: `Obrada vaših podataka zasniva se na:

- Vašem pristanku (slanje upita putem kontakt forme)
- Izvršenju ugovora (realizacija kupovine)
- Zakonskoj obavezi (anti-pranje novca propisi za transakcije iznad propisanog limita)
- Legitimnom interesu (evidencija izvora upita, bezbednost sajta i tehnički logovi)`,
  },
  {
    title: "6. Čuvanje podataka",
    content: `Vaše podatke čuvamo samo onoliko dugo koliko je neophodno za svrhu zbog koje su prikupljeni, ili koliko zahteva zakon. Podaci vezani za poslovne transakcije čuvaju se 10 godina u skladu sa Zakonom o računovodstvu.

Podatke ne prodajemo, ne iznajmljujemo niti delimo sa trećim stranama, osim u slučajevima kada to zahteva zakon (npr. zahtev nadležnih organa).

Rokovi čuvanja:
- Upiti nakon kojih nije došlo do saradnje: 12 meseci od poslednjeg kontakta
- Podaci klijenata: tokom trajanja poslovnog odnosa i u rokovima propisanim Zakonom o računovodstvu i drugim propisima
- Tehnički logovi: do 30 dana
- Kolačići: prema rokovima navedenim na stranici Podešavanje kolačića

Pružaoci usluga navedeni u sekciji 7 nisu treće strane u smislu prethodnog stava: oni podatke obrađuju isključivo po našem nalogu i za naše potrebe.`,
  },
  {
    title: "7. Obrađivači i prenos podataka",
    content: `Za rad sajta i obradu upita koristimo sledeće pružaoce usluga, koji podatke obrađuju isključivo po našem nalogu:

- Vercel Inc.: hosting sajta
- Supabase Inc.: baza podataka u kojoj se čuvaju upiti
- Resend: slanje e-mail obaveštenja o upitima
- Google Ireland Ltd. (Google Analytics): merenje posećenosti sajta, samo uz vaš pristanak za analitičke kolačiće
- Evolio, Beograd: pružalac usluge evidencije upita i izvora posete

Neki od ovih pružalaca usluga podatke obrađuju van Republike Srbije. Takav prenos se vrši na osnovu standardnih ugovornih klauzula i ugovora o obradi podataka zaključenih sa pružaocima usluga.`,
  },
  {
    title: "8. Vaša prava",
    content: `U skladu sa Zakonom o zaštiti podataka o ličnosti (ZZPL), imate pravo da:

- Zatražite uvid u podatke koje čuvamo o vama
- Zatražite ispravku netačnih podataka
- Zatražite brisanje podataka ("pravo na zaborav")
- Povučete pristanak u bilo kom trenutku
- Podnesete pritužbu Povereniku za informacije od javnog značaja i zaštitu podataka o ličnosti

Za ostvarivanje ovih prava pišite nam na: info@goldinvest.rs`,
  },
  {
    title: "9. Kolačići (Cookies)",
    content: `Naš sajt koristi kolačiće radi boljeg korisničkog iskustva i analize poseta. Detaljne informacije o kolačićima koje koristimo i mogućnostima podešavanja nalaze se na stranici Podešavanje kolačića.`,
  },
  {
    title: "10. Bezbednost podataka",
    content: `Primenjujemo tehničke i organizacione mere zaštite kako bismo sprečili neovlašćeni pristup, gubitak ili zloupotrebu vaših podataka. Sajt koristi HTTPS protokol za šifrovanu komunikaciju.`,
  },
  {
    title: "11. Izmene politike",
    content: `Zadržavamo pravo izmene ove Politike privatnosti. O značajnim izmenama obavešćavaćemo vas objavljivanjem ažurirane verzije na Sajtu uz navođenje datuma izmene.`,
  },
  {
    title: "12. Kontakt",
    content: `Gold Invest
E-mail: info@goldinvest.rs
Telefon: 061/426-4129`,
  },
];

export default function PolitikaPrivatnostiPage() {
  return (
    <main className="bg-white">
      <section className="bg-white py-4 border-b border-[#F0EDE6]">
        <SectionContainer>
          <Breadcrumb items={BREADCRUMBS} variant="light" />
        </SectionContainer>
      </section>

      <section className="py-16 sm:py-20">
        <SectionContainer>
          <div className="max-w-[760px] mx-auto">
            <p
              className="text-[#BF8E41] text-xs font-semibold tracking-widest uppercase mb-4"
              style={{ fontFamily: "var(--font-rethink), sans-serif" }}
            >
              Pravni dokumenti
            </p>
            <h1
              className="text-[#1B1B1C] mb-3"
              style={{
                fontFamily: "var(--font-pp-editorial), Georgia, serif",
                fontWeight: 400,
                fontStyle: "italic",
                fontSize: "clamp(32px, 4vw, 48px)",
                lineHeight: 1.15,
              }}
            >
              Politika privatnosti
            </h1>
            <p
              className="text-[#9D9072] mb-12"
              style={{ fontFamily: "var(--font-rethink), sans-serif", fontSize: 15 }}
            >
              Poslednja izmena: 4. decembar 2026.
            </p>

            <div className="space-y-10">
              {SECTIONS.map((s) => (
                <div key={s.title}>
                  <h2
                    className="text-[#1B1B1C] font-semibold mb-3"
                    style={{
                      fontFamily: "var(--font-rethink), sans-serif",
                      fontSize: 18,
                    }}
                  >
                    {s.title}
                  </h2>
                  <div className="space-y-3">
                    {s.content.split("\n\n").map((para, i) => (
                      <p
                        key={i}
                        className="text-[#4B4B4B] leading-relaxed"
                        style={{
                          fontFamily: "var(--font-rethink), sans-serif",
                          fontSize: 15,
                          whiteSpace: "pre-line",
                        }}
                      >
                        {para}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-14 pt-8 border-t border-[#F0EDE6] flex flex-col sm:flex-row gap-3 text-sm text-[#9D9072]" style={{ fontFamily: "var(--font-rethink), sans-serif" }}>
              <Link href="/uslovi-koriscenja" className="hover:text-[#BF8E41] transition-colors">
                Uslovi korišćenja →
              </Link>
              <Link href="/podesavanje-kolacica" className="hover:text-[#BF8E41] transition-colors">
                Podešavanje kolačića →
              </Link>
            </div>
          </div>
        </SectionContainer>
      </section>
    </main>
  );
}
