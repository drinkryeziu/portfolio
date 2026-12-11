"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  DOMAIN_ANSWERS,
  EXTRA_IDS,
  EXTRAS,
  PACKAGES,
  SITE_TYPES,
  TIMINGS,
  estimate,
  money,
  receiptText,
  type Estimate,
  type EstimateInput,
  type ExtraId,
  type HasDomain,
  type Line,
  type SiteType,
  type Timing,
} from "@/lib/websites";

const TO = "drinkryeziu@gmail.com";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; first: string } | { kind: "error"; mailto: string };

/** Order form on a dot-matrix printout, then the estimate printed below it as a receipt. */
export default function WebsiteEstimator() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [type, setType] = useState<SiteType | "">("");
  const [description, setDescription] = useState("");
  const [pages, setPages] = useState("");
  const [products, setProducts] = useState("");
  const [extras, setExtras] = useState<ExtraId[]>([]);
  const [dismissed, setDismissed] = useState<ExtraId[]>([]); // suggestions the visitor unticked: don't re-tick them
  const [timing, setTiming] = useState<Timing>("none");
  const [hasDomain, setHasDomain] = useState<HasDomain>("no");
  const [shown, setShown] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const formRef = useRef<HTMLDivElement>(null);
  const receiptRef = useRef<HTMLDivElement>(null);
  const hpRef = useRef<HTMLInputElement>(null);

  const input: EstimateInput = {
    type: type || "unsure",
    description,
    pages: pages ? Number(pages) : undefined,
    products: type === "shop" && products ? Number(products) : undefined,
    extras,
    timing,
    hasDomain,
  };
  const est = useMemo(() => estimate(input), [JSON.stringify(input)]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pre-tick extras the description asks for (the visitor can untick them).
  const suggestedKey = est.suggestedExtras.join(",");
  useEffect(() => {
    const add = est.suggestedExtras.filter((id) => !extras.includes(id) && !dismissed.includes(id));
    if (add.length) setExtras((cur) => [...cur, ...add]);
  }, [suggestedKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Package cards link to #order-personal / #order-business / #order-shop.
  useEffect(() => {
    function fromHash() {
      const m = window.location.hash.match(/^#order-(personal|business|shop)$/);
      if (!m) return;
      setType(m[1] as SiteType);
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  function toggleExtra(id: ExtraId, on: boolean) {
    setExtras((cur) => (on ? [...cur, id] : cur.filter((x) => x !== id)));
    setDismissed((cur) => (on ? cur.filter((x) => x !== id) : [...cur, id]));
  }

  function onShow(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setShown(true);
    requestAnimationFrame(() => receiptRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function onSend() {
    const mailto = `mailto:${TO}?subject=${encodeURIComponent(`Website request: ${PACKAGES[est.packageId].name} — ${name}`)}&body=${encodeURIComponent(
      `${description}\n\n${receiptText(est)}\n\n— ${name}${phone ? `, ${phone}` : ""}`,
    )}`;
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/website-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, name, email, phone, company_website: hpRef.current?.value ?? "" }),
      });
      const out = await res.json().catch(() => ({}));
      if (res.ok && out.ok) {
        setStatus({ kind: "sent", first: name.trim().split(/\s+/)[0] });
        return;
      }
      setStatus({ kind: "error", mailto });
    } catch {
      setStatus({ kind: "error", mailto });
    }
  }

  const defaultPages = type === "business" || type === "shop" ? 5 : 1;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 56 }}>
      {/* ---- ORDER FORM ---- */}
      <div ref={formRef} id="order" className="shadow web-sheet" style={{ transform: "rotate(0.4deg)", scrollMarginTop: 24 }}>
        <div className="tape" aria-hidden="true" style={{ top: -20, left: "50%", marginLeft: -64, transform: "rotate(2deg)" }} />
        <form className="paper fanfold web-print" onSubmit={onShow}>
          <p className="web-printhead" aria-hidden="true">
            *** ORDER FORM ***
          </p>
          <h2 className="web-h" style={{ position: "relative", alignSelf: "flex-start" }}>
            Tell me what you need
            <span className="pencil web-note-2min" aria-hidden="true">
              takes 2 minutes
            </span>
          </h2>
          <p className="web-p">Describe your project in your own words. The more you tell me, the better the estimate.</p>

          <label className="web-field">
            <span className="web-label">
              Your name <b aria-hidden="true">*</b>
            </span>
            <input type="text" required maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="web-field">
            <span className="web-label">
              Email <b aria-hidden="true">*</b>
            </span>
            <input type="email" required maxLength={200} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="web-field">
            <span className="web-label">Phone or WhatsApp</span>
            <input type="tel" maxLength={40} autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
          {/* honeypot: hidden from people, bots fill it in */}
          <label className="letter-hp" aria-hidden="true">
            Company website <input ref={hpRef} name="company_website" type="text" tabIndex={-1} autoComplete="off" />
          </label>

          <fieldset className="web-field">
            <legend className="web-label">
              What kind of website is it? <b aria-hidden="true">*</b>
            </legend>
            <div className="web-choices">
              {SITE_TYPES.map((t) => (
                <label key={t.id} className="web-choice">
                  <input type="radio" name="type" required value={t.id} checked={type === t.id} onChange={() => setType(t.id)} />
                  <span>{t.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="web-field">
            <span className="web-label">
              Tell me about your project <b aria-hidden="true">*</b>
            </span>
            <textarea
              required
              rows={5}
              maxLength={3000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. I have a hair salon in Brooklyn. I want people to see my prices and book appointments online."
            />
          </label>

          <div className="web-row">
            <label className="web-field">
              <span className="web-label">About how many pages?</span>
              <input type="number" min={1} max={20} inputMode="numeric" value={pages} placeholder={String(defaultPages)} onChange={(e) => setPages(e.target.value)} style={{ maxWidth: 120 }} />
              <span className="web-help">Not sure? Leave it.</span>
            </label>
            {type === "shop" && (
              <label className="web-field">
                <span className="web-label">How many products will you sell?</span>
                <input type="number" min={0} max={10000} inputMode="numeric" value={products} onChange={(e) => setProducts(e.target.value)} style={{ maxWidth: 120 }} />
              </label>
            )}
          </div>

          <fieldset className="web-field">
            <legend className="web-label">What do you need?</legend>
            <div className="web-choices">
              {EXTRA_IDS.map((id) => (
                <label key={id} className="web-choice">
                  <input type="checkbox" checked={extras.includes(id)} onChange={(e) => toggleExtra(id, e.target.checked)} />
                  <span>
                    {EXTRAS[id].label}
                    {est.suggestedExtras.includes(id) && <span className="web-sugg"> ← from your description</span>}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="web-field">
            <legend className="web-label">When do you need it?</legend>
            <div className="web-choices inline">
              {TIMINGS.map((t) => (
                <label key={t.id} className="web-choice">
                  <input type="radio" name="timing" checked={timing === t.id} onChange={() => setTiming(t.id)} />
                  <span>{t.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="web-field">
            <legend className="web-label">Do you already have a domain name?</legend>
            <div className="web-choices inline">
              {DOMAIN_ANSWERS.map((t) => (
                <label key={t.id} className="web-choice">
                  <input type="radio" name="domain" checked={hasDomain === t.id} onChange={() => setHasDomain(t.id)} />
                  <span>{t.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 10, paddingTop: 12 }}>
            <button type="submit" className="dm-btn line" style={{ background: "transparent", cursor: "pointer" }}>
              SHOW MY ESTIMATE
            </button>
            <span className="web-small">Nothing is sent yet. You&apos;ll see the estimate first.</span>
          </div>
        </form>
      </div>

      {/* ---- RECEIPT ---- */}
      {shown && (
        <div ref={receiptRef} className="shadow web-receipt-wrap" style={{ transform: "rotate(-0.8deg)", scrollMarginTop: 24 }} aria-live="polite">
          <div className="tape" aria-hidden="true" style={{ top: -18, left: "50%", marginLeft: -64, transform: "rotate(-3deg)" }} />
          <div className="paper fanfold web-print web-receipt">
            <Receipt est={est} />
            <p className="web-small" style={{ marginTop: 20 }}>
              <i>
                This is an estimate, not a final quote. I&apos;ll confirm the price after a short chat about your project. Hosting and domain prices are set by Vercel, Supabase and the
                domain registrar and can change.
              </i>
            </p>
            <p className="web-privacy">
              <b>Your privacy:</b> your name, email and phone number aren&apos;t saved in any system or database on this site. When you press send, they&apos;re
              emailed to me once, only so I can reply to you. Nothing is shared or sold.
            </p>

            {status.kind === "sent" ? (
              <div role="status" style={{ position: "relative", display: "flex", flexDirection: "column", gap: 10, paddingTop: 12 }}>
                <p className="letter-stamp">Sent</p>
                <h3 className="web-h" style={{ fontSize: "clamp(28px, 5vw, 40px)" }}>
                  Got it, {status.first}!
                </h3>
                <p className="web-p">I&apos;ll write back within 1–2 days with questions and a final price. Keep an eye on your inbox (and the spam folder, just in case).</p>
                <span className="pencil" aria-hidden="true" style={{ position: "relative", fontSize: 28, transform: "rotate(-3deg)", alignSelf: "flex-start" }}>
                  psst — I reply fast
                </span>
              </div>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "14px 24px", paddingTop: 16 }}>
                <button type="button" className="dm-btn solid dm-fill" style={{ border: 0, cursor: status.kind === "sending" ? "wait" : "pointer" }} disabled={status.kind === "sending"} onClick={onSend}>
                  {status.kind === "sending" ? "SENDING…" : "I'M INTERESTED — SEND THIS TO DRIN"}
                </button>
                <button type="button" className="web-link" onClick={() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>
                  Change my answers
                </button>
              </div>
            )}

            {status.kind === "error" && (
              <p className="letter-err" role="alert">
                Something went wrong on my side. Please email me at <a href={`mailto:${TO}`}>{TO}</a> and paste your estimate. Sorry about that!{" "}
                <a href={status.mailto} style={{ fontWeight: 700 }}>
                  Open my mail app with the estimate ↗
                </a>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value, strong, sub }: { label: React.ReactNode; value: string; strong?: boolean; sub?: boolean }) {
  return (
    <div className={`web-rrow${strong ? " strong" : ""}${sub ? " sub" : ""}`}>
      <span className="web-rlabel">{label}</span>
      <span className="web-rdots" aria-hidden="true" />
      <span className="web-ramount">{value}</span>
    </div>
  );
}

const runningValue = (l: Line) =>
  l.note === "you already have it" ? "you have it, $0" : `${l.note === "about" ? "~" : ""}${money(l.amount)}${l.period === "month" ? " / month" : " / year"}`;

function Receipt({ est }: { est: Estimate }) {
  const once = est.lines.filter((l) => l.period === "once");
  const running = est.lines.filter((l) => l.period !== "once");
  return (
    <div className="web-receipt-body">
      <p className="web-printhead" style={{ textAlign: "left" }}>
        ESTIMATE · drinkryeziu.com/websites
      </p>
      <Row label="Best fit for you" value={PACKAGES[est.packageId].name.toUpperCase()} strong />
      <p className="web-why">
        <b>Why:</b> {est.reason}
      </p>

      <p className="web-rhead">BUILD (one time)</p>
      {once.map((l) => (
        <Row
          key={l.label}
          label={
            l.was ? (
              <>
                {l.label} <s className="web-was small">{money(l.was)}</s> <span className="web-offtag">{l.note}</span>
              </>
            ) : (
              l.label
            )
          }
          value={money(l.amount)}
          sub
        />
      ))}
      <hr className="web-rule" />
      <Row label="One-time total" value={money(est.buildTotal)} strong sub />

      <p className="web-rhead">RUNNING COSTS (paid to the providers, in your name)</p>
      {running.map((l) => (
        <Row key={l.label} label={l.note === "for RSVPs" ? `${l.label} (for RSVPs)` : l.label} value={runningValue(l)} sub />
      ))}
      <hr className="web-rule" />
      <Row label="Monthly" value={`${money(est.monthly)} / month`} strong sub />

      <hr className="web-rule double" />
      <Row label="FIRST YEAR, ALL IN" value={`~${money(est.firstYear)}`} strong />
      {est.notes.map((n) => (
        <p key={n} className="web-small" style={{ marginTop: 12 }}>
          {n}
        </p>
      ))}
    </div>
  );
}
