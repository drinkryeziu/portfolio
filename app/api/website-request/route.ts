import { NextResponse } from "next/server";
import { EXTRAS, PACKAGES, SITE_TYPES, TIMINGS, DOMAIN_ANSWERS, cleanInput, estimate, receiptText } from "@/lib/websites";

/* "I'm interested" from /websites: recalculates the estimate and emails it to Drin.
   Nothing is stored in a database: the page promises visitors their email and phone aren't saved in a system.
   Env (Vercel → Settings → Environment Variables): RESEND_API_KEY, CONTACT_FROM – same as the contact form.
   If the email can't be sent, the page offers to open the visitor's own mail app instead. */

export const runtime = "nodejs";

const TO = "drinkryeziu@gmail.com";
const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

// Max 5 requests per IP per hour (in memory; resets when the server restarts).
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60 * 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

const labelOf = <T extends string>(list: { id: T; label: string }[], id: T) => list.find((x) => x.id === id)?.label ?? id;

async function sendEmail(key: string, payload: Record<string, unknown>) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) console.error("Resend error", res.status, await res.text().catch(() => ""));
  return res.ok;
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  }
  const str = (k: string, max: number) => String(body[k] ?? "").trim().slice(0, max);
  const name = str("name", 120);
  const email = str("email", 200);
  const phone = str("phone", 40);

  // Honeypot: a hidden field people never see. Pretend it worked.
  if (str("company_website", 200)) return NextResponse.json({ ok: true });

  const rawDescription = String(body.description ?? "").trim();
  if (!name || !emailOk(email) || !rawDescription || rawDescription.length > 3000) {
    return NextResponse.json({ ok: false, error: "Please fill in your name, a valid email and your project (up to 3,000 characters)." }, { status: 422 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return NextResponse.json({ ok: false, error: "Too many requests for now. Please try again later." }, { status: 429 });

  // Never trust the browser's numbers: recalculate.
  const input = cleanInput(body);
  const est = estimate(input);
  const receipt = receiptText(est);

  // Email Drin (and, once a verified sender is set, the visitor a copy)
  let emailed = false;
  const key = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM;
  if (key) {
    const pkgName = PACKAGES[est.packageId].name;
    const text = [
      `Name: ${name}`,
      `Email: ${email}`,
      `Phone / WhatsApp: ${phone || "—"}`,
      `Type: ${labelOf(SITE_TYPES, input.type)}`,
      `Pages: ${input.pages ?? "—"}${input.products !== undefined ? `   Products: ${input.products}` : ""}`,
      `Extras: ${input.extras.map((id) => EXTRAS[id].label).join(", ") || "—"}`,
      `When: ${labelOf(TIMINGS, input.timing)}`,
      `Has a domain: ${labelOf(DOMAIN_ANSWERS, input.hasDomain)}`,
      "",
      "Project:",
      input.description,
      "",
      receipt,
    ].join("\n");
    try {
      emailed = await sendEmail(key, {
        from: from || "Portfolio <onboarding@resend.dev>",
        to: [TO],
        reply_to: email,
        subject: `New website request: ${pkgName} — ${name}`,
        text,
      });
      // Resend's test sender can only mail the account owner, so the visitor copy needs CONTACT_FROM.
      if (from) {
        await sendEmail(key, {
          from,
          to: [email],
          reply_to: TO,
          subject: "Here's your estimate from Drin Kryeziu",
          text: `Hi ${name.split(/\s+/)[0]},\n\nThanks for telling me about your project. Here's the estimate you saw on drinkryeziu.com/websites. I'll write back within 1–2 days with questions and a final price.\n\n${receipt}\n\nThis is an estimate, not a final quote. Hosting and domain prices are set by Vercel, Supabase and the domain registrar and can change.\n\n— Drin Kryeziu\nhttps://drinkryeziu.com`,
        }).catch(() => false);
      }
    } catch (e) {
      console.error("Resend error", e);
    }
  }

  if (!emailed) return NextResponse.json({ ok: false }, { status: 502 });
  return NextResponse.json({ ok: true });
}
