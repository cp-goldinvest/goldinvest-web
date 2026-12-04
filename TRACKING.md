# Evolio Tracking Paket: goldinvest.rs

Implementirano po `EVOLIO_TRACKING_SAJT.md` (v1.3), decembar 2026. Isti paket kao na crystalsky.rs.

## Izveštaj iz koraka 0 (pre izmena)

| Deo | Šta je postojalo | Odluka | Šta je urađeno |
|---|---|---|---|
| Baner za kolačiće | Nije postojao, samo informativna stranica `/podesavanje-kolacica` | NOVI | Evolio baner, Consent Mode v2, kolačić `evolio_consent` |
| GTM / GA4 | `GTM-KN46NHL8` u root layoutu, bez pristanka, na svim okruženjima i na /admin | ZAMENI | GTM izbačen; direktan GA4 `G-58P24FTM2S`, samo produkcija, samo javni deo sajta |
| Događaji | Nisu postojali | NOVI | `track()` + globalni listener za tel/mailto/WhatsApp/Viber/mape + `data-track-cta` |
| Kontakt forma | Supabase + Resend mejl, bez honeypot-a i rate limita | DOPUNI | Izvor posete, honeypot, pristanci (email, viber), rate limit, Evolio, upozorenja |
| Newsletter (/blog) | Supabase + mejl adminu | DOPUNI | Samo izvor posete (u mejlu adminu) i link na politiku; ne ide u Evolio |
| Politika privatnosti | Postojala, bez rukovaoca, obrađivača i rokova | DOPUNI | Dodate sekcije 2 i 7, dopune u 3-6, novi datum |
| Politika kolačića | `/podesavanje-kolacica`, bez spiska kolačića i promene izbora | DOPUNI | Marketinška kategorija, tabela kolačića, dugme za promenu izbora |
| sitemap.xml / robots.txt | Postoje, blokiraju samo /admin i /api | ZADRŽI | Bez izmena |

## Fajlovi

- `src/tracking/tracking.config.ts`: **jedino mesto koje se menja po sajtu** (brandSlug, GA4 ID, formTypes, kanali).
- `src/tracking/enabled.ts`: `isTrackingEnabled()` = `VERCEL_ENV === "production"`.
- `src/tracking/tracking-scripts.tsx`: Consent Mode v2 default + GA4 (renderuje se samo u produkciji).
- `src/tracking/consent.ts`, `consent-banner.tsx`: `getConsent()`, baner, dugme "Promeni izbor kolačića".
- `src/tracking/attribution.ts`: touch objekat, `evolio_ft` / `evolio_lt`, `getAttribution()`.
- `src/tracking/track.ts`, `tracking-provider.tsx`: događaji i globalni listener.
- `src/tracking/lead-form.tsx`, `lead-consent.ts`: polja za pristanak, honeypot, tekst pristanka.
- `src/tracking/server.ts`: Evolio slanje, rate limit, upozorenja.
- Tracking se montira u `src/app/(site)/layout.tsx`, pa ne radi na `/admin` i `/studio`.

## Konfiguracija

| Ključ | Vrednost |
|---|---|
| brandSlug | `goldinvest` |
| ga4MeasurementId | `G-58P24FTM2S` |
| gtmId, googleAdsId, metaPixelId, clarityProjectId | `null` |
| consentProvider | `evolio` |
| formTypes | `kontakt`, `kontakt:kupovina`, `kontakt:otkup`, `kontakt:avansna`, `kontakt:poklon`, `kontakt:opste` (iz teme u padajućoj listi) |
| marketingChannels | `email`, `viber` |

Env na Vercelu (Production, samo server):

- `EVOLIO_INGEST_URL`
- `EVOLIO_SITE_KEY`
- `ALERT_EMAIL`

Postojeći: `RESEND_API_KEY`, `MAIL_FROM`, `MAIL_TO`, Supabase, Sanity. Spisak je u `.env.example`.

## Kako radi kontakt forma

1. Upis u Supabase `contact_messages` (greška ne prekida slanje, ali šalje upozorenje).
2. Mejl na `MAIL_TO` (van produkcije naslov počinje sa `[TEST]`), sa izvorom posete i pristancima.
3. Evolio (samo produkcija, ako je `EVOLIO_INGEST_URL` postavljen), timeout 5 s.
4. Uspeh ako je prošao mejl ili Evolio. Ako nije nijedno: "Slanje nije uspelo, pozovite nas na 061/426-4129."
5. Svaka greška: log bez ličnih podataka + mejl na `ALERT_EMAIL` (najviše 1 na 15 min po instanci).
6. Posle uspeha: `generate_lead` sa `form_type`.

Rate limit: 5 slanja u 10 minuta po IP-ju (u memoriji instance).

## UTM linkovi

| Gde | Link |
|---|---|
| Google Business profil (sajt) | `https://goldinvest.rs/?utm_source=google&utm_medium=gbp&utm_campaign=profil` |
| Google Business objave | `https://goldinvest.rs/<strana>?utm_source=google&utm_medium=gbp&utm_campaign=objava` |
| Instagram bio | `https://goldinvest.rs/?utm_source=instagram&utm_medium=social&utm_campaign=bio` |
| Facebook stranica | `https://goldinvest.rs/?utm_source=facebook&utm_medium=social&utm_campaign=profil` |
| LinkedIn | `https://goldinvest.rs/?utm_source=linkedin&utm_medium=social&utm_campaign=profil` |
| Newsletter | `https://goldinvest.rs/<strana>?utm_source=newsletter&utm_medium=email&utm_campaign=<mesec>` |
| Viber poruke | `https://goldinvest.rs/<strana>?utm_source=viber&utm_medium=social&utm_campaign=<naziv>` |

## Kako se proverava

1. **Bez pristanka** (produkcija, prozor bez istorije): DevTools > Application > Cookies. Postoji samo
   `evolio_consent` posle izbora "Odbij"; nema `_ga*`, `_gcl*`, `evolio_ft`, `evolio_lt`.
2. **Posle "Prihvati sve"**: pojavljuju se `_ga`, `_ga_58P24FTM2S`, `evolio_ft`, `evolio_lt`.
   GA4 > Admin > DebugView (uz Google Tag Assistant): `page_view`, `click_phone` pri kliku na telefon,
   `generate_lead` posle slanja forme. U Network tabu postoji tačno jedan `gtag/js?id=G-58P24FTM2S`.
3. **Promena izbora**: futer > "Promeni izbor kolačića" otvara panel; povlačenje briše `_ga*` i `evolio_*`.
4. **Preview / lokalno**: u izvornom kodu strane nema `googletagmanager`; forma šalje mejl sa `[TEST]`, ništa u Evolio.
5. **Evolio**: posle upita sa produkcije, upit se vidi u Evoliju sa formType `kontakt:...` i izvorom posete.
   Test sa UTM-om: otvori `/?utm_source=test&utm_medium=test&utm_campaign=provera`, prihvati kolačiće, pošalji formu.
6. **Evolio ne radi**: privremeno pogrešan `EVOLIO_INGEST_URL`: forma i dalje prolazi (mejl), stiže upozorenje.
