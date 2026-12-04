import { NextResponse } from "next/server";
import { Resend } from "resend";
import { createServiceClient } from "@/lib/supabase/server";
import { contactFormType, fallbackPhone } from "@/tracking/tracking.config";
import { HONEYPOT_FIELD } from "@/tracking/lead-consent";
import {
  cleanAttribution,
  cleanConsents,
  cleanPageUrl,
  clientIp,
  describeSource,
  isRateLimited,
  sendAlert,
  sendToEvolio,
  testPrefix,
} from "@/tracking/server";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Body = {
  name?: string;
  email?: string;
  phone?: string;
  subject?: string;
  message?: string;
  consents?: unknown;
  attribution?: unknown;
  pageUrl?: unknown;
  [HONEYPOT_FIELD]?: string;
};

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const FAILED_MESSAGE = `Slanje nije uspelo, pozovite nas na ${fallbackPhone}.`;

export async function POST(request: Request) {
  if (isRateLimited(clientIp(request))) {
    return NextResponse.json(
      { error: `Previše pokušaja. Pokušajte ponovo za nekoliko minuta ili nas pozovite na ${fallbackPhone}.` },
      { status: 429 }
    );
  }

  let body: Body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Neispravan zahtev" }, { status: 400 });
  }

  // Honeypot: botu vraćamo uspeh, ali ništa ne upisujemo ni ne šaljemo.
  if (typeof body[HONEYPOT_FIELD] === "string" && body[HONEYPOT_FIELD].trim() !== "") {
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  const name = body.name?.trim();
  const email = body.email?.trim().toLowerCase();
  const phone = body.phone?.trim() || null;
  const subject = body.subject?.trim() || null;
  const message = body.message?.trim();

  if (!name || name.length < 2) {
    return NextResponse.json({ error: "Unesite ime" }, { status: 400 });
  }
  if (!email || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Unesite ispravnu email adresu" }, { status: 400 });
  }
  if (!message || message.length < 5) {
    return NextResponse.json({ error: "Poruka mora imati bar 5 karaktera" }, { status: 400 });
  }
  if (name.length > 200 || email.length > 254 || message.length > 5000 || (phone && phone.length > 50)) {
    return NextResponse.json({ error: "Polja su predugačka" }, { status: 400 });
  }

  const formType = contactFormType(subject);
  const consents = cleanConsents(body.consents);
  const attribution = cleanAttribution(body.attribution);
  const pageUrl = cleanPageUrl(body.pageUrl);
  const sourceLabel = describeSource(attribution);
  const consentLabel = (Object.keys(consents) as (keyof typeof consents)[]).filter((k) => consents[k]).join(", ");

  // 1) Arhiva u Supabase. Greška ne prekida slanje: mejl i Evolio i dalje idu.
  const supabase = createServiceClient();
  const { data: inserted, error: dbError } = await supabase
    .from("contact_messages")
    .insert({ name, email, phone, subject, message })
    .select("id")
    .single();
  if (dbError) {
    console.error("[contact] Supabase insert failed", { code: dbError.code });
    await sendAlert("form_db_failed");
  }

  // 2) Obaveštenje mejlom (postojeće) i 3) Evolio, paralelno.
  const sendEmail = async (): Promise<boolean> => {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.error("[contact] RESEND_API_KEY nije postavljen");
      return false;
    }
    const mailFrom = process.env.MAIL_FROM || "Gold Invest <onboarding@resend.dev>";
    const mailTo = process.env.MAIL_TO || "info@goldinvest.rs";
    try {
      const resend = new Resend(apiKey);
      const { error } = await resend.emails.send({
        from: mailFrom,
        to: mailTo,
        replyTo: email,
        subject: `${testPrefix()}[Kontakt forma] ${subject || "Novi upit"} - ${name}`,
        html: `
          <h2 style="font-family:sans-serif;margin:0 0 12px">Novi upit sa sajta</h2>
          <table style="font-family:sans-serif;border-collapse:collapse">
            <tr><td style="padding:4px 12px 4px 0;color:#666">Ime:</td><td><strong>${escapeHtml(name)}</strong></td></tr>
            <tr><td style="padding:4px 12px 4px 0;color:#666">Email:</td><td><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></td></tr>
            ${phone ? `<tr><td style="padding:4px 12px 4px 0;color:#666">Telefon:</td><td><a href="tel:${escapeHtml(phone)}">${escapeHtml(phone)}</a></td></tr>` : ""}
            ${subject ? `<tr><td style="padding:4px 12px 4px 0;color:#666">Tema:</td><td>${escapeHtml(subject)}</td></tr>` : ""}
            ${sourceLabel ? `<tr><td style="padding:4px 12px 4px 0;color:#666">Izvor posete:</td><td>${escapeHtml(sourceLabel)}</td></tr>` : ""}
            <tr><td style="padding:4px 12px 4px 0;color:#666">Pristanak za ponude:</td><td>${consentLabel ? escapeHtml(consentLabel) : "ne"}</td></tr>
          </table>
          <h3 style="font-family:sans-serif;margin:20px 0 6px">Poruka</h3>
          <div style="font-family:sans-serif;white-space:pre-wrap;border-left:3px solid #BEAD87;padding:8px 14px;color:#222">${escapeHtml(message)}</div>
          ${inserted ? `<p style="font-family:sans-serif;color:#999;font-size:12px;margin-top:24px">ID: ${inserted.id}</p>` : ""}
        `,
      });
      if (error) {
        console.error("[contact] Resend odbio mejl", { name: error.name });
        return false;
      }
      return true;
    } catch (err) {
      console.error("[contact] Resend mail failed", { reason: err instanceof Error ? err.name : "unknown" });
      return false;
    }
  };

  const [emailOk, evolio] = await Promise.all([
    sendEmail(),
    sendToEvolio({
      formType,
      name,
      email,
      phone,
      message: subject ? `Tema: ${subject}\n\n${message}` : message,
      consents,
      attribution,
      pageUrl,
    }),
  ]);

  if (!emailOk) await sendAlert("form_email_failed");
  if (evolio === "failed") await sendAlert("evolio_failed");

  // Uspeh ako je prošao bar mejl ili Evolio.
  if (!emailOk && evolio !== "sent") {
    return NextResponse.json({ error: FAILED_MESSAGE }, { status: 502 });
  }

  return NextResponse.json({ ok: true, formType }, { status: 201 });
}
