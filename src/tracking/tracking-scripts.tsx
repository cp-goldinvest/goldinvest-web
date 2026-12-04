import Script from "next/script";
import { isTrackingEnabled } from "./enabled";
import { trackingConfig } from "./tracking.config";

/**
 * Google tagovi za javni deo sajta ((site) layout, ne /admin ni /studio). Redosled je bitan:
 * 1) Consent Mode v2 "default" (sve odbijeno) pre bilo kog Google taga,
 *    odmah zatim "update" ako je posetilac već ranije izabrao;
 * 2) tek onda GA4 (gtag.js). Tačno jedna instalacija.
 * Van produkcije se ne renderuje ništa.
 */
export function TrackingScripts() {
  const { ga4MeasurementId, gtmId, googleAdsId, consentProvider } = trackingConfig;
  if (!isTrackingEnabled() || !(ga4MeasurementId || gtmId || googleAdsId)) return null;

  const restoreEvolioConsent =
    consentProvider === "evolio"
      ? `try{var m=document.cookie.match(/(?:^|; )evolio_consent=([^;]*)/);if(m){var c=JSON.parse(decodeURIComponent(m[1]));if(c&&c.version===1){var a=c.marketing?'granted':'denied';gtag('consent','update',{analytics_storage:c.analytics?'granted':'denied',ad_storage:a,ad_user_data:a,ad_personalization:a});}}}catch(e){}`
      : "";

  // Idempotentno: izvršava se iz inline skripte pri čitanju HTML-a, a ponovo (bez efekta) iz
  // config skripte, za slučaj da se do javnog dela stiglo klijentskom navigacijom.
  const consentDefault = `if(!window.__evolioConsentDefault){window.__evolioConsentDefault=true;window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){dataLayer.push(arguments);};
gtag('consent','default',{ad_storage:'denied',analytics_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',functionality_storage:'granted',security_storage:'granted',wait_for_update:500});
gtag('set','ads_data_redaction',true);
${restoreEvolioConsent}}`;

  return (
    <>
      {/* Običan inline script: izvršava se odmah pri čitanju HTML-a, pre gtag skripti (afterInteractive). */}
      <script id="evolio-consent-default" dangerouslySetInnerHTML={{ __html: consentDefault }} />
      {gtmId ? (
        <Script id="evolio-gtm" strategy="afterInteractive">
          {`${consentDefault}(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`}
        </Script>
      ) : (
        <>
          <Script id="evolio-gtag-config" strategy="afterInteractive">
            {`${consentDefault}gtag('js',new Date());${ga4MeasurementId ? `gtag('config','${ga4MeasurementId}');` : ""}`}
          </Script>
          <Script
            id="evolio-gtag"
            src={`https://www.googletagmanager.com/gtag/js?id=${ga4MeasurementId ?? googleAdsId}`}
            strategy="afterInteractive"
          />
        </>
      )}
    </>
  );
}
